import { Genero } from './Generos';

export abstract class PeliculaBase {
  id: number;
  titulo: string;
  duracion: number;
  clasificacionEdad: string;
  publicada: boolean;
  portada: string;
  generos: Genero[];

  constructor(datos: Partial<PeliculaBase> = {}) {
    this.id = datos.id ?? 0;
    this.titulo = datos.titulo ?? '';
    this.duracion = datos.duracion ?? 0;
    this.clasificacionEdad = datos.clasificacionEdad ?? 'TP';
    this.publicada = datos.publicada ?? true;
    this.portada = datos.portada ?? '';
    this.generos = datos.generos ?? [];
  }

  formatearEdad(): string {
    return this.clasificacionEdad === 'TP' ? 'TP' : `+${this.clasificacionEdad}`;
  }

  formatearGeneros(): string {
    if (!this.generos || this.generos.length === 0) {
      return 'Sin género';
    }
    return this.generos.map((g) => g.nombre).join(', ');
  }

  abstract obtenerResumenFicha(): string;
}
