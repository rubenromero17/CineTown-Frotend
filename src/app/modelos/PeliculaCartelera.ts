import { PeliculaBase } from './PeliculaBase';

export class PeliculaCartelera extends PeliculaBase {
  constructor(datos: Partial<PeliculaCartelera> = {}) {
    super(datos);
  }

  override obtenerResumenFicha(): string {
    return `${this.duracion} min · ${this.formatearGeneros()}`;
  }
}
