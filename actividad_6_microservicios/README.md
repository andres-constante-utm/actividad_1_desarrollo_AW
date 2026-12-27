# Actividad 6 — Aplicación Web con Arquitectura de Microservicios

**Materia:** Desarrollo de Aplicaciones Web · **Universidad Técnica de Manabí**
**Docente:** Ing. Manuel Geovanny Bravo Pico · **Grupo:** APP_J · **Periodo:** 2026-2

Biblioteca hecha con **3 microservicios independientes** (Usuarios, Libros y Préstamos) y un **frontend web** que los consume. Cada servicio tiene su propio esquema de base de datos y se comunican por APIs REST.

## Stack

| Capa | Tecnología |
|------|-----------|
| Backend (3 microservicios) | **NestJS 12** (TypeScript) + **TypeORM 0.3** + `class-validator` + `@nestjs/axios` |
| Frontend | **Angular 22** (componentes standalone, `HttpClient`, formularios reactivos) |
| Base de datos | **PostgreSQL 17**, un esquema por servicio: `usuarios`, `libros`, `prestamos` |
| Pruebas | Jest (unitarias de `PrestamosService`) y `pruebas/pruebas-api.mjs` (aceptación de la API) |
| Entorno local | Docker Compose |
| Despliegue | Supabase (BD) + Render (servicios) + Netlify (frontend) |
| Control de versiones | Git/GitHub, repo `actividad_1_desarrollo_AW`, rama `master` |

## Arquitectura

```
              Frontend Angular  ── Netlify / nginx local (8080)
                 │        │        │
                 ▼        ▼        ▼
        ┌───────────┐ ┌────────────┐ ┌───────────┐
        │ Usuarios  │◄│ Préstamos  │►│  Libros   │     Render / Docker local
        │   :3001   │ │   :3003    │ │   :3002   │     (NestJS + TypeORM)
        └─────┬─────┘ └─────┬──────┘ └─────┬─────┘
              │             │              │
         esquema        esquema        esquema         PostgreSQL
         usuarios      prestamos        libros         Supabase / Docker local
```

Para registrar un préstamo, **Préstamos valida contra Usuarios** (que el usuario exista) y **contra Libros** (que el libro exista y esté disponible), reserva el libro con un `UPDATE` condicionado (`disponible = true`) y guarda el préstamo. Si el guardado falla, libera el libro (acción compensatoria). Si un servicio no responde, devuelve `502`.

## Endpoints

| Servicio | Endpoint | Qué hace |
|----------|----------|----------|
| Usuarios (3001) | `POST /usuarios` | Registrar usuario `{nombre, correo}` |
| | `GET /usuarios` · `GET /usuarios/:id` | Consultar usuarios |
| Libros (3002) | `POST /libros` | Registrar libro `{titulo, autor}` |
| | `GET /libros` · `GET /libros/disponibles` | Consultar libros (todos o solo disponibles) |
| | `GET /libros/:id` | Consultar un libro |
| | `PATCH /libros/:id/reservar` · `/liberar` | Marcar como no disponible / disponible |
| Préstamos (3003) | `POST /prestamos` | Registrar préstamo `{usuario_id, libro_id}` |
| | `GET /prestamos` (`?usuario_id=`) | Historial de préstamos |
| | `POST /prestamos/:id/devolver` | Registrar la devolución (responde 200) |
| Todos | `GET /health` | Comprobar que el servicio está vivo |

Errores: siempre JSON `{ "error": "mensaje" }` (un filtro global de excepciones lo garantiza). Códigos: `400` datos inválidos, `404` no existe, `409` conflicto (correo repetido, libro no disponible, préstamo ya devuelto), `500` error interno, `502` otro servicio no responde.

## Estructura de un servicio NestJS

