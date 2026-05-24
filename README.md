# LTI - Talent Tracking System  | EN

This project is a full-stack application with a React frontend and an Express backend using Prisma as an ORM. The frontend is initiated with Create React App, and the backend is written in TypeScript.

## About the Project

**LTI** is a startup that connects candidates with companies, building the **Applicant Tracking System (ATS) of the future**. An ATS is the platform that orchestrates the entire recruiting lifecycle for an employer: from publishing a job opening to hiring the final candidate.

The system covers the seven phases of the ATS lifecycle (see `docs/ats.jpg`):

1. **Creating Jobs** — Recruiters define job openings, requirements and hiring pipelines.
2. **Jobs Published on Job Boards, Website, Social Media, etc.** — Openings are distributed across multiple channels.
3. **Job Applications Received** — Candidates apply; the system centralizes incoming applications.
4. **Applications are Reviewed** — Recruiters screen candidates against role requirements.
5. **Online Tests are Conducted** — Selected candidates take technical or behavioral assessments.
6. **Interviews are Scheduled** — The platform coordinates interview rounds with hiring teams.
7. **Selected Applicants are Hired** — Final offers are made and onboarding begins.

This repository is the technical scaffold (React + Express + Prisma + PostgreSQL) on top of which the ATS domain will be built. See `docs/backend-standards.md` and `docs/frontend-standards.md` for the development standards.

## How to run everything

Prerequisites: Docker, Node 18+.

1. Install root orchestration deps: `npm install`
2. Install backend deps: `cd backend && npm install`
3. Install frontend deps: `cd frontend && npm install`
4. Install e2e deps + browser: `cd e2e && npm install && npx playwright install chromium`
5. Copy env templates: `cp backend/.env.example backend/.env` (fill in if needed) and `cp e2e/.env.test.example e2e/.env.test`
6. From the repo root:

| Command | What it does |
|---------|--------------|
| `npm run db:up`     | Start PostgreSQL in Docker. |
| `npm run db:setup`  | One-time: create `LTIdb_test` + `LTIdb_e2e` and apply migrations. |
| `npm run dev`       | Backend on :3010 + Frontend on :3000 in parallel. |
| `npm run test:back` | Backend Jest unit + integration tests with coverage. |
| `npm run test:front`| Frontend Jest tests with coverage. |
| `npm run test:e2e`  | Playwright end-to-end tests (auto-starts both servers). |
| `npm run test:all`  | All three test suites sequentially. |

### Add Candidate feature

- **API:** `POST/GET/DELETE /api/v1/candidates`, `GET /api/v1/candidates/:id/cv`
- **UI:** `/dashboard`, `/candidates`, `/candidates/new`
- **Design spec:** `docs/superpowers/specs/2026-05-24-anadir-candidato-design.md`
- **Implementation plan:** `docs/superpowers/plans/2026-05-24-anadir-candidato.md`
- **Data model:** `docs/data-model.md`
- **OpenAPI:** `docs/api-spec.yml`
- **Standards:** `docs/backend-standards.md`, `docs/frontend-standards.md`

## Directory and File Explanation

- `backend/`: Contains the server-side code written in Node.js.
  - `src/`: Contains the source code for the backend.
    - `index.ts`:  The entry point for the backend server.
  - `prisma/`: Contains the Prisma schema file for ORM.
  - `tsconfig.json`: TypeScript configuration file.
  - `.env`: Contains the environment variables.
- `frontend/`: Contains the client-side code written in React.
  - `src/`: Contains the source code for the frontend.
  - `public/`: Contains static files such as the HTML file and images.
  - `build/`: Contains the production-ready build of the frontend.
- `docker-compose.yml`: Contains the Docker Compose configuration to manage your application's services.
- `README.md`: This file contains information about the project and instructions on how to run it.

## Project Structure

The project is divided into two main directories: `frontend` and `backend`.

### Frontend

The frontend is a React application, and its main files are located in the `src` directory. The `public` directory contains static assets, and the build directory contains the production `build` of the application.

### Backend

