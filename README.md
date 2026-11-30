# RetroChat — Chat en tiempo real con estética de los 90s y 2000s

## 1. Descripción del proyecto

**RetroChat** es una aplicación web de chat inspirada en la estética y la cultura de internet de las décadas de 1990 y 2000. Permite explorar salas públicas organizadas por año, conversar en tiempo real y conectar con otros usuarios mediante mensajes privados y solicitudes de amistad.

Las salas anuales abarcan de 1990 a 2009. También hay salas especiales de temporada que se habilitan según su horario. Para explorar las salas no hace falta registrarse; para enviar mensajes y usar las funciones sociales sí es necesario iniciar sesión.

**Objetivo general:** crear una experiencia social nostálgica que combine salas temáticas, mensajería en tiempo real y una interfaz inspirada en los antiguos chats.

---

## 2. Tecnologías utilizadas

### Backend

- **Entorno de ejecución:** Node.js.
- **Lenguaje:** TypeScript (compilado a JavaScript para su ejecución).
- **Framework:** Express.js (v5).
- **Comunicación en tiempo real:** Socket.IO (v4).
- **Base de datos:** PostgreSQL.
- **ORM:** Prisma (v5).
- **Autenticación:** JWT y contraseñas cifradas con bcrypt.
- **Imágenes:** Cloudinary y Multer.

### Frontend

- **Framework:** React (v18).
- **Lenguaje:** TypeScript.
- **Herramienta de desarrollo y build:** Vite (v5).
- **Estilos e iconos:** CSS, Bootstrap (v5) y Bootstrap Icons.
- **Navegación:** React Router (v6).

### Herramientas y despliegue

- **Control de versiones:** Git y GitHub.
- **Frontend:** Vercel.
- **Backend:** Render.
- **Base de datos:** PostgreSQL alojado en Neon.

---

## 3. Estructura del proyecto

```text
/
├── backend/
│   ├── prisma/              # Esquema, migraciones y datos iniciales
│   └── src/
│       ├── config/          # Configuración de JWT y Cloudinary
│       ├── controllers/     # Lógica de las operaciones de la API
│       ├── helpers/         # Validaciones y utilidades compartidas
│       ├── middlewares/     # Autenticación, permisos y subida de archivos
│       ├── routes/          # Rutas de la API REST
│       └── sockets/         # Eventos de chat en tiempo real
└── frontend/
    ├── public/              # Recursos estáticos, incluida la música
    └── src/
        ├── components/      # Componentes reutilizables
        ├── context/         # Estado de autenticación y mensajes privados
        ├── pages/           # Páginas de la aplicación
        ├── routes/          # Configuración de rutas
        ├── services/        # Comunicación con la API
        ├── styles/          # Hojas de estilos
        └── utils/           # Funciones auxiliares
```

---

## 4. Instalación

### 4.1 Requisitos previos

- **Node.js** y **npm**.
- Una instancia de **PostgreSQL** — por ejemplo, mediante **Neon Console** — y su cadena de conexión.
- Una cuenta de **Cloudinary** para habilitar la subida de imágenes y avatares.

### 4.2 Clonar el repositorio

```bash
git clone https://github.com/Monica-pxl/Chat-Retro.git
cd Chat-Retro
```

### 4.3 Configurar y ejecutar el backend

```bash
cd backend
npm install
```

Crea `backend/.env` con las variables descritas en la sección 5. Después, prepara la base de datos y carga los datos iniciales:

```bash
npx prisma migrate deploy
npx prisma db seed
```

Inicia el servidor en modo desarrollo:

```bash
npm run dev
```

