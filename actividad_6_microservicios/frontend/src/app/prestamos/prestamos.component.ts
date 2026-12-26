import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { Libro, Prestamo, Usuario } from '../modelos';
import { LibrosService } from '../servicios/libros.service';
import { MensajesService } from '../servicios/mensajes.service';
import { PrestamosService } from '../servicios/prestamos.service';
import { UsuariosService } from '../servicios/usuarios.service';

// Pestaña de Préstamos: formulario para prestar (con listas de usuarios y libros disponibles)
// e historial con botón para devolver
@Component({
  selector: 'app-prestamos',
  imports: [ReactiveFormsModule, DatePipe],
  templateUrl: './prestamos.component.html',
})
export class PrestamosComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly usuariosService = inject(UsuariosService);
  private readonly librosService = inject(LibrosService);
  private readonly prestamosService = inject(PrestamosService);
  private readonly mensajes = inject(MensajesService);

  protected readonly usuarios = signal<Usuario[]>([]);
  protected readonly librosDisponibles = signal<Libro[]>([]);
  protected readonly prestamos = signal<Prestamo[]>([]);
  protected readonly cargando = signal(true);

  // Los dos campos son listas desplegables: null significa "nada seleccionado"
  protected readonly formulario = this.fb.group({
    usuario_id: this.fb.control<number | null>(null, Validators.required),
    libro_id: this.fb.control<number | null>(null, Validators.required),
  });

  ngOnInit() {
    this.cargar();
  }

  // Carga a la vez los usuarios, los libros disponibles y el historial (forkJoin espera a las tres)
  protected cargar() {
    this.cargando.set(true);
    forkJoin({
      usuarios: this.usuariosService.listar(),
      libros: this.librosService.listar(true),
      prestamos: this.prestamosService.listar(),
    }).subscribe({
      next: (datos) => {
        this.usuarios.set(datos.usuarios);
        this.librosDisponibles.set(datos.libros);
        this.prestamos.set(datos.prestamos);
        this.cargando.set(false);
      },
      error: (error) => {
        this.cargando.set(false);
        this.mensajes.mostrarError(error);
      },
    });
  }

  // Registra el préstamo. El servicio de Préstamos valida que el usuario exista y el libro esté disponible.
  protected registrar() {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }
    const { usuario_id, libro_id } = this.formulario.getRawValue();
    this.mensajes.mostrar('Registrando préstamo...', 'info');
    this.prestamosService.crear({ usuario_id: usuario_id!, libro_id: libro_id! }).subscribe({
      next: () => {
        this.mensajes.mostrar('Préstamo registrado correctamente', 'exito');
        this.formulario.reset();
        this.cargar();
      },
      error: (error) => this.mensajes.mostrarError(error),
    });
  }

  // Registra la devolución de un préstamo activo
  protected devolver(id: number) {
    this.prestamosService.devolver(id).subscribe({
      next: () => {
        this.mensajes.mostrar('Libro devuelto correctamente', 'exito');
        this.cargar();
      },
      error: (error) => this.mensajes.mostrarError(error),
    });
  }
}
