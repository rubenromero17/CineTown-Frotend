import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { SesionPelicula } from '../modelos/SesionPelicula';

@Injectable({
  providedIn: 'root',
})
export class SesionService {
  private http = inject(HttpClient);
  private apiUrl = 'http://localhost:8083/api/v1/sesiones';

  obtenerSesionesPorPelicula(idPelicula: number): Observable<SesionPelicula[]> {
    return this.http.get<SesionPelicula[]>(`${this.apiUrl}/pelicula/${idPelicula}`);
  }
}
