# Backend Standards — LTI Talent Tracking System

> Estándares de desarrollo para el servicio backend.
>
> Este documento mezcla **convenciones obligatorias** (lo que el repo ya impone hoy y debe respetarse) con **mejoras pendientes / TODO** (decisiones que aún no se han tomado o trabajos sugeridos). El backend está hoy en estado de esqueleto (`GET /` + modelo `User` placeholder), así que las secciones marcadas como TODO se irán consolidando a medida que crezca el dominio.

---

## 1. Stack y versiones

| Capa             | Tecnología                                  | Versión   |
| ---------------- | ------------------------------------------- | --------- |
| Runtime          | Node.js                                     | ≥ 18 LTS  |
| Lenguaje         | TypeScript                                  | `^4.9.5`  |
| Framework HTTP   | Express                                     | `^4.19.2` |
| ORM              | Prisma + `@prisma/client`                   | `^5.13.0` |
| Base de datos    | PostgreSQL (Docker, imagen `postgres`)      | —         |
| Validación       | `zod` v3                                    | ✅ activo — `src/schemas/`, `src/config/env.ts` |
| Documentación API| `swagger-jsdoc` + `swagger-ui-express`      | instalados, **Swagger UI no cableado aún** (OpenAPI YAML en `docs/api-spec.yml`) |
| Test runner      | Jest + `ts-jest` + `supertest`              | `^29.x`   |
| Lint/format      | ESLint 9 + Prettier 3                       | —         |
| Dev runner       | `ts-node-dev` (`--respawn --transpile-only`)| —         |

> ⚠️ El `tsconfig.json` tiene `target: "es5"` y `strict: true`. Mantener `strict` activo es **obligatorio**. Subir `target` a `es2020`+ es un TODO razonable cuando se confirme el entorno de despliegue.

---

## 2. Estructura de carpetas (convención)

```
backend/
├── src/
│   ├── index.ts          # Punto de entrada: crea app Express y PrismaClient
│   └── tests/            # Tests Jest (también vale cualquier *.test.ts / *.spec.ts)
├── prisma/
│   └── schema.prisma     # Esquema único de Prisma
├── dist/                 # Salida de `tsc` (no editar a mano, ignorado por git)
├── .env                  # ⚠️ Hoy está commiteado (ver §8)
├── .eslintrc.js
├── .prettierrc
├── jest.config.js
├── tsconfig.json
└── package.json
```

**Convención obligatoria:** todo el código fuente vive bajo `backend/src/`. `dist/` se regenera y no debe modificarse manualmente.

✅ **Hecho** — estructura por capas implementada en `backend/src/` (`routes/`, `controllers/`, `services/`, `repositories/`, `middlewares/`, `schemas/`, `config/`, `lib/`):

```
src/
├── index.ts              # Solo bootstrap (app.listen)
├── app.ts                # Construcción del Express app (testeable sin abrir el puerto)
├── routes/               # Routers por recurso  → candidates.routes.ts
├── controllers/          # Manejadores HTTP (thin) → candidates.controller.ts
├── services/             # Lógica de negocio     → candidates.service.ts
├── repositories/         # Acceso a datos via Prisma → candidates.repository.ts
├── middlewares/          # error-handler.ts, upload.middleware.ts
├── schemas/              # Validación zod        → candidate.schema.ts
├── config/               # Validación de env     → env.ts
├── lib/                  # Utilidades transversales (errors.ts, logger.ts, file-storage.ts, async-handler.ts)
└── tests/
```

---

## 3. Comandos npm

| Comando                     | Uso                                                                              |
| --------------------------- | -------------------------------------------------------------------------------- |
| `npm run dev`               | Levanta el API en **`localhost:3010`** con recarga en caliente (`ts-node-dev`).  |
| `npm run build`             | Compila TS → `dist/`.                                                            |
| `npm start`                 | Ejecuta `dist/index.js` (requiere haber hecho `build`).                          |
| `npm run start:prod`        | Atajo `build && start`.                                                          |
| `npm test`                  | Lanza Jest. Para un solo archivo: `npx jest path/to/file.test.ts`. Por nombre: `npx jest -t "patrón"`. |
| `npm run prisma:generate`   | Regenera `@prisma/client` tras editar `schema.prisma`.                            |
| `npx prisma migrate dev --name <name>` | Crea + aplica migración (no aliasado en `package.json`).               |