El backend es una aplicación Express escrita en TypeScript.
- The `src` directory contains the source code
- The `prisma` directory contains the Prisma schema.

## First steps

To get started with this project, follow these steps:

1. Clone the repo
2. install the dependencias for frontend and backend
```sh
cd frontend
npm install

cd ../backend
npm install
```
3. Build the backend server
```
cd backend
npm run build
````
4. Run the backend server
```
cd backend
npm run dev 
```

5. In a new terminal window, build the frontend server:
```
cd frontend
npm run build
```
6. Start the frontend server
```
cd frontend
npm start
```

The backend server will be running at http://localhost:3010, and the frontend will be available at http://localhost:3000.

## Docker y PostgreSQL

This project uses Docker to run a PostgreSQL database. Here's how to get it up and running:

Install Docker on your machine if you haven't done so already. You can download it here.
Navigate to the root directory of the project in your terminal.
Run the following command to start the Docker container:
```
docker-compose up -d
```
This will start a PostgreSQL database in a Docker container. The -d flag runs the container in detached mode, meaning it runs in the background.

To access the PostgreSQL database, you can use any PostgreSQL client with the following connection details:
 - Host: localhost
 - Port: 5432
 - User: postgres
 - Password: password
 - Database: mydatabase

Please replace User, Password, and Database with the actual user, password, and database name specified in your .env file.

To stop the Docker container, run the following command:
```
docker-compose down
```

# LTI - Sistema de Seguimiento de Talento  | ES

Este proyecto es una aplicación full-stack con un frontend en React y un backend en Express usando Prisma como ORM. El frontend se inicia con Create React App y el backend está escrito en TypeScript.

## Sobre el Proyecto

**LTI** es una startup que conecta candidatos con empresas, con la misión de construir el **Sistema de Seguimiento de Candidatos (ATS, _Applicant Tracking System_) del futuro**. Un ATS es la plataforma que orquesta todo el ciclo de reclutamiento de una empresa: desde la publicación de una vacante hasta la contratación del candidato final.

El sistema cubre las siete fases del ciclo ATS (ver `docs/ats.jpg`):

1. **Creación de vacantes** — Los reclutadores definen ofertas, requisitos y procesos de selección.
2. **Publicación de vacantes** — Las ofertas se distribuyen en portales de empleo, la web corporativa, redes sociales y otros canales.
3. **Recepción de candidaturas** — Los candidatos aplican y el sistema centraliza las postulaciones.
4. **Revisión de candidaturas** — El equipo de selección evalúa a los candidatos frente a los requisitos del puesto.
5. **Pruebas online** — Los candidatos seleccionados realizan pruebas técnicas o de comportamiento.
6. **Programación de entrevistas** — La plataforma coordina las rondas de entrevista con el equipo contratante.
7. **Contratación** — Se realizan las ofertas finales y comienza el onboarding del nuevo empleado.

Este repositorio es el esqueleto técnico (React + Express + Prisma + PostgreSQL) sobre el que se construirá el dominio del ATS. Consulta `docs/backend-standards.md` y `docs/frontend-standards.md` para los estándares de desarrollo.

## Cómo correr todo

Requisitos: Docker, Node 18+.

1. Instala dependencias de orquestación raíz: `npm install`
2. Instala dependencias del backend: `cd backend && npm install`
3. Instala dependencias del frontend: `cd frontend && npm install`
4. Instala dependencias e2e + navegador: `cd e2e && npm install && npx playwright install chromium`
5. Copia las plantillas de entorno: `cp backend/.env.example backend/.env` (rellena si hace falta) y `cp e2e/.env.test.example e2e/.env.test`
6. Desde la raíz del repositorio:

| Comando | Qué hace |
|---------|----------|
| `npm run db:up`     | Arranca PostgreSQL en Docker. |
| `npm run db:setup`  | Una vez: crea `LTIdb_test` + `LTIdb_e2e` y aplica migraciones. |
| `npm run dev`       | Backend en :3010 + Frontend en :3000 en paralelo. |
| `npm run test:back` | Tests Jest unitarios + integración del backend con cobertura. |
| `npm run test:front`| Tests Jest del frontend con cobertura. |
| `npm run test:e2e`  | Tests end-to-end de Playwright (arranca ambos servidores). |
| `npm run test:all`  | Las tres suites de tests secuencialmente. |

### Feature "Añadir Candidato"

- **API:** `POST/GET/DELETE /api/v1/candidates`, `GET /api/v1/candidates/:id/cv`
- **UI:** `/dashboard`, `/candidates`, `/candidates/new`
- **Spec de diseño:** `docs/superpowers/specs/2026-05-24-anadir-candidato-design.md`
- **Plan de implementación:** `docs/superpowers/plans/2026-05-24-anadir-candidato.md`
- **Modelo de datos:** `docs/data-model.md`
- **OpenAPI:** `docs/api-spec.yml`
- **Estándares:** `docs/backend-standards.md`, `docs/frontend-standards.md`

## Explicación de Directorios y Archivos

- `backend/`: Contiene el código del lado del servidor escrito en Node.js.
  - `src/`: Contiene el código fuente para el backend.
    - `index.ts`: El punto de entrada para el servidor backend.
  - `prisma/`: Contiene el archivo de esquema de Prisma para ORM.
  - `tsconfig.json`: Archivo de configuración de TypeScript.
  - `.env`: Contiene las variables de entorno.
- `frontend/`: Contiene el código del lado del cliente escrito en React.
  - `src/`: Contiene el código fuente para el frontend.
  - `public/`: Contiene archivos estáticos como el archivo HTML e imágenes.
  - `build/`: Contiene la construcción lista para producción del frontend.
- `docker-compose.yml`: Contiene la configuración de Docker Compose para gestionar los servicios de tu aplicación.
- `README.md`: Este archivo contiene información sobre el proyecto e instrucciones sobre cómo ejecutarlo.

## Estructura del Proyecto

El proyecto está dividido en dos directorios principales: `frontend` y `backend`.

### Frontend

El frontend es una aplicación React y sus archivos principales están ubicados en el directorio `src`. El directorio `public` contiene activos estáticos y el directorio `build` contiene la construcción de producción de la aplicación.

### Backend

El backend es una aplicación Express escrita en TypeScript.
- El directorio `src` contiene el código fuente
- El directorio `prisma` contiene el esquema de Prisma.

## Primeros Pasos

Para comenzar con este proyecto, sigue estos pasos:

1. Clona el repositorio.
2. Instala las dependencias para el frontend y el backend:
```sh
cd frontend
npm install

