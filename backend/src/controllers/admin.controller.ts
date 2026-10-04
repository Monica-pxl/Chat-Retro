import { Request, Response } from "express";
import { PrismaClient } from "@prisma/client";
import { disconnectUserSockets, emitToUser, getIo } from "../helpers/socketStore";
import { getOnlineUserIds } from "../helpers/socketStore";
import { isScheduledRoom } from "../helpers/roomAvailability";

const prisma = new PrismaClient();

/* ================================
   LISTAR USUARIOS
================================ */
export const getUsuarios = async (req: Request, res: Response) => {
  try {
    const adminId = (req as any).user.userId;

    const usuarios = await prisma.user.findMany({
      where: {
        id: { not: adminId },
      },
      orderBy: { id: "asc" },
      select: {
        id: true,
        email: true,
        nickname: true,
        avatar: true,
        estado: true,
        rol: true,
        estado_cuenta: true,
        fecha_creacion: true,
        ultima_conexion: true,
      },
    });

    const onlineUserIds = new Set(getOnlineUserIds());
    return res.json(usuarios.map((usuario) => ({
      ...usuario,
      estado: onlineUserIds.has(usuario.id) ? "en_linea" : "desconectado",
    })));
  } catch {
    return res.status(500).json({ error: "Error al obtener los usuarios" });
  }
};

/* ================================
   CAMBIAR ESTADO DE CUENTA
================================ */
export const updateEstadoCuenta = async (req: Request, res: Response) => {
  try {
    const adminId = (req as any).user.userId;
    const targetId = Number(req.params.id);
    const { estado_cuenta } = req.body;

    if (isNaN(targetId)) {
      return res.status(400).json({ error: "ID inválido" });
    }

    const estadosValidos = ["activa", "suspendida", "baneada"];
    if (!estado_cuenta || !estadosValidos.includes(estado_cuenta)) {
      return res.status(400).json({
        error: "estado_cuenta inválido. Valores permitidos: activa, suspendida, baneada",
      });
    }

    if (adminId === targetId) {
      return res.status(403).json({
        error: "No puedes modificar tu propio estado de cuenta",
      });
    }

    const target = await prisma.user.findUnique({ where: { id: targetId } });

    if (!target) {
      return res.status(404).json({ error: "Usuario no encontrado" });
    }

    if (target.rol === "admin") {
      return res.status(403).json({
        error: "No puedes modificar el estado de cuenta de otro administrador",
      });
    }

    const updated = await prisma.user.update({
      where: { id: targetId },
      data: { estado_cuenta },
      select: {
        id: true,
        nickname: true,
        estado_cuenta: true,
      },
    });

    if (updated.estado_cuenta === 'baneada') {
      emitToUser(targetId, "admin-action", {
        type: "baneada",
        message: "Tu cuenta ha sido baneada por un administrador.",
      });
      disconnectUserSockets(targetId);
    } else if (updated.estado_cuenta === 'suspendida') {
      emitToUser(targetId, "admin-action", {
        type: "suspendida",
        message: "Tu cuenta ha sido suspendida temporalmente.",
      });
    } else if (updated.estado_cuenta === 'activa') {
      emitToUser(targetId, "admin-action", {
        type: "activa",
        message: "Tu cuenta ha sido reactivada. Ya puedes usar RetroChat con normalidad.",
      });
    }

    return res.json(updated);
  } catch {
    return res.status(500).json({ error: "Error al actualizar el estado de cuenta" });
  }
};

/* ================================
   CAMBIAR ROL DE USUARIO
================================ */
export const cambiarRol = async (req: Request, res: Response) => {
  try {
    const adminId = (req as any).user.userId;
    const targetId = Number(req.params.id);
    const { rol } = req.body;

    if (isNaN(targetId)) {
      return res.status(400).json({ error: "ID inválido" });
    }

    const rolesValidos = ["user", "admin"];
    if (!rol || !rolesValidos.includes(rol)) {
      return res.status(400).json({
        error: "rol inválido. Valores permitidos: user, admin",
      });
    }

    if (adminId === targetId) {
      return res.status(403).json({
        error: "No puedes cambiar tu propio rol",
      });
    }

    const target = await prisma.user.findUnique({ where: { id: targetId } });

    if (!target) {
      return res.status(404).json({ error: "Usuario no encontrado" });
    }

    if (target.rol === "admin") {
      return res.status(403).json({
        error: "No puedes cambiar el rol de otro administrador",
      });
    }

    const updated = await prisma.user.update({
      where: { id: targetId },
      data: { rol },
      select: {
        id: true,
        nickname: true,
        rol: true,
      },
    });

    // 🔥 ENVIAR EVENTO DE CAMBIO DE ROL CON EL MENSAJE EXACTO
    emitToUser(targetId, "admin-action", {
      type: "rol_actualizado",
      message: "Un administrador ha actualizado tu rol. Cierra sesión y vuelve a iniciarla para que el cambio se aplique correctamente.",
    });

    return res.json(updated);
  } catch {
    return res.status(500).json({ error: "Error al cambiar el rol del usuario" });
  }
};

