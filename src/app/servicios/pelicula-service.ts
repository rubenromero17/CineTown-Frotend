import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { PeliculaCartelera } from '../modelos/PeliculaCartelera';
import { CrearPelicula, DetallePelicula } from '../modelos/DetallePelicula';
import { Genero } from '../modelos/Generos';

@Injectable({
  providedIn: 'root',
})
export class PeliculaService {
  private http = inject(HttpClient);
  private apiUrl = 'http://localhost:8083/api/v1/peliculas';
  private generosUrl = 'http://localhost:8083/api/v1/generos';

  obtenerCartelera(): Observable<PeliculaCartelera[]> {
    return this.http.get<PeliculaCartelera[]>(`${this.apiUrl}/cartelera`);
  }

  detallePelicula(id: number): Observable<DetallePelicula> {
    return this.http.get<DetallePelicula>(`${this.apiUrl}/${id}`);
  }

  crearPelicula(datos: CrearPelicula): Observable<DetallePelicula> {
    return this.http.post<DetallePelicula>(this.apiUrl, datos);
  }

  modificarPelicula(id: number, datos: CrearPelicula): Observable<DetallePelicula> {
    return this.http.put<DetallePelicula>(`${this.apiUrl}/${id}`, datos);
  }

  cambiarEstadoCartelera(id: number, publicada: boolean): Observable<DetallePelicula> {
    const params = new HttpParams().set('publicada', String(publicada));
    return this.http.patch<DetallePelicula>(`${this.apiUrl}/${id}/publicar`, null, { params });
  }

  eliminarPelicula(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  listarGeneros(): Observable<Genero[]> {
    return this.http.get<Genero[]>(this.generosUrl);
  }
}
