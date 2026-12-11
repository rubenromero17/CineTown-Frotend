import { SalaSesion } from './SalaSesion';

export abstract class SesionBase {
  idSesion: number;
  precioBase: number;
  precioAplicado: number;
  dia: string;
  horaSesion: string;
  finSesion: string;
  pelicula?: {
    id: number;
    titulo: string;
    portada?: string;
  };
  sala?: SalaSesion;

  constructor(datos: Partial<SesionBase> = {}) {
    this.idSesion = datos.idSesion ?? 0;
    this.precioBase = datos.precioBase ?? 0;
    this.precioAplicado = datos.precioAplicado ?? datos.precioBase ?? 0;
    this.dia = datos.dia ?? '';
    this.horaSesion = datos.horaSesion ?? '';
    this.finSesion = datos.finSesion ?? '';
    this.pelicula = datos.pelicula;
    this.sala = datos.sala;
  }

  tieneDescuento(): boolean {
    return this.precioAplicado > 0 && this.precioAplicado < this.precioBase;
  }

  abstract obtenerDescripcionTarifa(): string;
}
