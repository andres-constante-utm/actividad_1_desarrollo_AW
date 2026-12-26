// Direcciones de los tres microservicios (valores para correr en el computador).
// Es configuración EN TIEMPO DE EJECUCIÓN: el navegador la lee al abrir la página, así que se puede
// cambiar sin recompilar Angular. En Netlify este archivo se genera con build-config.js
// usando las variables de entorno USUARIOS_URL, LIBROS_URL y PRESTAMOS_URL.
window.CONFIG = {
  USUARIOS_URL: "http://localhost:3001",
  LIBROS_URL: "http://localhost:3002",
  PRESTAMOS_URL: "http://localhost:3003"
};
