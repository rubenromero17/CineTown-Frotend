export interface ResumenInforme {
  totalEntradasVendidas: number;
  recaudacionTotal: number;
  totalComprasActivas: number;
  totalComprasCanceladas: number;
  ocupacionMediaGlobal: number;
}

export interface OcupacionSesion {
  idSesion: number;
  tituloPelicula: string;
  numeroSala: number;
  dia: string;
  horaSesion: string;
  capacidad: number;
  asientosDisponibles: number;
  entradasVendidas: number;
  recaudacionSesion: number;
  porcentajeOcupacion: number;
}

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
  first: boolean;
  last: boolean;
}
