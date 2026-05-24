# Frontend Standards — LTI Talent Tracking System

> Estándares de desarrollo para la aplicación cliente.
>
> Mezcla **convenciones obligatorias** (lo que el repo ya impone) y **mejoras pendientes / TODO** (lo que aún no está decidido). El frontend está hoy en su estado por defecto de Create React App con TypeScript: una `App.tsx` con el logo de React, sin router, sin estado global, sin cliente HTTP. Casi todo será greenfield, así que estas reglas marcan el punto de partida.

---

## 1. Stack y versiones

| Capa             | Tecnología                                              | Versión        |
| ---------------- | ------------------------------------------------------- | -------------- |
| Framework        | React                                                   | `^18.3.1`      |
| Lenguaje         | TypeScript                                              | `^4.9.5`       |
| Bootstrap        | Create React App (`react-scripts`)                      | `5.0.1`        |
| JSX              | `react-jsx` (no se importa `React` manualmente)         | —              |
| Test runner      | Jest (config propia, **no** `react-scripts test`)       | `^29` vía `ts-jest` |
| Testing libs     | `@testing-library/react`, `/jest-dom`, `/user-event`    | actuales       |
| Métricas         | `web-vitals`                                            | `^2.1.4`       |
| Variables de env | `dotenv` instalado, **CRA usa nativamente** `REACT_APP_*` | —            |
| Lint             | ESLint vía `react-app` + `react-app/jest` (heredado de CRA) | —          |
| Formato          | **No hay Prettier configurado** (TODO añadir)           | —              |

> ⚠️ `tsconfig.json` tiene `target: "es5"`, `strict: true`, `jsx: "react-jsx"`, `noEmit: true`. CRA + `react-scripts` compilan; TS solo hace type-check. Mantener `strict` es **obligatorio**.

---

## 2. Estructura de carpetas

### 2.1 Estado actual

```
frontend/
├── src/
│   ├── App.tsx
│   ├── App.css
│   ├── index.tsx
│   ├── index.css
│   ├── logo.svg
│   ├── react-app-env.d.ts
│   ├── reportWebVitals.ts
│   ├── setupTests.ts
│   └── tests/             # ← Jest solo busca aquí (ver §6)
├── public/                # Estáticos servidos tal cual
├── build/                 # Output de `npm run build` (ignorado por git)
├── jest.config.js
├── tsconfig.json
└── package.json
```

### 2.2 Convención objetivo (TODO conforme crezca)

```
src/
├── main.tsx / index.tsx         # Bootstrap React
├── App.tsx                       # Router top-level
├── routes/                       # Rutas / páginas
├── components/                   # Componentes reutilizables
│   └── <Componente>/
│       ├── <Componente>.tsx
│       ├── <Componente>.module.css
│       └── <Componente>.test.tsx (o en src/tests/, ver §6)
├── features/                     # Slices por dominio (opcional)
├── hooks/                        # Custom hooks (use*)
├── api/                          # Cliente HTTP + tipos del backend
├── lib/                          # Utilidades puras
├── styles/                       # Tokens, variables, globals
├── types/                        # Tipos compartidos
├── tests/                        # Tests Jest (única ruta escaneada hoy)
└── setupTests.ts                 # Setup global (jest-dom, msw, etc.)
```

---

## 3. Comandos npm

| Comando            | Uso                                                                                |
| ------------------ | ---------------------------------------------------------------------------------- |
| `npm start`        | Dev server CRA en **`localhost:3000`** con hot reload.                             |
| `npm run build`    | Build de producción a `build/`. Minificado, con hashes en nombres.                 |
| `npm test`         | Lanza Jest con la **config propia** del repo (`jest.config.js`), **no** la de CRA. |
| `npm run eject`    | ⛔ **NO usar** salvo decisión explícita del equipo (operación irreversible).        |

Para un test concreto: `npx jest src/tests/foo.test.tsx`. Por nombre: `npx jest -t "patrón"`.

> 🔧 **Mejoras pendientes:**
> - Añadir scripts `lint`, `lint:fix`, `format`, `format:check`, `typecheck` (`tsc --noEmit`).
> - Considerar `start:ci` con `CI=true` para builds reproducibles.

---

## 4. Arquitectura y convenciones de componentes

### 4.1 Componentes

- **Function components + hooks**, nada de clases.
- Tipar props con `interface <Componente>Props` o `type`. Evitar `React.FC` (no aporta y prohíbe `children` implícitos en versiones antiguas).
- Componente por archivo, **nombre del archivo = nombre del componente** en `PascalCase.tsx`.
- Un componente "tonto" (presentacional) no debe llamar a la API; recibirlo todo por props.
- Lógica con efectos secundarios → custom hooks (`useFoo`). Los hooks **siempre** empiezan por `use`.

