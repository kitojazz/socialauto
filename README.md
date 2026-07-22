# SocialAuto

Tu dashboard para manejar todas tus redes sociales en un solo lugar.

Conectá YouTube, Instagram (y próximamente TikTok) desde una sola app. Mirá tus estadísticas, seguidores, y publicaciones sin tener que abrir 10 pestañas diferentes.

---

## Qué necesitás

- [Node.js](https://nodejs.org/) (versión 20 o más nueva) — descargalo desde nodejs.org
- npm (ya viene con Node.js)
- Una computadora con macOS, Windows o Linux

Eso es todo. No necesitás Redis, Docker, ni nada raro.

---

## Cómo se prende

### 1. Descargá el proyecto

```bash
git clone https://github.com/kitojazz/socialauto.git
cd socialauto
```

### 2. Instalá todo

```bash
npm install
```

Esto tarda un par de minutos la primera vez. Tranqui.

### 3. Configurá tu archivo `.env`

```bash
cd packages/server
cp .env.example .env
```

Abrí el archivo `.env` con cualquier editor (VS Code, Bloc de notas, lo que tengas). Ahí van tus credenciales cuando las tengas.

> **No tenés credenciales?** No pasa nada. Podés usar la app sin conectar cuentas. El archivo `.env` ya viene con valores por defecto que funcionan.

### 4. Prendé todo

Desde la carpeta raíz del proyecto:

```bash
npm run dev
```

Listo. Se prenden dos cosas:
- El **servidor** en `http://localhost:3026`
- La **página** en `http://localhost:5173`

Abrí `http://localhost:5173` en tu navegador y vas a ver el dashboard.

---

## Qué tiene el dashboard

- **Vistas de YouTube** — cuántas personas vieron tus videos
- **Seguidores** — cuánta gente te sigue en cada red
- **Posts recientes** — tus últimos videos y publicaciones con sus likes y comentarios
- **Filtros por plataforma** — elegí si querés ver YouTube, Instagram, o todo junto

Todo se actualiza en tiempo real cada vez que entrás.

---

## Cómo conectar tu YouTube

1. Andá a [console.cloud.google.com](https://console.cloud.google.com)
2. Creá un proyecto nuevo (o usá uno existente)
3. Andá a "APIs y servicios" → "Habilitar APIs"
4. Buscá **YouTube Data API v3** y activala
5. Andá a "Credenciales" → "Crear credenciales" → "ID de cliente de OAuth 2.0"
6. Tipo de app: **Aplicación de escritorio**
7. Copiá el **Client ID** y **Client Secret**
8. Pegalos en tu archivo `.env`:
   ```
   YOUTUBE_CLIENT_ID=lo-que-copiaste
   YOUTUBE_CLIENT_SECRET=lo-que-copiaste
   ```
9. Reiniciá el servidor (Ctrl+C y `npm run dev` de nuevo)
10. Andá a la página de Cuentas en el dashboard y hacé click en "Conectar YouTube"

---

## Cómo conectar tu Instagram

1. Andá a [developers.facebook.com](https://developers.facebook.com)
2. Creá una app nueva (tipo Business)
3. Agregá el producto **Facebook Login**
4. En la config de Facebook Login, agregá esta URL de redirect:
   ```
   http://localhost:3026/auth/instagram/callback
   ```
5. Andá a **Dashboard** → **Use Cases** → **Customize** en "Authenticate and request data from users with Facebook Login"
6. Agregá los permisos: `instagram_basic` y `pages_show_list`
7. Copiá el **App ID** y **App Secret**
8. Pegalos en tu `.env`:
   ```
   INSTAGRAM_CLIENT_ID=lo-que-copiaste
   INSTAGRAM_CLIENT_SECRET=lo-que-copiaste
   ```
9. Reiniciá el servidor
10. Conectá desde el dashboard

> **Importante:** Tu cuenta de Instagram tiene que ser **Business** o **Creator** y estar conectada a una **Página de Facebook**. Si es cuenta personal, no va a funcionar.

---

## Si algo falla

**"No puedo abrir localhost:5173"**
→ Asegurate de que `npm run dev` esté corriendo. Si no, prendelo.

**"Fallo al conectar Instagram/YouTube"**
→ Revisá que tus Client ID y Client Secret estén bien copiados en el `.env`. No hay espacios de más ni caracteres raros.

**"El servidor no arranca"**
→ Fijate que estés en la carpeta raíz del proyecto y que tengas Node.js 20+ instalado. Verificá con `node --version`.

**"No veo mis datos del dashboard"**
→ Los datos se cargan cuando entrás a la página. Refrescá con F5.

---

## Qué tecnología usa esto

Si te interesa saber qué hay por debajo (no es obligatorio):

- **Fastify** — el servidor que maneja las peticiones
- **React** — la parte visual de la página
- **SQLite** — la base de datos (un archivo, sin instalar nada)
- **Tailwind** — para que todo se vea bien sin diseñar desde cero
- **Vite** — para que la página se prenda rápido

Todo está en un solo `npm install && npm run dev`. Sin configuraciones raras.

---

## Documentación

- [Roadmap](./ROADMAP.md) — qué falta por hacer
- [Arquitectura](./docs/ARCHITECTURE.md) — cómo está organizado el sistema
- [Patrones de diseño](./docs/PATTERNS.md) — patrones que usamos en el código
- [Guía de estilo](./docs/STYLE.md) — cómo escribimos código

---

## Para desarrolladores

Si querés contribuir o entender el código, empezá por [AGENTS.md](./AGENTS.md). Ahí está todo lo que necesitás saber para trabajar con el proyecto.

---

## License

MIT — hacé lo que quieras con esto.
