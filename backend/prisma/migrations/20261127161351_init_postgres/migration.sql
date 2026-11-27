-- CreateEnum
CREATE TYPE "EstadoUsuario" AS ENUM ('en_linea', 'desconectado');

-- CreateEnum
CREATE TYPE "RolUsuario" AS ENUM ('user', 'admin');

-- CreateEnum
CREATE TYPE "EstadoCuenta" AS ENUM ('activa', 'suspendida', 'baneada');

-- CreateEnum
CREATE TYPE "TipoMensaje" AS ENUM ('texto', 'imagen', 'gif', 'audio');

-- CreateEnum
CREATE TYPE "EstadoAmistad" AS ENUM ('pendiente', 'aceptado', 'rechazado');

-- CreateEnum
CREATE TYPE "TipoSala" AS ENUM ('general_anual', 'epoca_estilo');

-- CreateTable
CREATE TABLE "User" (
    "id" SERIAL NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "nickname" TEXT NOT NULL,
    "avatar" TEXT,
    "estado" "EstadoUsuario" NOT NULL,
    "rol" "RolUsuario" NOT NULL,
    "estado_cuenta" "EstadoCuenta" NOT NULL,
    "fecha_creacion" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ultima_conexion" TIMESTAMP(3),

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Sala" (
    "id" SERIAL NOT NULL,
    "tipo" "TipoSala" NOT NULL,
    "ano" INTEGER,
    "epocaId" INTEGER,
    "tematicaId" INTEGER,
    "nombre" TEXT NOT NULL,
    "descripcion" TEXT,
    "cerrada" BOOLEAN NOT NULL DEFAULT false,
    "fecha_creacion" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Sala_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Epoca" (
    "id" SERIAL NOT NULL,
    "nombre" TEXT NOT NULL,

    CONSTRAINT "Epoca_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Tematica" (
    "id" SERIAL NOT NULL,
    "nombre" TEXT NOT NULL,
    "descripcion" TEXT,
    "epocaId" INTEGER NOT NULL,

    CONSTRAINT "Tematica_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MensajeSala" (
    "id" SERIAL NOT NULL,
    "contenido" TEXT NOT NULL,
    "tipo" "TipoMensaje" NOT NULL,
    "fecha_creacion" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "userId" INTEGER NOT NULL,
    "salaId" INTEGER NOT NULL,

    CONSTRAINT "MensajeSala_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ChatPrivado" (
    "id" SERIAL NOT NULL,
    "usuario1Id" INTEGER NOT NULL,
    "usuario2Id" INTEGER NOT NULL,
    "fecha_creacion" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ChatPrivado_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MensajePrivado" (
    "id" SERIAL NOT NULL,
    "contenido" TEXT NOT NULL,
    "tipo" "TipoMensaje" NOT NULL,
    "fecha_creacion" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "chatId" INTEGER NOT NULL,
    "emisorId" INTEGER NOT NULL,

    CONSTRAINT "MensajePrivado_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Amistad" (
    "id" SERIAL NOT NULL,
    "emisorId" INTEGER NOT NULL,
    "receptorId" INTEGER NOT NULL,
    "estado" "EstadoAmistad" NOT NULL,
    "fecha_creacion" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Amistad_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "User_nickname_key" ON "User"("nickname");

-- AddForeignKey
ALTER TABLE "Sala" ADD CONSTRAINT "Sala_epocaId_fkey" FOREIGN KEY ("epocaId") REFERENCES "Epoca"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Sala" ADD CONSTRAINT "Sala_tematicaId_fkey" FOREIGN KEY ("tematicaId") REFERENCES "Tematica"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Tematica" ADD CONSTRAINT "Tematica_epocaId_fkey" FOREIGN KEY ("epocaId") REFERENCES "Epoca"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MensajeSala" ADD CONSTRAINT "MensajeSala_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MensajeSala" ADD CONSTRAINT "MensajeSala_salaId_fkey" FOREIGN KEY ("salaId") REFERENCES "Sala"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChatPrivado" ADD CONSTRAINT "ChatPrivado_usuario1Id_fkey" FOREIGN KEY ("usuario1Id") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChatPrivado" ADD CONSTRAINT "ChatPrivado_usuario2Id_fkey" FOREIGN KEY ("usuario2Id") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MensajePrivado" ADD CONSTRAINT "MensajePrivado_chatId_fkey" FOREIGN KEY ("chatId") REFERENCES "ChatPrivado"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MensajePrivado" ADD CONSTRAINT "MensajePrivado_emisorId_fkey" FOREIGN KEY ("emisorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Amistad" ADD CONSTRAINT "Amistad_emisorId_fkey" FOREIGN KEY ("emisorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Amistad" ADD CONSTRAINT "Amistad_receptorId_fkey" FOREIGN KEY ("receptorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
