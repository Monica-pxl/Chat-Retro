// Escucha lo que pasa y decide que hacer con la agenda:
// Manejador de lógica sockets para la aplicación: autenticación, gestión de usuarios online y salas de chat.
import { Server, Socket } from "socket.io";
import jwt from "jsonwebtoken";
import { JWT_SECRET } from "../config/jwt";
import { PrismaClient } from "@prisma/client";
import { isRoomClosed } from "../helpers/roomAvailability";
import { setRoomCount, getRoomCount } from "../helpers/roomStore";
import { addUserSocket, removeUserSocket, getOnlineUserIds, emitToUser } from "../helpers/socketStore";
import { sanitizeMessage } from "../helpers/sanitize";

const prisma = new PrismaClient();

interface AuthSocket extends Socket {
  user?: any;
}

function getAuthenticatedRoomSize(io: Server, roomName: string): number {
  const roomSockets = io.sockets.adapter.rooms.get(roomName);
  if (!roomSockets) return 0;

  let count = 0;
  for (const socketId of roomSockets) {
    const roomSocket = io.sockets.sockets.get(socketId) as AuthSocket | undefined;
    if (roomSocket?.user?.userId) count++;
  }
  return count;
}

async function emitRoomUsers(io: Server, roomId: number, roomName: string) {
  try {
    const roomSockets = await io.in(roomName).fetchSockets();
    const userIds: number[] = [];
    for (const sock of roomSockets) {
      const userId = (sock as any).user?.userId;
      if (userId) userIds.push(userId);
    }

    if (userIds.length === 0) {
      io.to(roomName).emit("room-users", { users: [] });
      return;
    }

    const users = await prisma.user.findMany({
      where: { id: { in: userIds } },
      select: { id: true, nickname: true, avatar: true },
    });

    io.to(roomName).emit("room-users", { users });
  } catch (error) {
    console.error("Error al obtener usuarios de la sala:", error);
  }
}

