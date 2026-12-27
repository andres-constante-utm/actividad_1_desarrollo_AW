# Actividad 6 — Aplicación Web con Arquitectura de Microservicios

**Materia:** Desarrollo de Aplicaciones Web · **Universidad Técnica de Manabí** · 6.º nivel
**Docente:** Ing. Manuel Geovanny Bravo Pico · **Grupo:** APP_J · **Periodo:** 2026-2
**Entrega:** lunes 28 de diciembre de 2026, 23:59 (informe en PDF)

Esta guía explica **qué se va a construir**, **con qué tecnologías** y **qué parte le toca a cada integrante**. Cada integrante sube al repositorio la carpeta que le corresponde y todos trabajamos sobre `master` (el grupo no usa ramas ni Pull Request).

## 1. Qué se pide

Una aplicación web de **biblioteca** hecha con **microservicios**: servicios independientes que se comunican por APIs REST. El enunciado de la actividad exige:

1. Tres microservicios (**Usuarios**, **Libros** y **Préstamos**), cada uno con sus propias tablas independientes.
2. **Comunicación entre servicios:** antes de registrar un préstamo, el servicio de Préstamos valida contra Usuarios (que el usuario exista) y contra Libros (que el libro esté disponible).
3. Un **frontend web** que consuma las APIs y permita hacer todas las operaciones.
4. **Tabla de aportes** por integrante (quién desarrolló qué parte).
5. **Enlace al repositorio Git** compartido del grupo.
6. **Comentarios en el código**, tanto en el frontend como en el backend.

| Microservicio | Operaciones |
|---------------|-------------|
| Usuarios | Registrar usuarios · Consultar usuarios registrados |
| Libros | Registrar libros · Consultar libros disponibles |
| Préstamos | Registrar préstamos · Consultar historial de préstamos |

## 2. Stack de programación (obligatorio)

| Capa | Tecnología |
|------|-----------|
| Backend (3 microservicios) | **NestJS** (TypeScript) con **TypeORM** |
| Frontend | **Angular** (componentes standalone, `HttpClient`, formularios reactivos) |
| Base de datos | **PostgreSQL**, un esquema por servicio: `usuarios`, `libros`, `prestamos` |
| Validación | `class-validator` (DTOs) y `ValidationPipe` global |
| Comunicación entre servicios | `HttpService` de `@nestjs/axios` |
| Pruebas | Jest (unitarias de `PrestamosService`) y `pruebas/pruebas-api.mjs` (aceptación de la API) |
| Entorno local | Docker y Docker Compose |
| Despliegue | **Supabase** (base de datos) · **Render** (los 3 servicios) · **Netlify** (frontend) |
| Control de versiones | Git y GitHub, repositorio `actividad_1_desarrollo_AW`, rama `master` |

Versiones de referencia: Node.js 24.19.0, NestJS 12.7.6, TypeORM 0.3.31, `@nestjs/typeorm` 12.0.4, Angular 22.3.4, TypeScript 6.0.3, PostgreSQL 17.11, Jest 30.5.2 y ts-jest 29.4.16.

## 3. Arquitectura

```
              Frontend Angular  ── Netlify (puerto local 8080)
                 │        │        │
                 ▼        ▼        ▼
        ┌───────────┐ ┌────────────┐ ┌───────────┐
        │ Usuarios  │◄│ Préstamos  │►│  Libros   │     Render (puertos locales
        │   :3001   │ │   :3003    │ │   :3002   │     3001, 3002 y 3003)
        └─────┬─────┘ └─────┬──────┘ └─────┬─────┘
              │             │              │
         esquema        esquema        esquema         PostgreSQL
         usuarios      prestamos        libros         Supabase (local: puerto 5433)
```

Reglas de la arquitectura:

- Cada servicio es **dueño de sus datos**: solo lee y escribe en su propio esquema. No hay llaves foráneas entre esquemas.
- La única comunicación entre servicios es la de Préstamos hacia Usuarios y Libros, por HTTP.
- Las tablas las crea el script `db/init.sql` de cada servicio al arrancar. **No** se usa `synchronize: true` de TypeORM.
- Las URLs y las credenciales van en **variables de entorno**, nunca escritas en el código.

## 4. Contrato de las APIs (lo que todos deben respetar)

