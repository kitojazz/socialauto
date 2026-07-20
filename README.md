# SocialAuto

Automatizacion de publicaciones para Instagram, TikTok y YouTube.

## Requisitos

- Node.js 20+
- npm 10+
- Cuentas de desarrollador en cada plataforma (opcional)

## Setup

### 1. Instalar dependencias

```bash
npm install
```

### 2. Configurar variables de entorno

```bash
cd packages/server
cp .env.example .env
```

Editar `.env` con tus credenciales:

```env
# Seguridad
LOCAL_API_KEY=tu-api-key-secreta

# OAuth (opcional - solo para conectar cuentas)
YOUTUBE_CLIENT_ID=
YOUTUBE_CLIENT_SECRET=
INSTAGRAM_CLIENT_ID=
INSTAGRAM_CLIENT_SECRET=
TIKTOK_CLIENT_KEY=
TIKTOK_CLIENT_SECRET=

# Ngrok (para callbacks OAuth en desarrollo)
NGROK_URL=http://localhost:4040
```

### 3. Arrancar el servidor

```bash
# Desarrollo (server + client)
npm run dev

# Solo server
npm run dev:server

# Solo client
npm run dev:client
```

### 4. Abrir en el navegador

```
http://localhost:5173
```

## API Endpoints

Todos los endpoints (excepto `/health`) requieren header `x-api-key`.

| Metodo | Endpoint | Descripcion |
|--------|----------|-------------|
| GET | `/health` | Health check |
| GET | `/api/v1/posts` | Listar posts |
| POST | `/api/v1/posts` | Crear post |
| GET | `/api/v1/posts/:id` | Obtener post |
| PUT | `/api/v1/posts/:id` | Actualizar post |
| DELETE | `/api/v1/posts/:id` | Eliminar post |
| POST | `/api/v1/posts/:id/publish` | Publicar post |
| POST | `/api/v1/posts/:id/schedule` | Programar post |
| GET | `/api/v1/accounts` | Listar cuentas |
| GET | `/api/v1/accounts/platforms` | Plataformas disponibles |
| GET | `/api/v1/dashboard` | Datos del dashboard |
| GET | `/api/v1/calendar` | Eventos del calendario |
| GET | `/api/v1/video_library/suggested` | Carpetas sugeridas |
| GET | `/api/v1/video_library/browse` | Explorar archivos |

## Configurar Apps de Desarrollador

### Instagram

1. Ir a [developers.facebook.com](https://developers.facebook.com)
2. Crear nueva app -> "Manage Instagram business"
3. Agregar producto "Instagram"
4. Configurar OAuth redirect URI: `http://localhost:3026/auth/instagram/callback`
5. Copiar App ID y App Secret

### TikTok

1. Ir a [developers.tiktok.com](https://developers.tiktok.com)
2. Crear nueva app
3. Agregar "Content Posting API"
4. Configurar redirect URI: `http://localhost:3026/auth/tiktok/callback`
5. Copiar Client Key y Client Secret

### YouTube

1. Ir a [console.cloud.google.com](https://console.cloud.google.com)
2. Crear proyecto -> habilitar YouTube Data API v3
3. Configurar OAuth consent screen
4. Crear OAuth 2.0 credentials (Desktop app)
5. Copiar Client ID y Client Secret

## Arquitectura

```
packages/
├── server/              # Fastify + Drizzle ORM + SQLite
│   ├── src/
│   │   ├── auth/        # TokenManager + OAuth state
│   │   ├── clients/     # YouTube, Instagram, TikTok API clients
│   │   ├── config/      # Environment config
│   │   ├── db/          # Drizzle schema + connection
│   │   ├── middleware/   # API key, CORS, rate limit
│   │   ├── platforms/   # Platform registry
│   │   └── routes/      # REST API routes
│   └── drizzle/         # SQL migrations
└── client/              # React + Vite + Tailwind
    └── src/
        ├── components/  # UI components
        └── pages/       # Page components
```

## Comandos Utiles

```bash
# Typecheck
npm run typecheck

# Lint
npm run lint

# Build
npm run build

# Database
npm run db:generate --workspace=packages/server
npm run db:migrate --workspace=packages/server
npm run db:studio --workspace=packages/server

# Production
npm run build
npm run start
```

## License

MIT
