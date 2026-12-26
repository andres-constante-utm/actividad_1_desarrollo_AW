// Direcciones de las APIs. Vienen de window.CONFIG, que define el archivo config.js
// (se carga en index.html antes de Angular). Si no existiera, se usan las de localhost.
export interface ConfiguracionApi {
  USUARIOS_URL: string;
  LIBROS_URL: string;
  PRESTAMOS_URL: string;
}

const porDefecto: ConfiguracionApi = {
  USUARIOS_URL: 'http://localhost:3001',
  LIBROS_URL: 'http://localhost:3002',
  PRESTAMOS_URL: 'http://localhost:3003',
};

const definida = (window as unknown as { CONFIG?: Partial<ConfiguracionApi> }).CONFIG ?? {};

export const CONFIG: ConfiguracionApi = { ...porDefecto, ...definida };
