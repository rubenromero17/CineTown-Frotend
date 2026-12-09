export interface CrearCompra {
  idSesion: number;
  idUsuario?: number | null;
  email: string;
  cantidad: number;
}
