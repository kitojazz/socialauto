# SocialAuto

Automatización de publicaciones para Instagram, TikTok y YouTube.

## Requisitos

- Ruby 3.4+
- Rails 8.1+
- Redis (para Sidekiq)
- Cuentas de desarrollador en cada plataforma

## Setup

### 1. Instalar dependencias

```bash
bundle install
```

### 2. Configurar base de datos

```bash
rails db:create db:migrate
```

### 3. Configurar credenciales

```bash
rails credentials:edit
```

Agregar las credenciales de cada plataforma:

```yaml
# Instagram
instagram:
  app_id: "TU_APP_ID"
  app_secret: "TU_APP_SECRET"

# TikTok
tiktok:
  client_key: "TU_CLIENT_KEY"
  client_secret: "TU_CLIENT_SECRET"

# YouTube
youtube:
  client_id: "TU_CLIENT_ID"
  client_secret: "TU_CLIENT_SECRET"
```

### 4. Instalar y arrancar Redis

```bash
# macOS
brew install redis
brew services start redis

# Ubuntu
sudo apt install redis-server
sudo systemctl start redis
```

### 5. Arrancar el servidor

```bash
# Terminal 1: Rails server
rails server

# Terminal 2: Sidekiq worker
bundle exec sidekiq
```

### 6. Abrir en el navegador

```
http://localhost:3000
```

## Configurar Apps de Desarrollador

### Instagram

1. Ir a [developers.facebook.com](https://developers.facebook.com)
2. Crear nueva app → "Manage Instagram business"
3. Agregar producto "Instagram"
4. Configurar OAuth redirect URI: `http://localhost:3000/auth/instagram/callback`
5. Copiar App ID y App Secret

### TikTok

1. Ir a [developers.tiktok.com](https://developers.tiktok.com)
2. Crear nueva app
3. Agregar "Content Posting API"
4. Configurar redirect URI: `http://localhost:3000/auth/tiktok/callback`
5. Copiar Client Key y Client Secret

### YouTube

1. Ir a [console.cloud.google.com](https://console.cloud.google.com)
2. Crear proyecto → habilitar YouTube Data API v3
3. Configurar OAuth consent screen
4. Crear OAuth 2.0 credentials (Desktop app)
5. Copiar Client ID y Client Secret

## Arquitectura

```
app/
├── controllers/     # HTTP handlers
├── models/          # Data models (Account, Post, PlatformPost)
├── services/        # Business logic
│   ├── oauth/       # Token management
│   ├── platforms/   # Platform publishers (Strategy Pattern)
│   └── posts/       # Post operations
├── jobs/            # Background jobs (Sidekiq)
└── views/           # ERB templates
```

### Conceptos Senior Aplicados

- **Service Objects** — Lógica de negocio aislada
- **Result Pattern** — Manejo de errores sin exceptions
- **Strategy Pattern** — Un interface, 3 implementaciones
- **Idempotency** — Jobs seguros para re-ejecución
- **Background Jobs** — Sidekiq con colas priorizadas
- **Encrypted Credentials** — API keys seguras

## Comandos Útiles

```bash
# Ver rutas
rails routes

# Consola de Rails
rails console

# Sidekiq Web UI
http://localhost:3000/sidekiq

# Ejecutar tests
rails test
```

## License

MIT
