export interface Compra {
  idCompra: number;
  codigo: string;
  idSesion: number;
  tituloPelicula: string;
  numeroSala: number;
  dia: string;
  horaSesion: string;
  idUsuario?: number | null;
  email: string;
  cantidad: number;
  precioUnitario: number;
  total: number;
  estado: string;
  fechaCompra: string;
}
