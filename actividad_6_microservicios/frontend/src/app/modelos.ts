// Formas (interfaces) de los datos que devuelven las APIs. Los nombres coinciden con las columnas.
export interface Usuario {
  id: number;
  nombre: string;
  correo: string;
  creado_en: string;
}

export interface Libro {
  id: number;
  titulo: string;
  autor: string;
  disponible: boolean;
  creado_en: string;
}

export interface Prestamo {
  id: number;
  usuario_id: number;
  libro_id: number;
  usuario_nombre: string;
  libro_titulo: string;
  estado: string; // 'activo' o 'devuelto'
  fecha_prestamo: string;
  fecha_devolucion: string | null;
}
