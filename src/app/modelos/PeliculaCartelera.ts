import {Genero} from "./Generos";

export interface PeliculaCartelera {
  id: number;
  titulo: string;
  duracion: number;
  clasificacionEdad: string;
  publicada: boolean;
  portada: string;
  generos: Genero[];
}