```
usuarios-service/
├── db/init.sql                       crea el esquema y la tabla (idempotente)
├── src/
│   ├── main.ts                       arranque: CORS, ValidationPipe y filtro de errores
│   ├── app.module.ts                 ConfigModule + TypeOrmModule + módulo del servicio
│   ├── health.controller.ts          GET /health
│   ├── common/                       filtro-excepciones.ts, id-entero.pipe.ts
│   ├── database/inicializacion.service.ts   ejecuta db/init.sql al arrancar
│   └── usuarios/                     usuarios.module / controller / service,
│                                     usuario.entity.ts, dto/crear-usuario.dto.ts
├── Dockerfile  ·  package.json  ·  package-lock.json  ·  tsconfig*.json  ·  nest-cli.json
```

**Base de datos sin `synchronize`:** TypeORM está con `synchronize: false`. Las tablas las crea `db/init.sql`, que el servicio ejecuta al arrancar (`CREATE ... IF NOT EXISTS`). También sirve pegarlo en el SQL Editor de Supabase.

## Ejecutar en el computador (Docker)

Desde esta carpeta:

```bash
docker compose up -d --build
```

- Frontend: <http://localhost:8080>
- APIs: <http://localhost:3001/usuarios> · <http://localhost:3002/libros> · <http://localhost:3003/prestamos>
- Base de datos propia (no usa `daw-db`): `localhost:5433`, usuario/clave/base `biblioteca`.

Para detener: `docker compose down` (con `-v` también borra los datos). No toca los contenedores `daw-dev` ni `daw-db` de la materia.

Sin Docker (necesitas Node 20+ y un PostgreSQL): en cada servicio `npm install` y `npm run start:dev` con las variables `DATABASE_URL`, `PORT` (y `USUARIOS_URL`, `LIBROS_URL` en Préstamos); en `frontend/`, `npm install` y `npm start`.

## Pruebas

**Aceptación de la API** (19 comprobaciones: validaciones, 404, 409, préstamo, devolución y 3 préstamos simultáneos del mismo libro), con los servicios corriendo:

```bash
docker run --rm --network biblioteca_default -v "$PWD/pruebas:/pruebas" \
  -e USUARIOS_URL=http://usuarios:3001 -e LIBROS_URL=http://libros:3002 -e PRESTAMOS_URL=http://prestamos:3003 \
  node:24-alpine node /pruebas/pruebas-api.mjs
```

**Unitarias con Jest** de `PrestamosService` (con `HttpService` simulado: usuario inexistente, libro inexistente, libro no disponible, reserva perdida, éxito, acción compensatoria y servicio caído):

```bash
docker run --rm -v "$PWD/prestamos-service:/app" -w /app node:24-alpine sh -c "npm ci && npm test"
```

Últimas salidas: `pruebas/resultado-pruebas.txt` y `pruebas/resultado-jest.txt`.

## Despliegue: Supabase + Render + Netlify

Hazlo en este orden, porque cada paso necesita datos del anterior. Las contraseñas y la cadena de conexión las escribe cada integrante en los paneles; **no se suben al repositorio**.

### 1. Base de datos en Supabase
1. Crear un proyecto en <https://supabase.com> y guardar la contraseña de la base.
2. Botón **Connect** → pestaña **Session pooler** → copiar la cadena (`postgresql://postgres.xxxx:[PASSWORD]@aws-0-REGION.pooler.supabase.com:5432/postgres`) y reemplazar `[PASSWORD]`.
3. Usa el **Session pooler** y no la conexión directa: la directa solo funciona por IPv6 y Render puede no alcanzarla.
4. No hay que crear tablas: cada servicio ejecuta su `db/init.sql` al arrancar (crea su esquema y su tabla).

### 2. Microservicios NestJS en Render
En <https://dashboard.render.com> → **New → Web Service** → conectar el repositorio de GitHub. Repetir **3 veces**:

| Campo | Usuarios | Libros | Préstamos |
|-------|----------|--------|-----------|
| Name | `usuarios-service` | `libros-service` | `prestamos-service` |
| Root Directory | `actividad_6_microservicios/usuarios-service` | `actividad_6_microservicios/libros-service` | `actividad_6_microservicios/prestamos-service` |
| Runtime | Node | Node | Node |
| Branch | `master` | `master` | `master` |
| Build Command | `npm install --include=dev && npm run build` | igual | igual |
| Start Command | `npm run start:prod` | igual | igual |
| Health Check Path | `/health` | `/health` | `/health` |
| Instance Type | Free | Free | Free |