Para que las partes encajen aunque las hagan personas distintas, este contrato no se cambia sin avisar al grupo.

| Servicio (puerto) | Endpoint | Qué hace |
|-------------------|----------|----------|
| Usuarios (3001) | `POST /usuarios` | Registrar usuario `{ nombre, correo }` → 201 |
| | `GET /usuarios` · `GET /usuarios/:id` | Consultar usuarios → 200 |
| Libros (3002) | `POST /libros` | Registrar libro `{ titulo, autor }` → 201 |
| | `GET /libros` · `GET /libros/disponibles` · `GET /libros/:id` | Consultar libros (todos, solo disponibles, uno) |
| | `PATCH /libros/:id/reservar` | Marca el libro como no disponible (UPDATE condicionado `disponible = true`) |
| | `PATCH /libros/:id/liberar` | Marca el libro como disponible |
| Préstamos (3003) | `POST /prestamos` | Registrar préstamo `{ usuario_id, libro_id }` → 201 |
| | `GET /prestamos` (`?usuario_id=`) | Historial de préstamos |
| | `POST /prestamos/:id/devolver` | Registrar la devolución → 200 |
| Todos | `GET /health` | Comprobar que el servicio está vivo |

**Tablas y columnas**

| Tabla | Columnas |
|-------|----------|
| `usuarios.usuarios` | `id`, `nombre`, `correo` (único), `creado_en` |
| `libros.libros` | `id`, `titulo`, `autor`, `disponible`, `creado_en` |
| `prestamos.prestamos` | `id`, `usuario_id`, `libro_id`, `usuario_nombre`, `libro_titulo`, `estado` (`activo` o `devuelto`), `fecha_prestamo`, `fecha_devolucion` |

**Errores:** siempre JSON con la forma `{ "error": "mensaje" }`. Códigos: `400` datos inválidos, `404` no existe, `409` conflicto (correo repetido, libro no disponible, préstamo ya devuelto), `500` error interno y `502` cuando otro servicio no responde.

**Lógica de un préstamo** (`POST /prestamos`):

1. Validar el usuario con `GET /usuarios/:id` (404 si no existe).
2. Validar el libro con `GET /libros/:id` (404 si no existe, 409 si no está disponible).
3. Reservar el libro con `PATCH /libros/:id/reservar` (atómico: si dos personas piden el mismo libro a la vez, solo una lo logra).
4. Guardar el préstamo. Si el guardado falla, **liberar el libro** (acción compensatoria).
5. Si un servicio no responde, devolver 502.

## 5. Estructura de carpetas

```
actividad_6_microservicios/
├── README.md                 esta guía
├── docker-compose.yml        entorno local (PostgreSQL 5433, servicios 3001-3003, frontend 8080)
├── render.yaml               blueprint de Render (opcional)
├── .env.example              variables de producción (solo ejemplos, sin valores reales)
├── usuarios-service/         NestJS: módulo, controlador, servicio, entidad, DTO, db/init.sql, Dockerfile
├── libros-service/           NestJS (misma estructura)
├── prestamos-service/        NestJS (misma estructura) + prestamos.service.spec.ts
├── frontend/                 Angular: src/app, public/config.js, netlify.toml, Dockerfile
├── pruebas/                  pruebas-api.mjs y resultados
└── docs/                     informe de la actividad
```

## 6. Qué hace cada integrante

Reparto según la **Tabla 8: Aportes por integrante** del informe. Cada uno trabaja y sube **solo su carpeta** y comenta su código en español: cada ruta, validación y función debe explicar qué hace.

### Andrés Gonzalo Constante Murillo — Arquitectura general, repositorio y despliegue
**Archivos:** `docker-compose.yml`, `render.yaml`, `netlify.toml`, `README.md`