**No existe script `lint` ni `format`** en `package.json`. Invoca directamente:

```sh
npx eslint .
npx prettier --check .
npx prettier --write .
```

> 🔧 **Mejora pendiente:** añadir scripts `lint`, `lint:fix`, `format`, `format:check`, `typecheck` (`tsc --noEmit`) y un script `ci` que los encadene.

---

## 4. Arquitectura de la aplicación

### 4.1 `src/index.ts` — convenciones actuales

- **Express app y PrismaClient se exportan** desde `index.ts`:
  ```ts
  export const app = express();
  export default prisma;
  ```
  → Los tests deben **importar `app` y `prisma`** desde aquí en lugar de instanciar nuevos clientes.

- **`dotenv.config()` se ejecuta en tiempo de import**: `DATABASE_URL` y cualquier env var debe estar disponible antes de que se importe el módulo (Jest la carga vía `setupFiles`). ✅ **Hecho** — `src/config/env.ts` valida con zod todas las variables requeridas al arrancar; si falta alguna, el proceso aborta con mensaje claro antes de levantar el servidor.

- **Existe un único error handler global** al final del pipeline:
  ```ts
  app.use((err, req, res, next) => { ... });
  ```
  → Los nuevos handlers **deben llamar a `next(err)`** en lugar de manejar el 500 inline. No respondas `res.status(500)` desde un controlador salvo casos justificados.

- ✅ **Hecho** — el puerto ya no está hardcodeado. `src/index.ts` lee `env.PORT` del módulo `src/config/env.ts`, que valida variables de entorno con zod al arrancar (`backend/src/config/env.ts`).

### 4.2 Rutas y handlers (convención cuando se añadan)

- Una ruta por recurso, montada con `app.use('/api/v1/<resource>', router)`.
- Los controladores deben ser `async` y delegar la lógica a un servicio. ✅ **Hecho** — se usa `asyncHandler(fn)` (`backend/src/lib/async-handler.ts`) que hace `Promise.resolve(fn(req,res,next)).catch(next)`, sin `express-async-errors`.
- Nunca acceder a `prisma` directamente desde un controlador en código de producción: pasar por una capa de servicio/repositorio. (En el esqueleto actual aún no aplica.)

### 4.3 Errores

- ✅ **Hecho** — jerarquía de errores tipados implementada en `backend/src/lib/errors.ts` (`AppError`, `NotFoundError`, `ValidationError`, `ConflictError`). El error handler global en `backend/src/middlewares/error-handler.ts` los traduce a códigos HTTP apropiados. No se exponen stacks ni mensajes internos en producción.

### 4.4 Versionado de API

- ✅ **Hecho** — prefijo `/api/v1` adoptado. Los endpoints de candidatos se montan bajo `/api/v1/candidates` (ver `backend/src/routes/candidates.routes.ts`).

---

## 5. Persistencia y Prisma

- **Una única `PrismaClient`** en todo el proceso (la instanciada en `src/index.ts`). Nunca crear más instancias en rutas o servicios — agotaría el pool de conexiones.
- **Migraciones:** siempre vía `npx prisma migrate dev --name <nombre-descriptivo>` durante desarrollo. Commit del directorio `prisma/migrations/` (cuando exista).
- **Tras editar `schema.prisma`:** ejecutar `npm run prisma:generate` para tener tipos actualizados. CI debería ejecutarlo automáticamente (TODO).
- **El esquema actual contiene solo `User { id, email @unique, name? }`** como placeholder. El modelo de dominio real (candidatos, ofertas, procesos, etc.) está pendiente de diseño — ver `data-model.md` cuando exista.

---

## 6. Testing

### 6.1 Configuración Jest

`jest.config.js`:

```js
roots: ['<rootDir>/src'],
testRegex: '(/tests/.*|(\\.|/)(test|spec))\\.tsx?$',
```

