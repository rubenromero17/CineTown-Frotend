import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { PeliculaCartelera } from '../modelos/PeliculaCartelera';
import { DetallePelicula } from '../modelos/DetallePelicula';

@Injectable({
  providedIn: 'root',
})
export class PeliculaService {
  private http = inject(HttpClient);
  private apiUrl = 'http://localhost:8083/api/v1/peliculas';

  obtenerCartelera(): Observable<PeliculaCartelera[]> {
    return this.http.get<PeliculaCartelera[]>(`${this.apiUrl}/cartelera`);
  }
  detallePelicula(id: number): Observable<DetallePelicula> {
    return this.http.get<DetallePelicula>(`${this.apiUrl}/${id}`);
  }
}
