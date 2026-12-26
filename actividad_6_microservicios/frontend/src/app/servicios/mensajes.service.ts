import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, signal } from '@angular/core';

export type TipoMensaje = 'exito' | 'error' | 'info';

// Servicio compartido que guarda el mensaje (de éxito o de error) que se muestra arriba de la página.
// Usa un "signal": cuando cambia, Angular actualiza la pantalla solo.
@Injectable({ providedIn: 'root' })
export class MensajesService {
  readonly actual = signal<{ texto: string; tipo: TipoMensaje } | null>(null);

  mostrar(texto: string, tipo: TipoMensaje) {
    this.actual.set({ texto, tipo });
  }

  ocultar() {
    this.actual.set(null);
  }

  // Muestra el error que devolvió la API ({ "error": "..." }) o uno genérico si no hubo respuesta
  mostrarError(error: unknown) {
    let texto = 'Ocurrió un error inesperado';
    if (error instanceof HttpErrorResponse) {
      if (error.status === 0) {
        // status 0 = el navegador no pudo conectarse al servicio
        texto = 'No se pudo conectar con el servicio. Si está en Render puede estar despertando, intenta de nuevo en unos segundos.';
      } else {
        texto = error.error?.error ?? `Error ${error.status}`;
      }
    }
    this.mostrar(texto, 'error');
  }
}
