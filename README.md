# ANGWOOD — Frontend

Frontend de la aplicación **ANGWOOD**: catálogo, carrito, cotizaciones, autenticación y panel de administración. Consume una API REST (backend FastAPI) configurada mediante variables de entorno.

## Stack

- **React 19** y **Vite 6**
- **Tailwind CSS 4** (`@tailwindcss/vite`)
- **React Router** no se usa para rutas URL; la navegación es por estado (`page` en `App.jsx`: catálogo, carrito, cotización, login, admin).
- **lucide-react** (iconos) y **recharts** (gráficos en admin)

Alias de importación: `@/` apunta a `src/` (ver `vite.config.js`).

## Requisitos

- **Node.js** 18 o superior (recomendado LTS actual), con **npm**, **pnpm** o **yarn** si preferís el ecosistema Node.
- **O bien [Bun](https://bun.sh)** (versión reciente): sirve para instalar dependencias y ejecutar los mismos scripts de `package.json` sin Node por separado, si tu entorno lo soporta.

## Puesta en marcha

1. **Instalar dependencias** (elegí un gestor)

   Con **npm**:

   ```bash
   npm install
   ```

   Con **Bun**:

   ```bash
   bun install
   ```

2. **Variables de entorno**

   Copia el ejemplo y ajustá la URL del backend si hace falta:

   ```bash
   cp .env.example .env
   ```

   Solo las variables que empiezan con `VITE_` están expuestas al código del cliente. Por defecto el ejemplo apunta a `http://localhost:8000/api/v1`.

3. **Servidor de desarrollo**

   Con **npm**:

   ```bash
   npm run dev
   ```

   Con **Bun**:

   ```bash
   bun run dev
   ```

   Vite queda configurado en el **puerto 3000** y suele abrir el navegador automáticamente (`open: true`).

## Scripts

Los nombres de script son los mismos en `package.json`; con Bun usa `bun run <script>` en lugar de `npm run <script>`.

| Comando | Descripción |
| ------- | ----------- |
| `dev` | Modo desarrollo con recarga en caliente (HMR). |
| `build` | Genera la build de producción en `dist/`. |
| `preview` | Sirve localmente la build de `dist/` (probar el resultado de `build`). |

Ejemplos: `npm run build` o `bun run build`; `npm run preview` o `bun run preview`.

## Estructura del proyecto

Vista general de carpetas y archivos principales (sin `node_modules` ni `dist` generado):

```mermaid
flowchart TB
  ROOT((angwood-frontend))

  ROOT --> ROOTFILES["Raíz: index.html, vite.config.js, package.json, jsconfig.json, .env.example…"]
  ROOT --> SRC[src/]

  SRC --> ENTRY["main.jsx · App.jsx"]
  SRC --> PAGES[pages/]
  SRC --> COMP[components/layout/]
  SRC --> HOOKS[hooks/]
  SRC --> CTX[contexts/]
  SRC --> SVC[services/]
  SRC --> UTL[utils/]
  SRC --> STY[styles/]

  PAGES --> P1["Catalog · Cart · Quotation · Login · Admin"]
  COMP --> C1["Header · Footer · Notification"]
  HOOKS --> H1["useAuth · useCart · useNotification"]
  CTX --> X1["AppContext.jsx"]
  SVC --> S1["client · auth · cart · inventory · quotations · users · admin"]
  UTL --> U1["token.js"]
  STY --> Z1["index.css"]
```

- **`src/pages/`** — Pantallas: catálogo, carrito, cotización, login, admin.
- **`src/components/`** — Layout (cabecera, pie, notificaciones).
- **`src/services/`** — Llamadas HTTP y lógica de API.
- **`src/hooks/`** y **`src/contexts/`** — Estado compartido (auth, carrito, notificaciones).

Para que login, carrito y admin funcionen del todo, el **backend** debe estar levantado y accesible en la URL definida en `VITE_API_URL`.
