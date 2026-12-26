import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { CONFIG } from '../config';
import { Libro } from '../modelos';

// Servicio que habla con la API del microservicio de Libros
@Injectable({ providedIn: 'root' })
export class LibrosService {
  private readonly http = inject(HttpClient);
  private readonly url = `${CONFIG.LIBROS_URL}/libros`;

  // GET /libros (todos) o GET /libros/disponibles (solo los que se pueden prestar)
  listar(soloDisponibles: boolean): Observable<Libro[]> {
    return this.http.get<Libro[]>(soloDisponibles ? `${this.url}/disponibles` : this.url);
  }

  // POST /libros
  crear(datos: { titulo: string; autor: string }): Observable<Libro> {
    return this.http.post<Libro>(this.url, datos);
  }
}
