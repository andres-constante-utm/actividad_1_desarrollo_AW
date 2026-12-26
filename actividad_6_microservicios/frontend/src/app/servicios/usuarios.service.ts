import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { CONFIG } from '../config';
import { Usuario } from '../modelos';

// Servicio que habla con la API del microservicio de Usuarios
@Injectable({ providedIn: 'root' })
export class UsuariosService {
  private readonly http = inject(HttpClient);
  private readonly url = `${CONFIG.USUARIOS_URL}/usuarios`;

  // GET /usuarios
  listar(): Observable<Usuario[]> {
    return this.http.get<Usuario[]>(this.url);
  }

  // POST /usuarios
  crear(datos: { nombre: string; correo: string }): Observable<Usuario> {
    return this.http.post<Usuario>(this.url, datos);
  }
}
