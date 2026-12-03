export interface SesionPelicula {
  id?: number;
  idSesion?: number;
  dia: string;
  horaSesion: string;
  finSesion?: string;
  precioBase: number;
  precioAplicado?: number;
  asientosDisponibles: number;
  capacidadSala?: number;
  numeroSala?: number;
}
