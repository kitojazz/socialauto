# Roadmap — SocialAuto

Lo que está hecho, lo que falta, y lo que viene.

---

## ✅ Listo

- [x] Dashboard con datos reales de YouTube (seguidores, vistas, videos)
- [x] YouTube OAuth conectado y funcionando
- [x] Auto-refresh de tokens (no necesitás re-autorizar cada 2 horas)
- [x] API REST con todos los endpoints
- [x] Tema oscuro en toda la app
- [x] Tarjetas de cuentas con filtros por plataforma
- [x] Seguridad: API key, protección CSRF, rate limiting

---

## 🔧 A mitad de camino

### Instagram OAuth
- [x] Scopes corregidos (`instagram_basic` + `pages_show_list`)
- [x] Callback maneja pages → cuenta de Instagram
- [ ] **Necesitás:** agregar el producto "Instagram Graph API" en tu app de Facebook
- [ ] **Necesitás:** configurar Use Cases → "Authenticate and request data from users with Facebook Login" → Customizar → agregar permisos
- [ ] **Necesitás:** tu cuenta de Instagram debe ser Business o Creator conectada a una Página de Facebook

### TikTok
- [ ] Crear app en developers.tiktok.com
- [ ] Implementar OAuth con TikTok Login
- [ ] Conectar Content Posting API

---

## 🚀 Por hacer

### Publicación de contenido
- [ ] Subir videos directamente desde la app a YouTube
- [ ] Subir fotos y reels a Instagram
- [ ] Programar publicaciones (elegir fecha y hora)
- [x] Calendario visual de publicaciones

### Biblioteca de videos
- [ ] Explorar videos de tu computadora
- [ ] Carpeta de videos sugeridos
- [ ] Preview de videos antes de publicar

### Editor de video con IA (local, gratis)
- [x] Generar guiones con Ollama (Qwen3, Gemma, Phi)
- [ ] Generar voz con Piper TTS (narración automática)
- [ ] Transcribir audio con Whisper.cpp
- [ ] Generar thumbnails con FLUX.1 Schnell
- [ ] Generar clips de video con IA (Wan 2.2 / LTX-Video)
- [ ] Editar video con ffmpeg.wasm (todo en el navegador)

### Analytics
- [ ] Gráficos de crecimiento de seguidores
- [ ] Comparar rendimiento entre videos
- [ ] Mejores horarios para publicar
- [ ] Exportar datos a CSV

### Modo Cloud (SaaS)
- [ ] Deploy en la nube para que funcione sin tu computadora
- [ ] Planes: Free / Pro ($9/mo) / Business ($29/mo) / Agency ($79/mo)
- [ ] Múltiples usuarios con sus propias cuentas
- [ ] Dashboard compartido para equipos

### Mejoras técnicas
- [ ] Tests automatizados
- [ ] Responsive (que funcione bien en celular)
- [ ] Notificaciones cuando algo falla
- [ ] Modo offline (que no se rompa sin internet)
- [ ] CI/CD con GitHub Actions

---

## 💡 Ideas para el futuro

- [ ] Integrar con Threads (Meta)
- [ ] Integrar con LinkedIn
- [ ] Integrar con Twitter/X
- [ ] AI que sugiere hashtags basados en tu contenido
- [ ] AI que escribe captions automáticamente
- [ ] Analytics de competidores
- [ ] A/B testing de thumbnails
- [ ] Programación en lote (subir 10 videos a la vez)

---

## 🐛 Bugs conocidos

- Instagram OAuth necesita configuración manual en Facebook Developer Console (no es automático aún)
- Los tokens de Instagram expiran en 60 días y no se refrescan automáticamente
- TikTok no está conectado todavía

---

¿Querés contribuir? Abrí un issue o mandá un pull request.