### 4.2 Estado

- Estado local: `useState` / `useReducer`.
- Estado servidor (datos remotos): **TODO decidir**. Recomendado **TanStack Query (React Query)** sobre `useEffect`+`useState` manual, para tener caché, refetch y estados `isLoading`/`error` consistentes.
- Estado global cliente (si llega a hacer falta): preferir **Zustand** o `useContext` puntual antes que Redux. No introducir Redux salvo justificación documentada.

### 4.3 Routing

- **No hay router instalado.** Cuando lo añadamos, **React Router v6** es el default razonable.
- Rutas definidas en `src/routes/` con lazy loading (`React.lazy` + `Suspense`) por página.

### 4.4 API client

- **No existe aún.** Convenciones para cuando se cree (en `src/api/`):
  - Una sola instancia de `fetch`/`axios` con base URL en env (`REACT_APP_API_BASE_URL`).
  - Tipos compartidos con el backend: hoy no hay paquete compartido (no es monorepo), así que **duplicar tipos manualmente** o introducir generación automática desde OpenAPI (TODO: ver `api-spec.yml`).
  - Nunca hardcodear URLs en componentes.

### 4.5 Estilos

- Hoy: CSS plano (`App.css`, `index.css`).
- **TODO decidir** estrategia única antes de que crezca:
  - CSS Modules (`.module.css`) — sin librerías extra, recomendado por simplicidad.
  - Tailwind CSS — si el equipo prefiere utility-first.
- **Convenciones obligatorias** sea cual sea la opción:
  - No CSS global salvo `index.css` (resets + variables raíz).
  - Sin `!important` salvo nota explicativa en comentario.
  - Tokens (colores, espaciados, tipografías) **siempre** vía variables CSS, nunca literales repetidos.

---

## 5. TypeScript

- `strict: true`, `noFallthroughCasesInSwitch: true`, `forceConsistentCasingInFileNames: true` están activos. **No relajar.**
- Prohibido `any` salvo justificación en comentario adyacente.
- Preferir `unknown` + narrowing sobre `any`.
- Usar `import type { ... }` cuando solo se importan tipos (ayuda al tree-shaking y a la claridad).
- `react-app-env.d.ts` está autogestionado por CRA — no editar.

---

## 6. Testing

### 6.1 Configuración Jest (custom)

`frontend/jest.config.js`:

```js
roots: ['<rootDir>/src/tests/'],
transform: { '^.+\\.tsx?$': 'ts-jest' },
testRegex: '(/tests/.*|(\\.|/)(test|spec))\\.tsx?$',
```

→ ⚠️ **La config solo escanea `src/tests/`.** Tests colocados al lado del componente (`src/components/Foo/Foo.test.tsx`) **no serán recogidos**. Dos opciones:

1. **Convención actual (más simple):** todos los tests viven en `src/tests/`, replicando la estructura de `src/`.
2. **Mejora opcional (TODO):** ampliar `roots` a `['<rootDir>/src']` para permitir tests colocalizados. Es lo más estándar con React Testing Library — discutir antes de cambiar.

### 6.2 Convenciones

- Tests de UI con **React Testing Library**: consultas por rol/etiqueta accesible (`getByRole`, `getByLabelText`), evitar `getByTestId` salvo último recurso.
- Interacciones con `@testing-library/user-event` (no `fireEvent`) — refleja mejor el comportamiento real.
- **Nada de snapshot tests** salvo casos muy estables (configuración, mapeos). Suelen aceptarse a ciegas y no detectan regresiones.
- Setup global en `src/setupTests.ts` (jest-dom, MSW server si se introduce, etc.).
- Mock de fetch: **TODO** introducir **MSW (Mock Service Worker)** cuando exista cliente API; evita stubear `fetch`/`axios` por test.

### 6.3 Nombrado

- Archivo: `<Unidad>.test.tsx` (componentes) o `<unidad>.test.ts` (hooks/utils).
- Suites: `describe('<Componente>', ...)`, casos en presente indicativo (`it('renders the candidate name')`).

---

## 7. Estilo de código

### 7.1 ESLint

CRA ya aplica `react-app` + `react-app/jest` a través de `package.json`:

```json
"eslintConfig": { "extends": ["react-app", "react-app/jest"] }
```

→ No introducir un `.eslintrc` paralelo sin razón. Si añades reglas, extiende sobre esta base.

### 7.2 Prettier

**No hay configuración de Prettier en `frontend/`.** El backend usa `singleQuote: true, trailingComma: 'all'`.

🔧 **Mejora pendiente recomendada:** crear `frontend/.prettierrc` con la **misma config que el backend** para coherencia entre proyectos:

