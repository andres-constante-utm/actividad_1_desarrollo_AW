import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Usuario } from '../modelos';
import { MensajesService } from '../servicios/mensajes.service';
import { UsuariosService } from '../servicios/usuarios.service';

// Pestaña de Usuarios: formulario para registrar y tabla con los usuarios registrados
@Component({
  selector: 'app-usuarios',
  imports: [ReactiveFormsModule],
  templateUrl: './usuarios.component.html',
})
export class UsuariosComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly usuariosService = inject(UsuariosService);
  private readonly mensajes = inject(MensajesService);

  protected readonly usuarios = signal<Usuario[]>([]);
  protected readonly cargando = signal(true);

  // Formulario reactivo con sus validaciones
  protected readonly formulario = this.fb.nonNullable.group({
    nombre: ['', [Validators.required, Validators.maxLength(100)]],
    correo: ['', [Validators.required, Validators.email]],
  });

  ngOnInit() {
    this.cargar();
  }

  // Pide la lista de usuarios al microservicio
  protected cargar() {
    this.cargando.set(true);
    this.usuariosService.listar().subscribe({
      next: (lista) => {
        this.usuarios.set(lista);
        this.cargando.set(false);
      },
      error: (error) => {
        this.cargando.set(false);
        this.mensajes.mostrarError(error);
      },
    });
  }

  // Envía el formulario: registra el usuario y recarga la tabla
  protected registrar() {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched(); // muestra los errores de los campos
      return;
    }
    this.usuariosService.crear(this.formulario.getRawValue()).subscribe({
      next: () => {
        this.mensajes.mostrar('Usuario registrado correctamente', 'exito');
        this.formulario.reset();
        this.cargar();
      },
      error: (error) => this.mensajes.mostrarError(error),
    });
  }
}
