// Pruebas de punta a punta de los 3 microservicios (sin librerías, solo fetch de Node).
// Uso con Docker (desde la carpeta actividad_6_microservicios):
//   docker run --rm --network biblioteca_default -v "$PWD/pruebas:/pruebas" \
//     -e USUARIOS_URL=http://usuarios:3001 -e LIBROS_URL=http://libros:3002 -e PRESTAMOS_URL=http://prestamos:3003 \
//     node:24-alpine node /pruebas/pruebas-api.mjs
// También sirve contra los servicios publicados en Render cambiando las 3 URLs.

const USUARIOS = process.env.USUARIOS_URL || "http://localhost:3001";
const LIBROS = process.env.LIBROS_URL || "http://localhost:3002";
const PRESTAMOS = process.env.PRESTAMOS_URL || "http://localhost:3003";

let fallos = 0;

async function llamar(url, metodo, cuerpo) {
  const opciones = { method: metodo, headers: { "Content-Type": "application/json" } };
  if (cuerpo) opciones.body = JSON.stringify(cuerpo);
  const respuesta = await fetch(url, opciones);
  return { estado: respuesta.status, datos: await respuesta.json().catch(() => ({})) };
}

function comprobar(nombre, condicion, detalle) {
  if (condicion) {
    console.log("OK    " + nombre);
  } else {
    fallos++;
    console.log("FALLO " + nombre + " -> " + JSON.stringify(detalle));
  }
}

// Correo único en cada ejecución para poder repetir las pruebas.
const marca = Date.now();

// ---------- Datos tomados de las pruebas manuales del grupo ----------
// Los correos son de ejemplo (no los reales) porque este repositorio es público.
const INTEGRANTES = [
  "Jessenia Cruz",
  "Francisco Reyes",
  "Solange Iñiguez",
  "Ronnie Tirira",
  "Alexandra Silva Pila",
  "Andrés Constante",
];
const LIBROS_PRUEBA = [
  { titulo: "Juventud en Éxtasis", autor: "Carlos Cuauhtémoc Sánchez" },
  { titulo: "La odisea", autor: "Homero" },
  { titulo: "Libro de prueba", autor: "Autor" },
];
const correoDe = (nombre) =>
  nombre.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/ /g, ".") + `.${marca}@example.com`;

// --- Usuarios ---
const usuarios = [];
for (const nombre of INTEGRANTES) {
  usuarios.push(await llamar(USUARIOS + "/usuarios", "POST", { nombre, correo: correoDe(nombre) }));
}
comprobar("Usuarios: registrar usuario (201)", usuarios.every((x) => x.estado === 201 && x.datos.id), usuarios);
const [jessenia, francisco, solange, ronnie] = usuarios.map((x) => x.datos.id);
const usuarioId = jessenia;

let r = await llamar(USUARIOS + "/usuarios", "POST", { nombre: INTEGRANTES[0], correo: correoDe(INTEGRANTES[0]) });
comprobar("Usuarios: correo repetido (409)", r.estado === 409, r);

r = await llamar(USUARIOS + "/usuarios", "POST", { nombre: "", correo: "x" });
comprobar("Usuarios: datos vacíos (400)", r.estado === 400, r);

r = await llamar(USUARIOS + "/usuarios", "GET");
comprobar("Usuarios: consultar lista", r.estado === 200 && r.datos.some((u) => u.id === usuarioId), r);

// --- Libros ---
const libros = [];
for (const libro of LIBROS_PRUEBA) {
  libros.push(await llamar(LIBROS + "/libros", "POST", libro));
}
comprobar("Libros: registrar libro (201, disponible)", libros.every((x) => x.estado === 201 && x.datos.disponible === true), libros);
const [libroId, libroCarrera] = libros.map((x) => x.datos.id); // Juventud en Éxtasis y La odisea

r = await llamar(LIBROS + "/libros", "POST", { titulo: "", autor: "" });
comprobar("Libros: datos vacíos (400)", r.estado === 400, r);

r = await llamar(LIBROS + "/libros/disponibles", "GET");
comprobar("Libros: aparece en disponibles", r.estado === 200 && r.datos.some((l) => l.id === libroId), r);

// --- Préstamos: validaciones contra los otros servicios ---
r = await llamar(PRESTAMOS + "/prestamos", "POST", { usuario_id: 999999, libro_id: libroId });
comprobar("Préstamos: usuario inexistente (404)", r.estado === 404, r);

r = await llamar(PRESTAMOS + "/prestamos", "POST", { usuario_id: usuarioId, libro_id: 999999 });
comprobar("Préstamos: libro inexistente (404)", r.estado === 404, r);

r = await llamar(PRESTAMOS + "/prestamos", "POST", { usuario_id: "abc" });
comprobar("Préstamos: datos inválidos (400)", r.estado === 400, r);

// --- Préstamo correcto ---
r = await llamar(PRESTAMOS + "/prestamos", "POST", { usuario_id: usuarioId, libro_id: libroId });
comprobar("Préstamos: registrar préstamo (201, activo)", r.estado === 201 && r.datos.estado === "activo", r);
const prestamoId = r.datos.id;

r = await llamar(LIBROS + "/libros/" + libroId, "GET");
comprobar("Libros: el libro quedó NO disponible", r.estado === 200 && r.datos.disponible === false, r);

r = await llamar(LIBROS + "/libros/disponibles", "GET");
comprobar("Libros: ya no aparece en disponibles", r.estado === 200 && !r.datos.some((l) => l.id === libroId), r);

r = await llamar(PRESTAMOS + "/prestamos", "POST", { usuario_id: usuarioId, libro_id: libroId });
comprobar("Préstamos: libro ya prestado (409)", r.estado === 409, r);

r = await llamar(PRESTAMOS + "/prestamos", "GET");
comprobar("Préstamos: aparece en el historial", r.estado === 200 && r.datos.some((p) => p.id === prestamoId), r);

// --- Prestar el mismo libro a la vez (solo uno debe ganar) ---
// Francisco, Solange y Ronnie piden "La odisea" al mismo tiempo
const resultados = await Promise.all(
  [francisco, solange, ronnie].map((id) =>
    llamar(PRESTAMOS + "/prestamos", "POST", { usuario_id: id, libro_id: libroCarrera })
  )
);
const exitosos = resultados.filter((x) => x.estado === 201).length;
comprobar("Préstamos: 3 peticiones simultáneas, solo 1 tiene éxito", exitosos === 1, resultados.map((x) => x.estado));

// --- Devolución ---
r = await llamar(PRESTAMOS + "/prestamos/" + prestamoId + "/devolver", "POST");
comprobar("Préstamos: devolver (estado devuelto)", r.estado === 200 && r.datos.estado === "devuelto", r);

r = await llamar(PRESTAMOS + "/prestamos/" + prestamoId + "/devolver", "POST");
comprobar("Préstamos: devolver dos veces (409)", r.estado === 409, r);

r = await llamar(LIBROS + "/libros/" + libroId, "GET");
comprobar("Libros: el libro volvió a estar disponible", r.estado === 200 && r.datos.disponible === true, r);

console.log(fallos === 0 ? "\nTODAS LAS PRUEBAS OK" : "\n" + fallos + " PRUEBAS FALLARON");
process.exit(fallos === 0 ? 0 : 1);
