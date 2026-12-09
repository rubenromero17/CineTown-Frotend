export type RolUsuario = 'ADMIN' | 'TAQUILLA' | 'CLIENTE';

export interface LoginRequest {
  email: string;
  contrasenia: string;
}

export interface RegistroRequest {
  nombre: string;
  email: string;
  contrasenia: string;
}

export interface CrearUsuarioAdminRequest {
  nombre: string;
  email: string;
  contrasenia: string;
  rol: RolUsuario;
  activo: boolean;
}

export interface TokenResponse {
  token: string;
  tipo: string;
  expiraEnSegundos: number;
  idUsuario: number;
  nombre: string;
  email: string;
  rol: RolUsuario;
}

export interface UsuarioResponse {
  id: number;
  nombre: string;
  email: string;
  rol: RolUsuario;
  activo: boolean;
  comprasCliente: number;
  entradasCliente: number;
}

export interface SesionUsuario {
  token: string;
  idUsuario: number;
  nombre: string;
  email: string;
  rol: RolUsuario;
}
