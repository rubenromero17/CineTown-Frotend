import { SalaSesion } from './SalaSesion';

export interface SesionPelicula {
  idSesion: number;
  precioBase: number;
  precioAplicado: number;
  dia: string;
  horaSesion: string;
  finSesion: string;
  asientosDisponible: number;
  pelicula?: {
    id: number;
    titulo: string;
    portada?: string;
  };
  sala?: SalaSesion;
}

export interface CrearSesion {
  idPelicula: number;
  idSala: number;
  dia: string;
  horaSesion: string;
  precioBase: number;
}
