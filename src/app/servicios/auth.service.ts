import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import {
  CrearUsuarioAdminRequest,
  LoginRequest,
  RegistroRequest,
  RolUsuario,
  SesionUsuario,
  TokenResponse,
  UsuarioResponse,
} from '../modelos/auth.model';

export type {
  CrearUsuarioAdminRequest,
  LoginRequest,
  RegistroRequest,
  RolUsuario,
  SesionUsuario,
  TokenResponse,
  UsuarioResponse,
};

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private platformId = inject(PLATFORM_ID);

  private readonly authUrl = 'http://localhost:8083/api/v1/auth';
  private readonly usuariosUrl = 'http://localhost:8083/api/v1/usuarios';
  private readonly storageKey = 'cinetown_sesion';

  sesion = signal<SesionUsuario | null>(this.leerSesionGuardada());

  login(datos: LoginRequest): Observable<TokenResponse> {
    return this.http.post<TokenResponse>(`${this.authUrl}/login`, datos).pipe(
      tap((respuesta) => {
        const sesionActual: SesionUsuario = {
          token: respuesta.token,
          idUsuario: respuesta.idUsuario,
          nombre: respuesta.nombre,
          email: respuesta.email,
          rol: respuesta.rol,
        };
        this.guardarSesion(sesionActual);
      }),
    );
  }

  registro(datos: RegistroRequest): Observable<any> {
    return this.http.post(`${this.authUrl}/registro`, datos);
  }

  cerrarSesion(): void {
    if (isPlatformBrowser(this.platformId)) {
      try {
        localStorage.removeItem(this.storageKey);
      } catch {}
    }
    this.sesion.set(null);
    this.router.navigate(['/']);
  }

  obtenerToken(): string | null {
    return this.sesion()?.token ?? null;
  }

  estaAutenticado(): boolean {
    return this.sesion() !== null && !!this.sesion()?.token;
  }

  esAdmin(): boolean {
    return this.sesion()?.rol === 'ADMIN';
  }

  esTaquilla(): boolean {
    return this.sesion()?.rol === 'TAQUILLA';
  }

  esTaquillaOAdmin(): boolean {
    const rol = this.sesion()?.rol;
    return rol === 'TAQUILLA' || rol === 'ADMIN';
  }

  esCliente(): boolean {
    return this.sesion()?.rol === 'CLIENTE';
  }

  listarUsuarios(): Observable<UsuarioResponse[]> {
    return this.http.get<UsuarioResponse[]>(this.usuariosUrl);
  }

  crearUsuarioAdmin(datos: CrearUsuarioAdminRequest): Observable<UsuarioResponse> {
    return this.http.post<UsuarioResponse>(this.usuariosUrl, datos);
  }

  cambiarRolUsuario(id: number, rol: RolUsuario): Observable<UsuarioResponse> {
    return this.http.patch<UsuarioResponse>(`${this.usuariosUrl}/${id}/rol`, { rol });
  }

  cambiarEstadoUsuario(id: number, activo: boolean): Observable<UsuarioResponse> {
    const params = new HttpParams().set('activo', String(activo));
    return this.http.patch<UsuarioResponse>(`${this.usuariosUrl}/${id}/activo`, null, { params });
  }

  private guardarSesion(datos: SesionUsuario): void {
    this.sesion.set(datos);
    if (isPlatformBrowser(this.platformId)) {
      try {
        localStorage.setItem(this.storageKey, JSON.stringify(datos));
      } catch {}
    }
  }

  private leerSesionGuardada(): SesionUsuario | null {
    if (!isPlatformBrowser(this.platformId)) {
      return null;
    }
    try {
      const guardado = localStorage.getItem(this.storageKey);
      return guardado ? (JSON.parse(guardado) as SesionUsuario) : null;
    } catch {
      return null;
    }
  }
}
