import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { CrearSesion, SesionPelicula } from '../modelos/SesionPelicula';
import { SesionCompra } from '../modelos/SesionCompra';
import { SalaSesion } from '../modelos/SalaSesion';

@Injectable({
  providedIn: 'root',
})
export class SesionService {
  private http = inject(HttpClient);
  private apiUrl = 'http://localhost:8083/api/v1/sesiones';
  private salasUrl = 'http://localhost:8083/api/v1/salas';

  obtenerSesionesPorPelicula(idPelicula: number): Observable<SesionPelicula[]> {
    const params = new HttpParams().set('peliculaId', idPelicula);
    return this.http.get<SesionPelicula[]>(this.apiUrl, { params });
  }

  obtenerSesionesPorFecha(fecha: string): Observable<SesionPelicula[]> {
    const params = new HttpParams().set('fecha', fecha);
    return this.http.get<SesionPelicula[]>(this.apiUrl, { params });
  }

  obtenerSesionPorId(idSesion: number): Observable<SesionCompra> {
    return this.http.get<SesionCompra>(`${this.apiUrl}/${idSesion}`);
  }

  programarSesion(datos: CrearSesion): Observable<SesionPelicula> {
    return this.http.post<SesionPelicula>(this.apiUrl, datos);
  }

  eliminarSesion(idSesion: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${idSesion}`);
  }

  listarSalas(): Observable<SalaSesion[]> {
    return this.http.get<SalaSesion[]>(this.salasUrl);
  }
}
