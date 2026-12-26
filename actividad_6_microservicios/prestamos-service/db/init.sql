-- Inicialización del microservicio de Préstamos (se ejecuta al arrancar; es idempotente).
-- No hay llaves foráneas hacia los esquemas usuarios y libros: cada servicio es dueño de sus datos.
-- También se puede pegar en el SQL Editor de Supabase.
CREATE SCHEMA IF NOT EXISTS prestamos;

CREATE TABLE IF NOT EXISTS prestamos.prestamos (
  id               SERIAL PRIMARY KEY,
  usuario_id       INTEGER      NOT NULL,
  libro_id         INTEGER      NOT NULL,
  usuario_nombre   VARCHAR(100) NOT NULL,
  libro_titulo     VARCHAR(200) NOT NULL,
  estado           VARCHAR(20)  NOT NULL DEFAULT 'activo',
  fecha_prestamo   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  fecha_devolucion TIMESTAMPTZ
);
