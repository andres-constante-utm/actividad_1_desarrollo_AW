-- Inicialización del microservicio de Usuarios (se ejecuta al arrancar; es idempotente).
-- También se puede pegar en el SQL Editor de Supabase.
CREATE SCHEMA IF NOT EXISTS usuarios;

CREATE TABLE IF NOT EXISTS usuarios.usuarios (
  id        SERIAL PRIMARY KEY,
  nombre    VARCHAR(100) NOT NULL,
  correo    VARCHAR(150) NOT NULL UNIQUE,
  creado_en TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