export const socketHandler = (io: Server) => {

  io.use((socket: AuthSocket, next) => {
    const token = socket.handshake.auth.token;
    // Los invitados pueden conectarse para consultar salas en solo lectura.
    if (!token) return next();

    let userId: number;
    try {
      const payload = jwt.verify(token, JWT_SECRET);
      if (
        typeof payload === "string" ||
        typeof payload.userId !== "number" ||
        !Number.isInteger(payload.userId)
      ) {
        return next(new Error("Token inválido"));
      }
      userId = payload.userId;
      socket.user = payload;
    } catch {
      return next(new Error("Token inválido"));
    }

    prisma.user.findUnique({
      where: { id: userId },
      select: { estado_cuenta: true },
    }).then((user) => {
      if (!user || user.estado_cuenta === "baneada") {
        return next(new Error("Cuenta no disponible"));
      }
      next();
    }).catch((error) => {
      console.error("Error al verificar la cuenta para Socket.IO:", error);
      next(new Error("No se pudo autenticar la conexión"));
    });
  });

  io.on("connection", (socket: AuthSocket) => {
    const userId = socket.user?.userId;

    if (userId) {
      console.log("🟢 Usuario conectado:", userId);
      addUserSocket(userId, socket.id);

      prisma.user.update({
        where: { id: userId },
        data: { estado: "en_linea" },
      }).catch(() => {});

      io.emit("online-users", getOnlineUserIds());
    }

    socket.on("disconnecting", () => {
      for (const roomName of socket.rooms) {
        if (roomName.startsWith("room-")) {
          const roomId = Number(roomName.replace("room-", ""));
          const currentSize = getAuthenticatedRoomSize(io, roomName);
          const newCount = Math.max(0, currentSize - (userId ? 1 : 0));
          setRoomCount(roomId, newCount);
          io.to(roomName).emit("room-user-count", { count: newCount });
          emitRoomUsers(io, roomId, roomName);
        }
      }
    });

    socket.on("disconnect", () => {
      const userId = socket.user?.userId;
      if (!userId) return;
      console.log("🔴 Usuario desconectado:", userId);
      removeUserSocket(userId, socket.id);
      if (!getOnlineUserIds().includes(userId)) {
        prisma.user.update({
          where: { id: userId },
          data: { estado: "desconectado" },
        }).catch(() => {});
      }
      io.emit("online-users", getOnlineUserIds());
    });

    // 🚪 JOIN ROOM
    socket.on("join-room", async (roomId: number) => {
      try {
        if (userId) {
          const user = await prisma.user.findUnique({ where: { id: userId } });
          if (user?.estado_cuenta !== "activa") {
            socket.emit("room-error", {
              message: "Tu cuenta no está activa. No puedes unirte a salas.",
            });
            return;
          }
        }

        const sala = await prisma.sala.findUnique({ where: { id: roomId } });
        if (!sala) {
          socket.emit("room-error", { message: "Sala no encontrada" });
          return;
        }
        if (isRoomClosed(sala)) {
          socket.emit("room-error", { message: "Esta sala está cerrada" });
          return;
        }

        const roomName = `room-${roomId}`;
        if (!socket.rooms.has(roomName)) socket.join(roomName);
        socket.emit("joined-room", { roomId });

        const roomSize = getAuthenticatedRoomSize(io, roomName);
        setRoomCount(roomId, roomSize);
        io.to(roomName).emit("room-user-count", { count: roomSize });
        await emitRoomUsers(io, roomId, roomName);

      } catch {
        socket.emit("room-error", { message: "Error al unirse a la sala" });
      }
    });

    socket.on("leave-room", (roomId: number) => {
      const roomName = `room-${roomId}`;
      socket.leave(roomName);
      socket.emit("left-room", { roomId });
      const roomSize = getAuthenticatedRoomSize(io, roomName);
      setRoomCount(roomId, roomSize);
      io.to(roomName).emit("room-user-count", { count: roomSize });
      emitRoomUsers(io, roomId, roomName);
    });

    // 💬 SEND MESSAGE - CON SANITIZACIÓN
    socket.on("send-message", async ({ roomId, contenido, tipo }) => {
      const senderUserId = socket.user?.userId;
      if (!senderUserId || !roomId || !contenido) return;
      
      // 👈 SANITIZAR CONTENIDO
      const contenidoSanitizado = sanitizeMessage(contenido);
      
      // Si después de sanitizar queda vacío, rechazar
      if (!contenidoSanitizado) {
        socket.emit("room-error", { message: "El mensaje contiene contenido no permitido" });
        return;
      }
      
      if (tipo == "texto" && contenidoSanitizado.length > 1000) {
        socket.emit("room-error", { message: "El mensaje supera el máximo permitido" });
        return;
      }

      const sender = await prisma.user.findUnique({ where: { id: senderUserId } });
      if (sender?.estado_cuenta !== "activa") {
        socket.emit("room-error", { message: "Tu cuenta no está activa. No puedes enviar mensajes." });
        return;
      }

      const roomName = `room-${roomId}`;
      if (!socket.rooms.has(roomName)) {
        socket.emit("room-error", { message: "No perteneces a esta sala" });
        return;
      }

      const sala = await prisma.sala.findUnique({ where: { id: roomId } });
      if (!sala || isRoomClosed(sala)) {
        socket.emit("room-error", { message: "Esta sala está cerrada" });
        return;
      }

      try {
        await prisma.mensajeSala.create({
          data: { 
            salaId: roomId, 
            userId: senderUserId, 
            contenido: contenidoSanitizado, 
            tipo 
          },
        });
      } catch {
        socket.emit("room-error", { message: "Error al guardar el mensaje" });
        return;
      }

      const usuario = await prisma.user.findUnique({
        where: { id: senderUserId },
        select: { id: true, nickname: true, avatar: true },
      });

      io.to(roomName).emit("receive-message", {
        roomId,
        user: usuario,
        contenido: contenidoSanitizado,
        tipo,
        fecha: new Date().toISOString(),
      });
    });

    // 💬 PRIVATE MESSAGE - CON SANITIZACIÓN
    socket.on("private-message", async ({ destinatarioId, contenido, tipo, fromRoomId }) => {
      const emisorId: number = socket.user?.userId;
      if (!emisorId || !destinatarioId || !contenido?.trim()) return;
      
      // 👈 SANITIZAR CONTENIDO
      const contenidoSanitizado = sanitizeMessage(contenido);
      
      if (!contenidoSanitizado) {
        socket.emit("private-message-error", { message: "El mensaje contiene contenido no permitido" });
        return;
      }
      
      const tipoValido = (tipo === "imagen" || tipo === "gif" || tipo === "audio") ? tipo : "texto";

      const emisor = await prisma.user.findUnique({ where: { id: emisorId } });
      if (emisor?.estado_cuenta !== "activa") {
        socket.emit("private-message-error", { message: "Tu cuenta no está activa. No puedes enviar mensajes." });
        return;
      }

      const destinatario = await prisma.user.findUnique({ where: { id: destinatarioId } });
      if (destinatario?.estado_cuenta !== 'activa') {
        socket.emit("private-message-error", { message: "No puedes enviar mensajes a este usuario porque su cuenta está suspendida o baneada." });
        return;
      }

      try {
        let chat = await prisma.chatPrivado.findFirst({
          where: {
            OR: [
              { usuario1Id: emisorId, usuario2Id: destinatarioId },
              { usuario1Id: destinatarioId, usuario2Id: emisorId },
            ],
          },
        });
        if (!chat) {
          chat = await prisma.chatPrivado.create({
            data: { usuario1Id: emisorId, usuario2Id: destinatarioId },
          });
        }

        const mensaje = await prisma.mensajePrivado.create({
          data: {
            chatId: chat.id,
            emisorId,
            contenido: contenidoSanitizado,
            tipo: tipoValido as any,
          },
        });

        const emisorData = await prisma.user.findUnique({
          where: { id: emisorId },
          select: { id: true, nickname: true, avatar: true },
        });

        socket.emit("receive-private-message", {
          chatId: chat.id,
          id: mensaje.id,
          user: emisorData,
          destinatarioId,
          contenido: mensaje.contenido,
          tipo: tipoValido,
          fecha: mensaje.fecha_creacion.toISOString(),
        });

        emitToUser(destinatarioId, "receive-private-message", {
          chatId: chat.id,
          id: mensaje.id,
          user: emisorData,
          destinatarioId,
          contenido: mensaje.contenido,
          tipo: tipoValido,
          fecha: mensaje.fecha_creacion.toISOString(),
          fromRoomId: fromRoomId
        });
      } catch {
        socket.emit("private-message-error", { message: "Error al enviar el mensaje privado" });
      }
    });
  });
};