cd ../backend
npm install
```
3. Construye el servidor backend:
```
cd backend
npm run build
````
4. Inicia el servidor backend:
```
cd backend
npm run dev 
```

5. En una nueva ventana de terminal, construye el servidor frontend:
```
cd frontend
npm run build
```
6. Inicia el servidor frontend:
```
cd frontend
npm start
```

El servidor backend estará corriendo en http://localhost:3010 y el frontend estará disponible en http://localhost:3000.

## Docker y PostgreSQL

Este proyecto usa Docker para ejecutar una base de datos PostgreSQL. Así es cómo ponerlo en marcha:

Instala Docker en tu máquina si aún no lo has hecho. Puedes descargarlo desde aquí.
Navega al directorio raíz del proyecto en tu terminal.
Ejecuta el siguiente comando para iniciar el contenedor Docker:
```
docker-compose up -d
```
Esto iniciará una base de datos PostgreSQL en un contenedor Docker. La bandera -d corre el contenedor en modo separado, lo que significa que se ejecuta en segundo plano.

Para acceder a la base de datos PostgreSQL, puedes usar cualquier cliente PostgreSQL con los siguientes detalles de conexión:
 - Host: localhost
 - Port: 5432
 - User: postgres
 - Password: password
 - Database: mydatabase

Por favor, reemplaza User, Password y Database con el usuario, la contraseña y el nombre de la base de datos reales especificados en tu archivo .env.

Para detener el contenedor Docker, ejecuta el siguiente comando:
```
docker-compose down
```