→ Jest escanea **cualquier archivo bajo `src/`** que esté en una carpeta `tests/` **o** termine en `.test.ts` / `.spec.ts`. Es decir, los tests pueden colocarse en `src/tests/` o colocados junto al código (`src/services/foo.service.test.ts`).

### 6.2 Convenciones

- **Tests de integración HTTP:** usar `supertest` contra el `app` exportado, sin `app.listen`:
  ```ts
  import request from 'supertest';
  import { app } from '../index';
  it('GET /', async () => {
    const res = await request(app).get('/');
    expect(res.status).toBe(200);
  });
  ```
- **Tests con DB:** usar una base de datos de tests aislada (TODO: configurar `DATABASE_URL_TEST` y `globalSetup`/`globalTeardown` que aplique migraciones y limpie tablas).
- **Mocking:** preferir tests contra la DB real (Postgres en Docker) sobre mocks de Prisma. Solo mockear servicios externos (correo, terceros).
- **Cobertura:** ✅ **Hecho** — umbral fijado en `backend/jest.config.js`: 90 % en lines, branches, functions y statements. Scripts de prueba disponibles: `npm test` (unit), `npm run test:coverage`.

### 6.3 Nombrado

- Archivos: `<unidad>.test.ts` o `<unidad>.spec.ts` (cualquiera de los dos vale).
- Suites: `describe('<UnitName>', ...)`, casos en presente indicativo (`it('returns 404 when user is missing')`).

---

## 7. Estilo de código

### 7.1 ESLint

```js
// .eslintrc.js
module.exports = { extends: ['plugin:prettier/recommended'] };
```

Hoy ESLint **solo aplica las reglas de Prettier**. Es deliberadamente mínimo, pero **TODO:** añadir reglas TS específicas (`@typescript-eslint/recommended`, `eslint-plugin-import` para orden de imports, `eslint-plugin-jest`).

### 7.2 Prettier

```json
{ "singleQuote": true, "trailingComma": "all" }
```

Convenciones obligatorias:

- **Comillas simples** en strings.
- **Coma final** en arrays, objetos y argumentos multilínea.
- (Implícitos por defaults de Prettier 3) Sangría 2 espacios, punto y coma obligatorio, ancho 80.

### 7.3 TypeScript

- `strict: true` es **innegociable**. Nada de `any` salvo justificado en comentario.
- `forceConsistentCasingInFileNames: true` — los imports deben respetar mayúsculas/minúsculas.
- Preferir `interface` para formas públicas, `type` para uniones/utility types. (Convención de equipo — TODO formalizar si crece.)
- Nombres en `camelCase` para funciones/variables, `PascalCase` para tipos/clases, `SCREAMING_SNAKE_CASE` para constantes globales.

### 7.4 Imports

- Orden recomendado (TODO automatizar con `eslint-plugin-import`):
  1. Built-ins de Node (`fs`, `path`).
  2. Dependencias externas.
  3. Imports internos absolutos.
  4. Imports relativos (`./`, `../`).
- Separar grupos con línea en blanco.

---

## 8. Configuración, secrets y entornos

### 8.1 Estado actual (⚠️)

- `backend/.env` **está commiteado en el repo** (ver `.gitignore`, que excluye `.env.example` en lugar de `.env`).
- Las credenciales en `.env` y en `docker-compose.yml` **deben mantenerse en sincronía**:
  - `docker-compose.yml`: `LTIdbUser` / `D1ymf8wyQEGthFR1E9xhCq` / `LTIdb`.
  - `backend/.env`: `DB_USER` / `DB_PASSWORD` / `DB_NAME` con los mismos valores.
- Las credenciales del README (`postgres` / `password` / `mydatabase`) están **obsoletas** — ignorar.

### 8.2 Convenciones obligatorias

- Tratar las credenciales actuales como **dev-only**. **Nunca** reutilizar este `.env` en staging/producción.
- Cualquier nueva env var: añadirla a `.env`, a un `.env.example` (a crear) y documentarla aquí.

### 8.3 Mejoras pendientes