// Salas que tienen horario especial y NO se pueden reabrir manualmente
const SALAS_CON_HORARIO = new Set([
  "Fiesta 90s",
  "Fiesta 2000s",
  "Navidad 90s",
  "Navidad 2000s"
]);

/* ================================
   CERRAR SALA
================================ */
export const cerrarSala = async (req: Request, res: Response) => {
  try {
    const salaId = Number(req.params.id);

    if (isNaN(salaId)) {
      return res.status(400).json({ error: "ID inválido" });
    }

    const sala = await prisma.sala.findUnique({ where: { id: salaId } });

    if (!sala) {
      return res.status(404).json({ error: "Sala no encontrada" });
    }

    if (isScheduledRoom(sala)) {
      return res.status(403).json({
        error: "Esta sala se abre y cierra automáticamente según su horario",
      });
    }

    if (sala.cerrada) {
      return res.status(409).json({ error: "La sala ya está cerrada" });
    }

    const updated = await prisma.sala.update({
      where: { id: salaId },
      data: { cerrada: true },
      select: {
        id: true,
        nombre: true,
        cerrada: true,
      },
    });

    // 🔥 Expulsa en tiempo real a quien esté dentro y avisa del cierre a todo el mundo
    const io = getIo();
    if (io) {
      io.to(`room-${salaId}`).emit("sala-cerrada", {
        message: `La sala "${updated.nombre}" ha sido cerrada por un administrador.`,
      });
      io.emit("sala-estado-cambiado", { salaId, cerrada: true, nombre: updated.nombre });
    }

    return res.json(updated);
  } catch {
    return res.status(500).json({ error: "Error al cerrar la sala" });
  }
};

/* ================================
   ABRIR SALA
   No aplica sobre salas con horario especial
================================ */
export const abrirSala = async (req: Request, res: Response) => {
  try {
    const salaId = Number(req.params.id);

    if (isNaN(salaId)) {
      return res.status(400).json({ error: "ID inválido" });
    }

    const sala = await prisma.sala.findUnique({ where: { id: salaId } });

    if (!sala) {
      return res.status(404).json({ error: "Sala no encontrada" });
    }

    if (SALAS_CON_HORARIO.has(sala.nombre)) {
      return res.status(403).json({
        error: "Esta sala tiene horario especial y no puede abrirse manualmente",
      });
    }

    if (!sala.cerrada) {
      return res.status(409).json({ error: "La sala ya está abierta" });
    }

    const updated = await prisma.sala.update({
      where: { id: salaId },
      data: { cerrada: false },
      select: {
        id: true,
        nombre: true,
        cerrada: true,
      },
    });

    // 🔥 Avisa en tiempo real de que la sala ha vuelto a abrirse
    getIo()?.emit("sala-estado-cambiado", { salaId, cerrada: false, nombre: updated.nombre });

    return res.json(updated);
  } catch {
    return res.status(500).json({ error: "Error al abrir la sala" });
  }
};




/* ================================
   ESTADÍSTICAS GLOBALES
================================ */
export const getEstadisticas = async (req: Request, res: Response) => {
  try {
    const [
      totalUsuarios,
      usuariosActivos,
      usuariosSuspendidos,
      usuariosBaneados,
      usuariosOnline,
      totalSalas,
      salasAbiertas,
      salasCerradas,
      totalAmistades,
      totalChatsPrivados,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { estado_cuenta: "activa" } }),
      prisma.user.count({ where: { estado_cuenta: "suspendida" } }),
      prisma.user.count({ where: { estado_cuenta: "baneada" } }),
      prisma.user.count({ where: { estado: "en_linea" } }),
      prisma.sala.count(),
      prisma.sala.count({ where: { cerrada: false } }),
      prisma.sala.count({ where: { cerrada: true } }),
      prisma.amistad.count({ where: { estado: "aceptado" } }),
      prisma.chatPrivado.count(),
    ]);

    return res.json({
      usuarios: totalUsuarios,
      usuariosActivos,
      usuariosSuspendidos,
      usuariosBaneados,
      usuariosOnline,
      salas: totalSalas,
      salasAbiertas,
      salasCerradas,
      amistades: totalAmistades,
      chatsPrivados: totalChatsPrivados,
    });
  } catch {
    return res.status(500).json({ error: "Error al obtener las estadísticas" });
  }
};
