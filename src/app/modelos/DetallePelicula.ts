import { PeliculaBase } from './PeliculaBase';

export class DetallePelicula extends PeliculaBase {
  sinopsis: string;
  anio: number;
  trailer: string;

  constructor(datos: Partial<DetallePelicula> = {}) {
    super(datos);
    this.sinopsis = datos.sinopsis ?? '';
    this.anio = datos.anio ?? new Date().getFullYear();
    this.trailer = datos.trailer ?? '';
  }

  override obtenerResumenFicha(): string {
    const estado = this.publicada ? 'En cartelera' : 'Próximamente';
    return `${this.anio} · ${this.duracion} min · ${this.formatearGeneros()} · ${estado}`;
  }
}

export type CrearPelicula = Pick<
  DetallePelicula,
  | 'titulo'
  | 'sinopsis'
  | 'duracion'
  | 'anio'
  | 'clasificacionEdad'
  | 'publicada'
  | 'portada'
  | 'trailer'
  | 'generos'
>;