- [x] Preparar la **base del repositorio** (primer commit, antes de que suban los demás): estructura de carpetas, este README, el `.gitignore` (excluye `.env`, `node_modules/` y `dist/`), `.env.example`, `docker-compose.yml`, `render.yaml` y `frontend/netlify.toml`.
- [x] Dejar listo el **Docker local**: `docker-compose.yml` define PostgreSQL (5433), los 3 servicios (3001, 3002 y 3003) y el frontend (8080), sin tocar los contenedores `daw-dev` y `daw-db` de la materia. Cada servicio trae su propio `Dockerfile` dentro de su carpeta, así que el compose solo arranca completo cuando ya están subidas todas las carpetas.
- [ ] Una vez subidas todas las partes, hacer `git pull` y comprobar en su computador que los 3 servicios y el frontend arrancan juntos (sección 8).
- [ ] Crear el proyecto en Supabase y publicar los 3 servicios en Render y el frontend en Netlify.
- [ ] Verificar la aplicación publicada de punta a punta y entregar las 4 URLs al grupo.

### Jessenia Belén Cruz Rojas — Microservicio de Usuarios
**Archivos:** `usuarios-service/`

- [ ] Registrar y consultar usuarios (`POST /usuarios`, `GET /usuarios`, `GET /usuarios/:id`) y `GET /health`.
- [ ] Entidad TypeORM con el esquema `usuarios`, DTO validado con `class-validator` y `db/init.sql`.
- [ ] Respuestas 400 (datos inválidos), 404 (no existe) y 409 (correo repetido) con el formato `{ "error": "..." }`.
- [ ] Puerto 3001 y variables `DATABASE_URL`, `DB_SSL` y `PORT`.

### Solange Dayanara Iñiguez Párraga — Microservicio de Libros
**Archivos:** `libros-service/`

- [ ] Registrar libros, consultar todos o solo los disponibles y consultar uno por id (`POST /libros`, `GET /libros`, `GET /libros/disponibles`, `GET /libros/:id`).
- [ ] `PATCH /libros/:id/reservar` con UPDATE condicionado (`disponible = true`) que verifique las filas afectadas (404 si no existe, 409 si ya está prestado) y `PATCH /libros/:id/liberar`.
- [ ] Entidad TypeORM con el esquema `libros`, DTO validado y `db/init.sql`.
- [ ] Puerto 3002.

### Francisco Xavier Reyes Muñoz — Microservicio de Préstamos
**Archivos:** `prestamos-service/`

- [ ] Registrar préstamos validando contra Usuarios y Libros con `HttpService`, con manejo explícito de 404, 409 y 502.
- [ ] Reservar el libro y, si falla el guardado, liberarlo (acción compensatoria).
- [ ] Historial (`GET /prestamos`, con `?usuario_id=`) y devolución (`POST /prestamos/:id/devolver`, responde 200).
- [ ] Entidad TypeORM con el esquema `prestamos` (incluye `usuario_nombre` y `libro_titulo`), DTO validado y `db/init.sql`.
- [ ] Puerto 3003 y variables `USUARIOS_URL` y `LIBROS_URL`.

### Alba Alexandra Silva Pila — Frontend Angular
**Archivos:** `frontend/src/`, `frontend/public/config.js`

- [ ] Una página con tres pestañas (Usuarios, Libros y Préstamos), componentes standalone y un servicio por API con `HttpClient`.
- [ ] Formularios reactivos con validación y mensajes de éxito o de error devueltos por los servicios.
- [ ] Operaciones: registrar y consultar usuarios; registrar libros y filtrar disponibles; registrar préstamos eligiendo usuario y libro desde listas; ver el historial y devolver.
- [ ] Diseño responsive. Las URLs de las APIs se leen de `config.js` en tiempo de ejecución, **no** se escriben fijas en el código.

### Ronnie Guillermo Tirira Morales — Pruebas, documentación e informe
**Archivos:** `pruebas/`, `docs/`, `README.md`, `prestamos.service.spec.ts`

- [ ] Prueba de aceptación de la API: `pruebas/pruebas-api.mjs` (19 verificaciones, incluida la de 3 peticiones simultáneas del mismo libro). Se ejecuta primero en local y, **cuando todo esté publicado, contra las URLs de Render** (las pruebas finales del despliegue le tocan a esta parte).
- [ ] Pruebas unitarias con Jest de `PrestamosService` con `HttpService` simulado (7 pruebas, incluido el caso "el usuario no existe").
- [ ] Documentación de cómo ejecutar y probar el proyecto.
- [ ] Guardar los resultados de las pruebas y las capturas de pantalla, y reunir el informe en `docs/`.

## 7. Cómo subir cada parte (todos en `master`)

Cada integrante hace esto desde su computador con su cuenta de GitHub:

