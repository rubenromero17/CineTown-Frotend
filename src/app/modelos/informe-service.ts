import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map, throwError } from 'rxjs';

export interface VentaRegistroInforme {
  idCompra: number;
  fecha: string; // YYYY-MM-DD
  horaCompra: string;
  clienteEmail: string;
  clienteNombre: string;
  peliculaTitulo: string;
  salaNumero: number | string;
  sesionFecha: string;
  sesionHora: string;
  cantidadEntradas: number;
  total: number;
}

@Injectable({
  providedIn: 'root',
})
export class InformeService {
  private http = inject(HttpClient);
  private informesUrl = 'http://localhost:8083/api/v1/informes';
  private comprasUrl = 'http://localhost:8083/api/v1/compras';

  obtenerVentasParaInforme(): Observable<VentaRegistroInforme[]> {
    return this.http.get<any[]>(`${this.informesUrl}/ventas`).pipe(
      catchError(() => this.http.get<any[]>(this.comprasUrl)),
      catchError(() => this.http.get<any[]>(`${this.comprasUrl}/todas`)),
      map((lista) => (lista ?? []).map((item) => this.normalizarVenta(item))),
      catchError((err) => throwError(() => err)),
    );
  }

  private normalizarVenta(item: any): VentaRegistroInforme {
    const fechaBruta = String(
      item.fechaCompra ?? item.fecha ?? item.createdAt ?? new Date().toISOString(),
    );
    const fechaSoloDia = fechaBruta.includes('T')
      ? fechaBruta.split('T')[0]
      : fechaBruta.slice(0, 10);
    const horaCompra = fechaBruta.includes('T')
      ? fechaBruta.split('T')[1]?.slice(0, 5) ?? ''
      : '';

    const entradasArray = Array.isArray(item.entradas) ? item.entradas : [];
    const primeraEntrada = entradasArray[0] ?? {};
    const sesion = item.sesion ?? primeraEntrada.sesion ?? {};
    const pelicula = item.pelicula ?? sesion.pelicula ?? {};
    const sala = item.sala ?? sesion.sala ?? {};
    const usuario = item.usuario ?? {};

    const cantidad =
      Number(item.cantidadEntradas ?? item.numEntradas ?? entradasArray.length) || 1;
    const total = Number(
      item.total ?? item.importeTotal ?? item.precioTotal ?? item.precio ?? 0,
    );

    return {
      idCompra: Number(item.idCompra ?? item.id ?? 0),
      fecha: fechaSoloDia,
      horaCompra,
      clienteEmail:
        item.emailCliente ?? item.clienteEmail ?? usuario.email ?? 'Venta en taquilla',
      clienteNombre: item.clienteNombre ?? usuario.nombre ?? 'Cliente',
      peliculaTitulo:
        item.peliculaTitulo ?? pelicula.titulo ?? 'Película sin especificar',
      salaNumero: item.salaNumero ?? sala.numeroSala ?? '-',
      sesionFecha: item.sesionFecha ?? sesion.dia ?? fechaSoloDia,
      sesionHora: String(item.sesionHora ?? sesion.horaSesion ?? '').slice(0, 5),
      cantidadEntradas: cantidad,
      total,
    };
  }
}
