import { Component, inject, signal } from '@angular/core';
import { LibrosComponent } from './libros/libros.component';
import { PrestamosComponent } from './prestamos/prestamos.component';
import { MensajesService } from './servicios/mensajes.service';
import { UsuariosComponent } from './usuarios/usuarios.component';

type Pestana = 'usuarios' | 'libros' | 'prestamos';

// Componente raíz: muestra el encabezado, el mensaje compartido y las 3 pestañas
@Component({
  selector: 'app-root',
  imports: [UsuariosComponent, LibrosComponent, PrestamosComponent],
  templateUrl: './app.html',
})
export class App {
  protected readonly mensajes = inject(MensajesService);

  // Pestaña que se está mostrando
  protected readonly pestana = signal<Pestana>('usuarios');

  // Cambia de pestaña. Cada componente recarga sus datos al aparecer.
  protected cambiarPestana(nueva: Pestana) {
    this.mensajes.ocultar();
    this.pestana.set(nueva);
  }
}
