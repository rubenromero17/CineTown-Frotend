export interface SesionCompra {
  idSesion: number;
  precioBase: number;
  precioAplicado?: number;
  tarifaAplicada?: string;
  dia: string;
  horaSesion: string;
  finSesion?: string;
  capacidadSala?: number;
  asientosLibres?: number;
  asientosDisponibles?: number;
  asientosDisponible?: number;
  pelicula?: {
    id: number;
    titulo: string;
    portada: string;
  };
  sala?: {
    id?: number;
    numeroSala: number;
    capacidad: number;
  };
}
