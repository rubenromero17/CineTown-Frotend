import { SalaSesion } from './SalaSesion';
import { SesionBase } from './SesionBase';

export class SesionPelicula extends SesionBase {
  override precioAplicado: number;
  override finSesion: string;
  asientosDisponible: number;

  constructor(datos: Partial<SesionPelicula> = {}) {
    super(datos);
    this.precioAplicado = datos.precioAplicado ?? datos.precioBase ?? 0;
    this.finSesion = datos.finSesion ?? '';
    this.asientosDisponible = datos.asientosDisponible ?? 0;
  }

  override obtenerDescripcionTarifa(): string {
    return this.tieneDescuento()
      ? `Tarifa reducida (${this.precioAplicado.toFixed(2)} €)`
      : `Tarifa general (${this.precioBase.toFixed(2)} €)`;
  }
}

export interface CrearSesion {
  idPelicula: number;
  idSala: number;
  dia: string;
  horaSesion: string;
  precioBase: number;
}
