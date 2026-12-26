import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { CONFIG } from '../config';
import { Prestamo } from '../modelos';

// Servicio que habla con la API del microservicio de Préstamos
@Injectable({ providedIn: 'root' })
export class PrestamosService {
  private readonly http = inject(HttpClient);
  private readonly url = `${CONFIG.PRESTAMOS_URL}/prestamos`;

  // GET /prestamos -> historial
  listar(): Observable<Prestamo[]> {
    return this.http.get<Prestamo[]>(this.url);
  }

  // POST /prestamos
  crear(datos: { usuario_id: number; libro_id: number }): Observable<Prestamo> {
    return this.http.post<Prestamo>(this.url, datos);
  }

  // POST /prestamos/:id/devolver
  devolver(id: number): Observable<Prestamo> {
    return this.http.post<Prestamo>(`${this.url}/${id}/devolver`, {});
  }
}