```bash
git clone git@github.com:andres-constante-utm/actividad_1_desarrollo_AW.git
cd actividad_1_desarrollo_AW
# o, si ya lo tienes clonado:  git pull
```

0. **Antes de subir:** trabaja tu parte (la de la sección 6): revísala, haz que funcione en tu computador y asegúrate de entender qué hace cada archivo. Agrega tus propios comentarios en español donde falten: tienes que poder explicar tu parte en el video y en la revisión.
1. Coloca **solo tu carpeta** (la de la sección 6) dentro de `actividad_6_microservicios/`. La estructura ya existe con un archivo `.gitkeep` en cada carpeta; si te pregunta por reemplazar, elige **combinar** y no borres lo de otros.
2. Revisa que no haya `node_modules/`, `dist/` ni archivos `.env`.
3. Sube tu parte:

```bash
git add actividad_6_microservicios/TU_CARPETA
git status
git commit -m "feat: agrega <tu parte> de la Actividad 6"
git pull
git push origin master
```

Reglas:

- Haz `git pull` **antes** de empezar y antes de cada `push`.
- Toca solo tu carpeta; si necesitas cambiar algo de otra persona, avísale.
- Mensajes de commit en español con formato `feat: ...` o `fix: ...`.
- **Nunca** subas contraseñas, la cadena de conexión de Supabase, llaves ni archivos `.env`.

## 8. Orden de trabajo sugerido

| Cuándo | Qué |
|--------|-----|
| 26 de diciembre | Andrés deja la base del repositorio. Los demás suben sus carpetas. |
| 27 de diciembre | Integración local con Docker Compose, pruebas y despliegue en Supabase, Render y Netlify. |
| 28 de diciembre | Verificación final, informe en PDF y entrega antes de las 23:59. |

### Probar todo en local (Docker)

Cuando estén subidas todas las carpetas, desde `actividad_6_microservicios/`:

```bash
git pull
docker compose up -d --build
```

- Frontend: <http://localhost:8080>
- APIs: <http://localhost:3001/usuarios>, <http://localhost:3002/libros> y <http://localhost:3003/prestamos>
- Para detener: `docker compose down` (con `-v` también borra los datos de prueba).

Orden de despliegue: **Supabase → Usuarios y Libros en Render → Préstamos en Render → frontend en Netlify**, porque cada paso necesita datos del anterior.

## 9. Despliegue (resumen)

**Supabase:** crear el proyecto y copiar la cadena del **Session pooler** (la conexión directa solo funciona por IPv6 y Render puede no alcanzarla). No hay que crear tablas.

**Render** (3 Web Services, plan Free), uno por servicio:

| Campo | Valor |
|-------|-------|
| Root Directory | `actividad_6_microservicios/usuarios-service` (o `libros-service`, `prestamos-service`) |
| Build Command | `npm install --include=dev && npm run build` |
| Start Command | `npm run start:prod` |
| Health Check Path | `/health` |
| Variables | `DATABASE_URL` y `DB_SSL=true` en los 3; `USUARIOS_URL` y `LIBROS_URL` solo en Préstamos |

**Netlify:**

| Campo | Valor |
|-------|-------|
| Base directory | `actividad_6_microservicios/frontend` |
| Publish directory | `dist/frontend/browser` |
| Variables | `USUARIOS_URL`, `LIBROS_URL` y `PRESTAMOS_URL` (URLs de Render, sin `/` al final) |

Los servicios gratuitos de Render se duermen tras unos 15 minutos sin uso; la primera petición puede tardar hasta 1 minuto.

## 10. Cuándo se considera terminada la actividad

- [ ] Los 3 microservicios y el frontend arrancan con `docker compose up -d --build`.
- [ ] `pruebas/pruebas-api.mjs` pasa las 19 verificaciones y Jest pasa las 7 pruebas.
- [ ] La aplicación publicada (Netlify + Render + Supabase) funciona de punta a punta.
- [ ] El código del frontend y del backend tiene comentarios en español.
- [ ] No hay secretos en el repositorio.
- [ ] La tabla de aportes del informe coincide con lo que cada uno realmente hizo.
- [ ] El informe está en PDF y subido al aula virtual antes del 28 de diciembre, 23:59.
