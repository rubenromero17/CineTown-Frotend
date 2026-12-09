import {
  Component,
  OnInit,
  inject,
  ChangeDetectorRef,
  PLATFORM_ID,
} from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { IonHeader, IonToolbar, IonContent, IonIcon, IonSpinner } from '@ionic/angular';
import { addIcons } from 'ionicons';
import {
  personCircleOutline,
  logOutOutline,
  peopleOutline,
  personAddOutline,
  searchOutline,
  closeCircleOutline,
  alertCircleOutline,
  checkmarkCircleOutline,
  closeOutline,
  banOutline,
  checkmarkDoneOutline,
} from 'ionicons/icons';
import {
  AuthService,
  CrearUsuarioAdminRequest,
  RolUsuario,
  UsuarioResponse,
} from '../servicios/auth.service';

@Component({
  selector: 'app-admin-usuarios',
  templateUrl: './admin-usuarios.html',
  styleUrl: './admin-usuarios.css',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    IonHeader,
    IonToolbar,
    IonContent,
    IonIcon,
    IonSpinner,
  ],
})
export class AdminUsuarios implements OnInit {
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);
  private platformId = inject(PLATFORM_ID);
  authService = inject(AuthService);

  personCircleOutline = personCircleOutline;
  logOutOutline = logOutOutline;
  peopleOutline = peopleOutline;
  personAddOutline = personAddOutline;
  searchOutline = searchOutline;
  closeCircleOutline = closeCircleOutline;
  alertCircleOutline = alertCircleOutline;
  checkmarkCircleOutline = checkmarkCircleOutline;
  closeOutline = closeOutline;
  banOutline = banOutline;
  checkmarkDoneOutline = checkmarkDoneOutline;

  usuarios: UsuarioResponse[] = [];

  textoBusqueda = '';
  rolFiltro: 'TODOS' | RolUsuario = 'TODOS';
  estadoFiltro: 'TODOS' | 'ACTIVOS' | 'INACTIVOS' = 'TODOS';

  cargando = true;
  errorCarga = '';
  mensajeExito = '';
  errorAccion = '';

  // Modal Nuevo Usuario
  modalAbierto = false;
  guardandoUsuario = false;
  errorModal = '';
  nuevoUsuario = {
    nombre: '',
    email: '',
    contrasenia: '',
    rol: 'TAQUILLA' as RolUsuario,
  };

  constructor() {
    addIcons({
      personCircleOutline,
      logOutOutline,
      peopleOutline,
      personAddOutline,
      searchOutline,
      closeCircleOutline,
      alertCircleOutline,
      checkmarkCircleOutline,
      closeOutline,
      banOutline,
      checkmarkDoneOutline,
    });
  }

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    if (!this.authService.esAdmin()) {
      this.router.navigate(['/']);
      return;
    }

    this.cargarUsuarios();
  }

  cargarUsuarios(): void {
    this.cargando = true;
    this.errorCarga = '';
    this.cdr.detectChanges();

    this.authService.listarUsuarios().subscribe({
      next: (datos) => {
        this.usuarios = datos ?? [];
        this.cargando = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.errorCarga =
          err?.error?.mensaje ||
          err?.error?.message ||
          'No se pudo cargar el listado de usuarios.';
        this.cargando = false;
        this.cdr.detectChanges();
      },
    });
  }

  obtenerIdUsuario(usuario: any): number {
    return Number(usuario?.idUsuario ?? usuario?.id ?? 0);
  }

  esUsuarioActual(usuario: any): boolean {
    const idActual = this.authService.sesion()?.idUsuario;
    return idActual !== undefined && this.obtenerIdUsuario(usuario) === idActual;
  }

  get usuariosFiltrados(): UsuarioResponse[] {
    const busqueda = this.textoBusqueda.trim().toLowerCase();

    return this.usuarios.filter((u) => {
      if (this.rolFiltro !== 'TODOS' && u.rol !== this.rolFiltro) {
        return false;
      }
      if (this.estadoFiltro === 'ACTIVOS' && !u.activo) {
        return false;
      }
      if (this.estadoFiltro === 'INACTIVOS' && u.activo) {
        return false;
      }
      if (
        busqueda &&
        !u.nombre.toLowerCase().includes(busqueda) &&
        !u.email.toLowerCase().includes(busqueda)
      ) {
        return false;
      }
      return true;
    });
  }

  get totalAdmins(): number {
    return this.usuarios.filter((u) => u.rol === 'ADMIN').length;
  }

  get totalTaquilla(): number {
    return this.usuarios.filter((u) => u.rol === 'TAQUILLA').length;
  }

  get totalClientes(): number {
    return this.usuarios.filter((u) => u.rol === 'CLIENTE').length;
  }

  cambiarRol(usuario: UsuarioResponse, nuevoRol: RolUsuario): void {
    const id = this.obtenerIdUsuario(usuario);
    if (!id || usuario.rol === nuevoRol) {
      return;
    }

    this.errorAccion = '';
    const rolAnterior = usuario.rol;
    usuario.rol = nuevoRol;

    this.authService.cambiarRolUsuario(id, nuevoRol).subscribe({
      next: (actualizado) => {
        Object.assign(usuario, actualizado);
        this.mostrarExito(`Rol de ${usuario.nombre} actualizado a ${nuevoRol}.`);
        this.cdr.detectChanges();
      },
      error: (err) => {
        usuario.rol = rolAnterior;
        this.errorAccion =
          err?.error?.mensaje ||
          err?.error?.message ||
          'No se pudo cambiar el rol del usuario.';
        this.cdr.detectChanges();
      },
    });
  }

  alternarEstado(usuario: UsuarioResponse): void {
    if (this.esUsuarioActual(usuario)) {
      this.errorAccion = 'No puedes desactivar tu propia cuenta de administrador.';
      return;
    }

    const id = this.obtenerIdUsuario(usuario);
    const nuevoEstado = !usuario.activo;
    this.errorAccion = '';

    this.authService.cambiarEstadoUsuario(id, nuevoEstado).subscribe({
      next: (actualizado) => {
        Object.assign(usuario, actualizado);
        this.mostrarExito(
          nuevoEstado
            ? `Cuenta de ${usuario.nombre} activada.`
            : `Cuenta de ${usuario.nombre} desactivada.`,
        );
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.errorAccion =
          err?.error?.mensaje ||
          err?.error?.message ||
          'No se pudo cambiar el estado del usuario.';
        this.cdr.detectChanges();
      },
    });
  }

  abrirModalNuevoUsuario(): void {
    this.errorModal = '';
    this.nuevoUsuario = {
      nombre: '',
      email: '',
      contrasenia: '',
      rol: 'TAQUILLA',
    };
    this.modalAbierto = true;
  }

  cerrarModal(): void {
    this.modalAbierto = false;
  }

  crearUsuario(): void {
    this.errorModal = '';

    if (!this.nuevoUsuario.nombre.trim() || !this.nuevoUsuario.email.trim()) {
      this.errorModal = 'El nombre y el correo electrónico son obligatorios.';
      return;
    }
    if (!this.nuevoUsuario.contrasenia || this.nuevoUsuario.contrasenia.length < 4) {
      this.errorModal = 'La contraseña debe tener al menos 4 caracteres.';
      return;
    }

    const payload = {
      nombre: this.nuevoUsuario.nombre.trim(),
      email: this.nuevoUsuario.email.trim().toLowerCase(),
      contrasenia: this.nuevoUsuario.contrasenia,
      rol: this.nuevoUsuario.rol,
    } as CrearUsuarioAdminRequest;

    this.guardandoUsuario = true;

    this.authService.crearUsuarioAdmin(payload).subscribe({
      next: (creado) => {
        this.guardandoUsuario = false;
        this.modalAbierto = false;
        this.mostrarExito(`Usuario "${creado.nombre}" (${creado.rol}) creado correctamente.`);
        this.cargarUsuarios();
      },
      error: (err) => {
        this.guardandoUsuario = false;
        this.errorModal =
          err?.error?.mensaje ||
          err?.error?.message ||
          'Error al crear el usuario (comprueba que el correo no esté ya registrado).';
        this.cdr.detectChanges();
      },
    });
  }

  irACuenta(): void {
    if (this.authService.estaAutenticado()) {
      this.authService.cerrarSesion();
    } else {
      this.router.navigate(['/login']);
    }
  }

  private mostrarExito(texto: string): void {
    this.mensajeExito = texto;
    setTimeout(() => {
      if (this.mensajeExito === texto) {
        this.mensajeExito = '';
        this.cdr.detectChanges();
      }
    }, 4500);
  }
}