El build lleva `--include=dev` porque el compilador (Nest CLI y TypeScript) está en `devDependencies`.

Variables de entorno (**Environment**):
- Los 3 servicios: `DATABASE_URL` (cadena de Supabase) y `DB_SSL` = `true`.
- Solo Préstamos: `USUARIOS_URL` y `LIBROS_URL` = las URLs públicas de Render de Usuarios y Libros (por eso se crea Préstamos al final).

Alternativa: `render.yaml` de esta carpeta (**New → Blueprint**, indicando la ruta `actividad_6_microservicios/render.yaml`); igual hay que escribir a mano las variables marcadas.

Comprobar que cada servicio responde: `https://TU-SERVICIO.onrender.com/health`.

### 3. Frontend Angular en Netlify
En <https://www.netlify.com> → **Add new site → Import an existing project** → el repositorio.
- **Base directory:** `actividad_6_microservicios/frontend`
- Build command (`node build-config.js && npm ci && npm run build`), publish directory (`dist/frontend/browser`) y `NODE_VERSION` se leen de `netlify.toml`.
- **Environment variables:** `USUARIOS_URL`, `LIBROS_URL` y `PRESTAMOS_URL` con las URLs de Render (sin `/` al final).

La configuración es **en tiempo de ejecución**: Angular lee `window.CONFIG` del archivo `config.js`. `build-config.js` lo genera en Netlify con las variables de entorno; localmente trae las URLs de `localhost`. Así no hay URLs fijas dentro del código.

### Cosas a tener en cuenta
- En el plan gratuito de Render los servicios se **duermen tras ~15 min sin uso** y la primera petición tarda hasta ~1 minuto. Conviene abrir los 3 `/health` antes de mostrarle la aplicación al docente.
- Verifica que el plan gratuito de cada plataforma siga disponible y sus límites al momento de desplegar.
- Las URLs publicadas van en la Tabla 1 del informe.

## Informe

El informe oficial (formato APA 7) es `docs/constante_andres_actividad6.docx`. Se redactó aparte y **no se genera desde el código**: no lo sobrescribas. Moodle pide PDF: ábrelo en Word y usa **Archivo → Exportar → PDF**.

## Estructura general

```
actividad_6_microservicios/
├── docker-compose.yml        entorno local (db, 3 servicios y frontend)
├── render.yaml               blueprint opcional de Render
├── .env.example              variables de entorno de producción (sin valores reales)
├── usuarios-service/         NestJS (ver estructura arriba)
├── libros-service/           NestJS
├── prestamos-service/        NestJS + prestamos.service.spec.ts (Jest)
├── frontend/                 Angular: src/app (servicios, usuarios, libros, prestamos),
│                             public/config.js, build-config.js, netlify.toml, Dockerfile
├── pruebas/                  pruebas-api.mjs, resultado-pruebas.txt y resultado-jest.txt
└── docs/                     constante_andres_actividad6.docx (informe oficial)
```

## Tabla de aportes

Propuesta de reparto; debe coincidir con lo que cada integrante hizo realmente (la tabla oficial está en el informe).

| Integrante | Parte |
|------------|-------|
| Andrés Gonzalo Constante Murillo | Arquitectura general, docker-compose, repositorio, ejecución de pruebas y despliegue |
| Jessenia Belén Cruz Rojas | Microservicio de Usuarios (NestJS) |
| Solange Dayanara Iñiguez Páraga | Microservicio de Libros (NestJS) |
| Francisco Xavier Reyes Muñoz | Microservicio de Préstamos (NestJS) |
| Alba Alexandra Silva Pila | Frontend Angular |
| Ronnie Guillermo Tirira Morales | Documentación e informe |
