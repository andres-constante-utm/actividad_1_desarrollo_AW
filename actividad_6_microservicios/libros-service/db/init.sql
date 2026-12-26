-- Inicialización del microservicio de Libros (se ejecuta al arrancar; es idempotente).
-- También se puede pegar en el SQL Editor de Supabase.
CREATE SCHEMA IF NOT EXISTS libros;

CREATE TABLE IF NOT EXISTS libros.libros (
  id         SERIAL PRIMARY KEY,
  titulo     VARCHAR(200) NOT NULL,
  autor      VARCHAR(150) NOT NULL,
  disponible BOOLEAN      NOT NULL DEFAULT TRUE,
  creado_en  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
