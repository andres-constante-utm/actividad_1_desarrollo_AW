// Script que ejecuta Netlify ANTES de compilar Angular (ver netlify.toml).
// Lee las URLs de los microservicios desde variables de entorno y escribe public/config.js,
// que Angular copia tal cual al resultado final. Si las variables no existen (por ejemplo en
// tu computador) deja config.js como está.

import { writeFileSync } from "node:fs";

const usuarios = process.env.USUARIOS_URL;
const libros = process.env.LIBROS_URL;
const prestamos = process.env.PRESTAMOS_URL;

if (!usuarios || !libros || !prestamos) {
  console.log("Faltan variables de entorno: se deja public/config.js sin cambios.");
  process.exit(0);
}

// Quitamos la "/" final por si la pusieron al copiar la URL
const limpiar = (url) => url.replace(/\/$/, "");

const contenido =
  "// Archivo generado por build-config.js (no editar a mano en Netlify)\n" +
  "window.CONFIG = " +
  JSON.stringify(
    {
      USUARIOS_URL: limpiar(usuarios),
      LIBROS_URL: limpiar(libros),
      PRESTAMOS_URL: limpiar(prestamos),
    },
    null,
    2
  ) +
  ";\n";

writeFileSync("public/config.js", contenido);
console.log("public/config.js generado con las URLs de producción.");
