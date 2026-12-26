import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Libro } from '../modelos';
import { LibrosService } from '../servicios/libros.service';
import { MensajesService } from '../servicios/mensajes.service';

// Pestaña de Libros: formulario para registrar y tabla con filtro de disponibles
@Component({
  selector: 'app-libros',
  imports: [ReactiveFormsModule],
  templateUrl: './libros.component.html',
})
export class LibrosComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly librosService = inject(LibrosService);
  private readonly mensajes = inject(MensajesService);

  protected readonly libros = signal<Libro[]>([]);
  protected readonly cargando = signal(true);

  // Casilla "Mostrar solo los disponibles"
  protected readonly soloDisponibles = this.fb.nonNullable.control(false);

  protected readonly formulario = this.fb.nonNullable.group({
    titulo: ['', [Validators.required, Validators.maxLength(200)]],
    autor: ['', [Validators.required, Validators.maxLength(150)]],
  });

  ngOnInit() {
    this.cargar();
  }

  // Pide los libros al microservicio (todos o solo los disponibles según la casilla)
  protected cargar() {
    this.cargando.set(true);
    this.librosService.listar(this.soloDisponibles.value).subscribe({
      next: (lista) => {
        this.libros.set(lista);
        this.cargando.set(false);
      },
      error: (error) => {
        this.cargando.set(false);
        this.mensajes.mostrarError(error);
      },
    });
  }

  // Envía el formulario: registra el libro y recarga la tabla
  protected registrar() {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }
    this.librosService.crear(this.formulario.getRawValue()).subscribe({
      next: () => {
        this.mensajes.mostrar('Libro registrado correctamente', 'exito');
        this.formulario.reset();
        this.cargar();
      },
      error: (error) => this.mensajes.mostrarError(error),
    });
  }
}
