import {
  Component,
  OnInit,
  OnDestroy,
  inject,
  ChangeDetectorRef,
  PLATFORM_ID,
} from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { interval, Subscription } from 'rxjs';
import { IonHeader, IonToolbar, IonContent, IonIcon, IonSpinner } from '@ionic/angular';
import { addIcons } from 'ionicons';
import {
  personCircleOutline,
  arrowBackOutline,
  alertCircleOutline,
  sparklesOutline,
  logOutOutline,
  checkmarkCircleOutline,
  ticketOutline,
  notificationsOutline,
} from 'ionicons/icons';
import { SesionService } from '../servicios/sesion-service';
import { CompraService } from '../servicios/compra-service';
import { AuthService } from '../servicios/auth.service';
import { SesionCompra } from '../modelos/SesionCompra';
import { CrearCompra } from '../modelos/CrearCompra';

@Component({
  selector: 'app-compra-entradas',
  templateUrl: './compra-entradas.html',
  styleUrl: './compra-entradas.css',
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
export class CompraEntradasComponent implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private sesionService = inject(SesionService);
  private compraService = inject(CompraService);
  private cdr = inject(ChangeDetectorRef);
  private platformId = inject(PLATFORM_ID);
  authService = inject(AuthService);

  private suscripcionRuta: Subscription | null = null;
  private suscripcionRefresco: Subscription | null = null;
  private timerAviso: ReturnType<typeof setTimeout> | null = null;

  personCircleOutline = personCircleOutline;
  arrowBackOutline = arrowBackOutline;
  alertCircleOutline = alertCircleOutline;
  sparklesOutline = sparklesOutline;
  logOutOutline = logOutOutline;
  checkmarkCircleOutline = checkmarkCircleOutline;
  ticketOutline = ticketOutline;
  notificationsOutline = notificationsOutline;

  sesion: SesionCompra | null = null;
  peliculaCache: { id?: number; titulo?: string; portada?: string } | null = null;

  cantidad = 1;
  email = '';

  cargando = true;
  procesandoCompra = false;
  errorCarga = '';
  errorCompra = '';
  errorAccesoCompras = '';
  avisoActualizacionAforo = '';

  constructor() {
    addIcons({
      personCircleOutline,
      arrowBackOutline,
      alertCircleOutline,
      sparklesOutline,
      logOutOutline,
      checkmarkCircleOutline,
      ticketOutline,
      notificationsOutline,
    });
  }

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    this.cargarDatosCacheados();

    this.suscripcionRuta = this.route.paramMap.subscribe((params) => {
      const idSesion = Number(params.get('id'));
      if (isNaN(idSesion) || idSesion <= 0) {
        this.errorCarga = 'El identificador de la sesión no es válido.';
        this.cargando = false;
        this.cdr.detectChanges();
        return;
      }

      this.cargarSesion(idSesion, false);
      this.iniciarRefrescoAutomatico(idSesion);
    });
  }

  ngOnDestroy(): void {
    this.suscripcionRuta?.unsubscribe();
    this.suscripcionRefresco?.unsubscribe();
    if (this.timerAviso) {
      clearTimeout(this.timerAviso);
    }
  }

  private iniciarRefrescoAutomatico(idSesion: number): void {
    this.suscripcionRefresco?.unsubscribe();
    this.suscripcionRefresco = interval(5000).subscribe(() => {
      if (!this.cargando && !this.procesandoCompra) {
        this.cargarSesion(idSesion, true);
      }
    });
  }

  private cargarDatosCacheados(): void {
    try {
      const guardado = localStorage.getItem('cinetown_pelicula_activa');
      if (guardado) {
        this.peliculaCache = JSON.parse(guardado);
      }
    } catch {}

    if (this.authService.esCliente()) {
      const usuarioActivo = this.obtenerUsuarioActivo();
      if (usuarioActivo?.email) {
        this.email = usuarioActivo.email;
      }
    } else {
      this.email = '';
    }
  }

  private obtenerUsuarioActivo(): { idUsuario: number | null; email: string; nombre: string } | null {
    const sesionSignal = this.authService.sesion() as any;
    if (sesionSignal) {
      const id = sesionSignal.idUsuario ?? sesionSignal.id ?? sesionSignal.usuario?.id ?? null;
      return {
        idUsuario: id != null ? Number(id) : null,
        email: sesionSignal.email ?? '',
        nombre: sesionSignal.nombre ?? '',
      };
    }

    if (isPlatformBrowser(this.platformId)) {
      try {
        const raw = localStorage.getItem('cinetown_sesion');
        if (raw) {
          const parsed = JSON.parse(raw);
          const id = parsed.idUsuario ?? parsed.id ?? parsed.usuario?.id ?? null;
          return {
            idUsuario: id != null ? Number(id) : null,
            email: parsed.email ?? '',
            nombre: parsed.nombre ?? '',
          };
        }
      } catch {}
    }

    return null;
  }

  cargarSesion(idSesion: number, silencioso = false): void {
    if (!silencioso) {
      this.cargando = true;
      this.errorCarga = '';
      this.cdr.detectChanges();
    }

    const asientosPrevios = this.sesion ? this.asientosDisponibles : null;

    this.sesionService.obtenerSesionPorId(idSesion).subscribe({
      next: (datos) => {
        this.sesion = datos;
        const asientosNuevos = this.asientosDisponibles;

        if (!silencioso) {
          this.cantidad = asientosNuevos > 0 ? 1 : 0;
          this.cargando = false;
        } else if (asientosPrevios !== null && asientosNuevos !== asientosPrevios) {
          if (asientosNuevos < asientosPrevios) {
            const diferencia = asientosPrevios - asientosNuevos;
            this.mostrarAvisoAforo(
              `Nueva venta registrada: ${diferencia} ${
                diferencia === 1 ? 'entrada menos' : 'entradas menos'
              }. Quedan ${asientosNuevos} disponibles.`,
            );
          }

          if (this.maxEntradasComprables === 0) {
            this.cantidad = 0;
          } else if (this.cantidad > this.maxEntradasComprables) {
            this.cantidad = this.maxEntradasComprables;
          }
        }

        this.cdr.detectChanges();
      },
      error: (err) => {
        if (!silencioso) {
          this.errorCarga =
            err?.error?.detail ||
            err?.error?.mensaje ||
            err?.error?.message ||
            'No se ha podido cargar la información de la sesión.';
          this.cargando = false;
          this.cdr.detectChanges();
        }
      },
    });
  }

  private mostrarAvisoAforo(mensaje: string): void {
    this.avisoActualizacionAforo = mensaje;
    if (this.timerAviso) {
      clearTimeout(this.timerAviso);
    }
    this.timerAviso = setTimeout(() => {
      this.avisoActualizacionAforo = '';
      this.cdr.detectChanges();
    }, 7000);
  }

  get capacidadTotal(): number {
    const cap = this.sesion?.capacidadSala ?? this.sesion?.sala?.capacidad;
    return cap && cap > 0 ? cap : 100;
  }

  get asientosDisponibles(): number {
    if (!this.sesion) return 0;
    const libres =
      this.sesion.asientosLibres ??
      this.sesion.asientosDisponibles ??
      this.sesion.asientosDisponible ??
      0;
    return Math.max(0, libres);
  }

  get asientosVendidos(): number {
    return Math.max(0, this.capacidadTotal - this.asientosDisponibles);
  }

  get porcentajeOcupacion(): number {
    if (this.capacidadTotal === 0) return 0;
    return Math.min(100, Math.round((this.asientosVendidos / this.capacidadTotal) * 100));
  }

  get maxEntradasComprables(): number {
    return Math.min(10, this.asientosDisponibles);
  }

  get precioUnitario(): number {
    if (!this.sesion) return 0;
    return this.sesion.precioAplicado ?? this.sesion.precioBase ?? 0;
  }

  get precioTotal(): number {
    return Math.round(this.cantidad * this.precioUnitario * 100) / 100;
  }

  get portadaPelicula(): string {
    return this.sesion?.pelicula?.portada || this.peliculaCache?.portada || '';
  }

  get tituloPelicula(): string {
    return this.sesion?.pelicula?.titulo || this.peliculaCache?.titulo || 'Película CineTown';
  }

  restarEntrada(): void {
    if (this.cantidad > 1) {
      this.cantidad--;
      this.errorCompra = '';
    }
  }

  sumarEntrada(): void {
    if (this.cantidad < this.maxEntradasComprables) {
      this.cantidad++;
      this.errorCompra = '';
    }
  }

  validarCantidadManual(): void {
    if (this.maxEntradasComprables === 0) {
      this.cantidad = 0;
      return;
    }
    if (!this.cantidad || this.cantidad < 1) {
      this.cantidad = 1;
    } else if (this.cantidad > this.maxEntradasComprables) {
      this.cantidad = this.maxEntradasComprables;
    }
  }

  formatearHora(hora?: string): string {
    return hora ? hora.slice(0, 5) : '--:--';
  }

  confirmarCompra(): void {
    if (!this.sesion || this.procesandoCompra) {
      return;
    }

    this.errorCompra = '';

    if (this.asientosDisponibles <= 0 || this.cantidad < 1) {
      this.errorCompra = 'No quedan entradas disponibles para esta sesión.';
      return;
    }

    if (this.cantidad > this.asientosDisponibles) {
      this.errorCompra = `Solo quedan ${this.asientosDisponibles} entradas disponibles.`;
      return;
    }

    const esCliente = this.authService.esCliente();
    const esTaquilla = this.authService.esTaquillaOAdmin();
    const usuarioActivo = this.obtenerUsuarioActivo();

    const idUsuario = esCliente ? (usuarioActivo?.idUsuario ?? null) : null;
    const emailFinal = esCliente
      ? (usuarioActivo?.email || this.email).trim()
      : this.email.trim();

    const patronEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailFinal || !patronEmail.test(emailFinal)) {
      this.errorCompra = esTaquilla
        ? 'Introduce el correo electrónico del comprador para vincular la entrada.'
        : 'Introduce un correo electrónico válido para recibir tu ticket.';
      return;
    }

    const idSesionActual = this.sesion.idSesion;
    const nuevaCompra: CrearCompra = {
      idSesion: idSesionActual,
      idUsuario,
      email: emailFinal,
      cantidad: this.cantidad,
    };

    this.procesandoCompra = true;
    this.cdr.detectChanges();

    this.compraService.crearCompra(nuevaCompra).subscribe({
      next: (compraCreada) => {
        this.procesandoCompra = false;
        this.suscripcionRefresco?.unsubscribe();

        if (isPlatformBrowser(this.platformId)) {
          localStorage.setItem(
            'cinetown_ultima_compra',
            JSON.stringify({
              compra: compraCreada,
              portada: this.portadaPelicula,
            }),
          );
        }

        this.router.navigate(['/confirmacion', compraCreada.codigo]);
      },
      error: (err) => {
        this.errorCompra =
          err?.error?.detail ||
          err?.error?.mensaje ||
          err?.error?.message ||
          'No se pudo completar la compra. Revisa los datos e inténtalo de nuevo.';
        this.procesandoCompra = false;
        this.cargarSesion(idSesionActual, true);
        this.cdr.detectChanges();
      },
    });
  }

  volverAtras(): void {
    const idPelicula = this.sesion?.pelicula?.id ?? this.peliculaCache?.id;
    if (idPelicula) {
      this.router.navigate(['/pelicula', idPelicula]);
    } else {
      this.router.navigate(['/']);
    }
  }

  irAMisCompras(): void {
    if (!this.authService.estaAutenticado()) {
      this.errorAccesoCompras =
        'No puedes acceder a Mis compras sin iniciar sesión. Regístrate o accede con tu cuenta.';
      this.cdr.detectChanges();
      return;
    }
    this.errorAccesoCompras = '';
    this.router.navigate(['/mis-compras']);
  }

  irACuenta(): void {
    if (this.authService.estaAutenticado()) {
      this.authService.cerrarSesion();
    } else {
      this.router.navigate(['/login']);
    }
  }

  onErrorImagen(evento: Event): void {
    const imagen = evento.target as HTMLImageElement;
    imagen.src =
      'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="600" viewBox="0 0 400 600"><rect width="400" height="600" fill="%23142030"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="%23f5c518" font-family="sans-serif" font-size="24" font-weight="bold">CINETOWN</text></svg>';
  }
}
