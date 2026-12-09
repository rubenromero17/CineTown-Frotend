import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map, throwError } from 'rxjs';

export interface VentaRegistroInforme {
  idCompra: number;
  fecha: string;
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
  private readonly baseUrl = 'http://localhost:8083/api/v1';

  obtenerVentasParaInforme(): Observable<VentaRegistroInforme[]> {
    const endpointsCandidatos = [
      `${this.baseUrl}/informes/ventas`,
      `${this.baseUrl}/compras`,
    ];

    return this.probarEndpoints(endpointsCandidatos).pipe(
      map((respuesta: any) => {
        const lista = Array.isArray(respuesta)
          ? respuesta
          : Array.isArray(respuesta?.content)
            ? respuesta.content
            : Array.isArray(respuesta?.ventas)
              ? respuesta.ventas
              : Array.isArray(respuesta?.compras)
                ? respuesta.compras
                : [];

        return lista
          .filter((item: any) => String(item?.estado ?? 'COMPLETADA').toUpperCase() !== 'CANCELADA')
          .map((item: any) => this.normalizarVenta(item));
      }),
    );
  }

  private probarEndpoints(urls: string[], indice = 0): Observable<any> {
    return this.http.get<any>(urls[indice]).pipe(
      catchError((err: any) => {
        if (indice + 1 < urls.length) {
          return this.probarEndpoints(urls, indice + 1);
        }
        return throwError(() => err);
      }),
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
      Number(
        item.cantidadEntradas ??
        item.numeroEntradas ??
        item.numEntradas ??
        entradasArray.length,
      ) || 1;

    const total = Number(
      item.total ?? item.importeTotal ?? item.precioTotal ?? item.precio ?? 0,
    );

    return {
      idCompra: Number(item.idCompra ?? item.id ?? 0),
      fecha: fechaSoloDia,
      horaCompra,
      clienteEmail:
        item.emailCliente ??
        item.clienteEmail ??
        item.emailUsuario ??
        usuario.email ??
        'Venta en taquilla',
      clienteNombre:
        item.clienteNombre ??
        item.nombreCliente ??
        item.nombreUsuario ??
        usuario.nombre ??
        'Cliente',
      peliculaTitulo:
        item.peliculaTitulo ??
        item.tituloPelicula ??
        pelicula.titulo ??
        'Película sin especificar',
      salaNumero:
        item.salaNumero ?? item.numeroSala ?? sala.numeroSala ?? '-',
      sesionFecha:
        item.sesionFecha ?? item.diaSesion ?? sesion.dia ?? fechaSoloDia,
      sesionHora: String(
        item.sesionHora ?? item.horaSesion ?? sesion.horaSesion ?? '',
      ).slice(0, 5),
      cantidadEntradas: cantidad,
      total,
    };
  }
}