- ✅ **Hecho** — `backend/.env.example` creado con los nombres de variables sin valores reales.
- 🔧 **Pendiente** — Mover `.env` a `.gitignore` y rotar credenciales locales tras el cambio.
- ✅ **Hecho** — validación de env vars al arrancar con zod en `backend/src/config/env.ts` (ver §4.1).
- ✅ **Hecho** — puerto leído de `env.PORT` (ver §4.1 y `backend/src/config/env.ts`).

---

## 9. Logging y observabilidad

Estado actual: existe un wrapper mínimo en `backend/src/lib/logger.ts` (todavía sobre `console`). El error handler usa este logger en lugar de `console.error` directamente.

**Pendiente (aún no hecho):**

- 🔧 Adoptar un logger estructurado (`pino` recomendado por su bajo overhead, o `winston`) — el wrapper actual es un envoltorio trivial de `console`.
- 🔧 Niveles: `error`, `warn`, `info`, `debug`. `debug` solo cuando `LOG_LEVEL=debug`.
- 🔧 Nunca loguear secrets, tokens ni passwords, ni el body completo de requests sin saneamiento.
- 🔧 Endpoint `/health` que devuelva `200 OK` con `{ status, db: 'up'|'down' }`.

---

## 10. Documentación de API

- `swagger-jsdoc` + `swagger-ui-express` están en `dependencies`, **pero Swagger UI no está cableado todavía** (🔧 pendiente).
- ✅ **Hecho** — `docs/api-spec.yml` existe y documenta el endpoint `POST /api/v1/candidates` como fuente de verdad OpenAPI.
- 🔧 **Pendiente** — servir Swagger UI en `/api/docs` (solo en `NODE_ENV !== 'production'` o detrás de auth) e integrar el YAML con `swagger-jsdoc`.

---

## 11. Git, commits y PRs

- **Rama principal:** `main`. Feature branches con nombre descriptivo (`feat/<resumen>`, `fix/<resumen>`).
- **TODO:** decidir si se adopta Conventional Commits (`feat:`, `fix:`, `chore:`, `refactor:`, `test:`, `docs:`). Recomendado para automatizar changelog.
- Antes de abrir PR: `npx eslint .`, `npx prettier --check .`, `npm test`, `npm run build`. (TODO: meterlo en CI.)
- PRs pequeños y enfocados. Si tocan `schema.prisma`, incluir la migración generada.

---

## 12. Seguridad

- ✅ **Hecho** — validación de input (body, params, query) con zod en `backend/src/schemas/candidate.schema.ts`.
- ✅ **Hecho** — `helmet` y `cors` con allowlist (`CORS_ORIGIN` de env) configurados en `backend/src/app.ts`.
- ✅ **Hecho** — upload de ficheros: límite de tamaño via multer (`MAX_FILE_SIZE_MB`) en `backend/src/middlewares/upload.middleware.ts`, verificación de magic bytes (file-type) y protección path-traversal en `backend/src/lib/file-storage.ts`.
- ✅ **Hecho** — errores internos no se exponen al cliente (ver `backend/src/middlewares/error-handler.ts`).
- 🔧 **Pendiente** — Rate limiting (`express-rate-limit`) en endpoints públicos (fuera de alcance de esta feature).
- 🔧 **Pendiente** — Auth: TBD (probablemente JWT + refresh tokens o sesiones).

---

## 13. Checklist rápido al añadir una feature

- [ ] Modelo Prisma actualizado + migración generada (`prisma migrate dev`).
- [ ] `npm run prisma:generate` ejecutado y commit incluido si cambian tipos.
- [ ] Servicio y/o repositorio creados (no lógica en controladores).
- [ ] Validación del input en el borde HTTP.
- [ ] Errores propagados con `next(err)`, no `res.status(500)` inline.
- [ ] Tests Jest cubriendo el camino feliz + al menos un caso de error.
- [ ] `npx eslint .` y `npx prettier --check .` limpios.
- [ ] Si añade env vars: documentadas aquí y reflejadas en `.env.example`.
- [ ] Si añade endpoints públicos: bloque OpenAPI / actualización de `api-spec.yml`.