El backend estará disponible en [http://localhost:3000](http://localhost:3000). El endpoint `/health` permite comprobar el estado del servidor y la conexión con la base de datos.

### 4.4 Configurar y ejecutar el frontend

En otra terminal:

```bash
cd frontend
npm install
```

Crea `frontend/.env.local` y configura la URL del backend:

```env
VITE_API_URL=http://localhost:3000
```

Inicia Vite:

```bash
npm run dev
```

El frontend estará disponible en [http://localhost:5173](http://localhost:5173).

Para generar las versiones de producción, ejecuta `npm run build` en `backend` y en `frontend`.

---

## 5. Variables de entorno

### Backend

Crea `backend/.env`:

```env
DATABASE_URL="postgresql://USUARIO:CONTRASEÑA@ep-XXXX-pooler.REGION.aws.neon.tech/neondb?sslmode=require"
DIRECT_URL="postgresql://USUARIO:CONTRASEÑA@ep-XXXX.REGION.aws.neon.tech/neondb?sslmode=require"
JWT_SECRET="CLAVE_SECRETA_LARGA_Y_ALEATORIA"
CLOUDINARY_CLOUD_NAME="NOMBRE_DE_CLOUDINARY"
CLOUDINARY_API_KEY="API_KEY_DE_CLOUDINARY"
CLOUDINARY_API_SECRET="API_SECRET_DE_CLOUDINARY"
PORT=3000
```

- `DATABASE_URL`: cadena con pooler de PostgreSQL. En Neon se obtiene como la URL agrupada desde **Dashboard → Connect**.
- `DIRECT_URL`: cadena directa de PostgreSQL. En Neon se obtiene como la URL directa desde **Dashboard → Connect**.
- `JWT_SECRET`: clave usada para firmar y validar los tokens.
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` y `CLOUDINARY_API_SECRET`: credenciales necesarias para subir imágenes.
- `PORT`: puerto del servidor; es opcional en local y Render proporciona uno al desplegar.

El backend solo permite los orígenes configurados en `backend/src/server.ts`. Si se usa un dominio de frontend distinto al configurado, hay que añadirlo a la lista permitida para que funcionen las peticiones y Socket.IO.

### Frontend

Crea `frontend/.env.local`:

```env
VITE_API_URL=http://localhost:3000
```

En producción, `VITE_API_URL` debe apuntar a la URL pública del backend.

---

## 6. Roles del sistema

- **Usuario:** puede participar en salas abiertas, mantener conversaciones privadas, enviar y recibir solicitudes de amistad y gestionar su perfil.
- **Administrador:** dispone de un panel para consultar usuarios y estadísticas, cambiar estados de cuenta y administrar salas.
- **Visitante:** puede explorar salas públicas en modo de solo lectura; no puede enviar mensajes ni utilizar funciones sociales.

---

## 7. Decisiones técnicas

- **Arquitectura cliente-servidor:** frontend React separado del backend Express, comunicados mediante API REST.
- **Eventos en tiempo real:** Socket.IO gestiona mensajes, usuarios conectados y notificaciones sociales.
- **Persistencia relacional:** PostgreSQL y Prisma almacenan usuarios, salas, mensajes, chats privados y amistades.
- **Permisos en el backend:** los endpoints protegidos comprueban la autenticación y, para las operaciones administrativas, el rol del usuario.
- **Salas temporales:** las salas especiales aplican reglas de disponibilidad horaria definidas en el servidor.
- **Gestión de imágenes:** las subidas se validan en el backend y se almacenan en Cloudinary.

---

## 8. Estado del proyecto

- **Frontend:** aplicación React con páginas públicas, salas, mensajería, perfil y administración.
- **Backend:** API REST y Socket.IO con autenticación, control de acceso y límites de peticiones.
- **Base de datos:** esquema Prisma y migración inicial para PostgreSQL.
- **Funcionalidades:** salas públicas anuales y especiales, mensajes en tiempo real, mensajes privados, imágenes, solicitudes de amistad y panel de administración.

---

## 9. Despliegue

La aplicación cuenta con configuración de despliegue para Vercel y Render:

- **Frontend:** [https://chatretro-app.vercel.app](https://chatretro-app.vercel.app)
- **Backend:** [https://chatretro-backend.onrender.com](https://chatretro-backend.onrender.com)
- **Estado del backend:** [https://chatretro-backend.onrender.com/health](https://chatretro-backend.onrender.com/health)
- **Base de datos:** Neon (PostgreSQL gestionado)
- **Imágenes:** Cloudinary

El funcionamiento de la demo depende de que el backend, la base de datos y las credenciales de Cloudinary estén disponibles.

---

## 10. Autora

- **Autora:** [Monica-pxl](https://github.com/Monica-pxl)
- **Repositorio:** [github.com/Monica-pxl/Chat-Retro](https://github.com/Monica-pxl/Chat-Retro)
