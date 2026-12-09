import { Genero } from './Generos';

export interface DetallePelicula {
  id: number;
  titulo: string;
  sinopsis: string;
  duracion: number;
  anio: number;
  clasificacionEdad: string;
  publicada: boolean;
  portada: string;
  trailer: string;
  generos: Genero[];
}

export type CrearPelicula = Omit<DetallePelicula, 'id'>;
