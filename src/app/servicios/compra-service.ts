import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Compra } from '../modelos/Compra';
import { CrearCompra } from '../modelos/CrearCompra';

@Injectable({
  providedIn: 'root',
})
export class CompraService {
  private http = inject(HttpClient);
  private apiUrl = 'http://localhost:8083/api/v1/compras';

  crearCompra(datos: CrearCompra): Observable<Compra> {
    return this.http.post<Compra>(this.apiUrl, datos);
  }

  obtenerPorCodigo(codigo: string): Observable<Compra> {
    return this.http.get<Compra>(`${this.apiUrl}/${codigo}`);
  }
}