```json
{ "singleQuote": true, "trailingComma": "all" }
```

Hasta que se haga, mantener manualmente comillas simples y comas finales para alinear con el backend.

### 7.3 Convenciones de naming

- **Componentes / tipos:** `PascalCase`.
- **Variables, funciones, hooks:** `camelCase`. Hooks **siempre** empiezan por `use`.
- **Constantes globales/configuración:** `SCREAMING_SNAKE_CASE`.
- **CSS Modules:** `<Componente>.module.css`, clases en `camelCase`.
- **Archivos de test:** `<Unidad>.test.tsx` / `<Unidad>.test.ts`.

### 7.4 Imports

- Orden (TODO automatizar con `eslint-plugin-import`):
  1. React y librerías externas.
  2. Imports absolutos internos (si se configura `baseUrl`).
  3. Imports relativos.
  4. Estilos al final.
- Líneas en blanco entre grupos.
- Nunca importar desde `../../../..`. Si lo necesitas, replantea la estructura o configura paths.

---

## 8. Variables de entorno

- CRA expone solo variables con prefijo **`REACT_APP_`** al bundle del cliente. Cualquier otra variable es ignorada en build.
- Convención de nombres:
  - `REACT_APP_API_BASE_URL` — base del backend (cuando exista).
  - `REACT_APP_ENV` — `development` | `staging` | `production`.
- Crear `frontend/.env.example` (TODO) cuando se introduzca la primera var. **Nunca** commitear `.env` con secretos del cliente — y recordar que **todo lo que va al cliente es público**, así que aquí no hay secretos de verdad: claves de API privadas viven en el backend.

---

## 9. Accesibilidad (a11y)

Mínimos obligatorios desde el primer componente:

- Todo input tiene `<label>` asociado (`htmlFor` + `id`) o `aria-label`.
- Botones son `<button>`, enlaces son `<a>`. **No** convertir `<div onClick>` en botón.
- Contraste mínimo WCAG AA en colores de texto.
- Focus visible siempre (no `outline: none` sin sustituto).
- Navegación operable por teclado.
- Imágenes informativas con `alt` descriptivo; decorativas con `alt=""`.

🔧 **Mejora pendiente:** integrar `eslint-plugin-jsx-a11y` (parte de `react-app` ya aporta reglas básicas) y considerar `@axe-core/react` en desarrollo.

---

## 10. Rendimiento

- `React.memo` solo cuando hay un coste real medido — no por defecto.
- `useMemo` / `useCallback` solo si hay un consumidor que se beneficia (referencias estables hacia un hijo memoizado o una dependencia de efecto). En la mayoría de casos son ruido.
- Listas largas: virtualización (`react-window` o similar) cuando superen ~100 items visibles.
- Imágenes: tamaño optimizado, formatos modernos cuando sea posible, `loading="lazy"` para imágenes fuera del viewport inicial.
- Code splitting por ruta con `React.lazy` + `Suspense`.
- Mantener un ojo en `web-vitals` (ya instalado) — TODO conectar `reportWebVitals` a un analytics o consola.

---

## 11. Build y despliegue

- **`npm run build` produce un bundle estático** en `build/` listo para servirse desde cualquier CDN o servidor de estáticos.
- **No** se accede al backend directamente desde el dev server vía CORS sin configurar. Opciones:
  - Configurar `proxy` en `package.json` (CRA lo soporta nativamente) — recomendado para desarrollo local.
  - Configurar CORS en el backend si se sirve cross-origin.
- En producción, ambos proyectos van separados; las URLs absolutas se configuran vía `REACT_APP_API_BASE_URL`.

---

## 12. Git, commits y PRs

- Rama principal `main`, feature branches descriptivas.
- TODO: alinear con el backend si se adopta Conventional Commits.
- Antes de abrir PR: `npm test`, `npm run build`, `npx tsc --noEmit`. (TODO meterlo en CI.)

---

## 13. Checklist rápido al añadir una feature

- [ ] Componentes con tipos de props explícitos, sin `any`.
- [ ] Lógica con efectos extraída a custom hooks cuando se reutilice.
- [ ] Tests Testing Library en `src/tests/...` cubriendo render + interacción principal.
- [ ] Accesibilidad: labels, roles, navegación por teclado.
- [ ] Sin URLs ni magic numbers hardcoded — vía constantes o env.
- [ ] CSS coherente con la estrategia elegida (modules / tailwind) — sin estilos globales nuevos salvo en `index.css`.
- [ ] Si añade env vars: prefijo `REACT_APP_` y documentadas en `.env.example` (cuando exista).
- [ ] `npx tsc --noEmit` y `npm test` limpios.
