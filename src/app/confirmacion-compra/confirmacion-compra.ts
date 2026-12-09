import {
  Component,
  OnInit,
  OnDestroy,
  inject,
  ChangeDetectorRef,
  PLATFORM_ID,
} from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { IonHeader, IonToolbar, IonContent, IonIcon, IonSpinner } from '@ionic/angular';
import { addIcons } from 'ionicons';
import {
  personCircleOutline,
  alertCircleOutline,
  filmOutline,
  timeOutline,
  mailOutline,
  downloadOutline,
  checkmarkCircleOutline,
  logOutOutline,
} from 'ionicons/icons';
import { CompraService } from '../servicios/compra-service';
import { AuthService } from '../servicios/auth.service';
import { Compra } from '../modelos/Compra';

@Component({
  selector: 'app-confirmacion-compra',
  templateUrl: './confirmacion-compra.html',
  styleUrl: './confirmacion-compra.css',
  standalone: true,
  imports: [CommonModule, RouterLink, IonHeader, IonToolbar, IonContent, IonIcon, IonSpinner],
})
export class ConfirmacionCompraComponent implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private compraService = inject(CompraService);
  private cdr = inject(ChangeDetectorRef);
  private platformId = inject(PLATFORM_ID);
  authService = inject(AuthService);

  private suscripcionRuta: Subscription | null = null;

  personCircleOutline = personCircleOutline;
  alertCircleOutline = alertCircleOutline;
  filmOutline = filmOutline;
  timeOutline = timeOutline;
  mailOutline = mailOutline;
  downloadOutline = downloadOutline;
  checkmarkCircleOutline = checkmarkCircleOutline;
  logOutOutline = logOutOutline;

  compra: Compra | null = null;
  portadaPelicula = '';

  cargando = true;
  errorCarga = '';

  constructor() {
    addIcons({
      personCircleOutline,
      alertCircleOutline,
      filmOutline,
      timeOutline,
      mailOutline,
      downloadOutline,
      checkmarkCircleOutline,
      logOutOutline,
    });
  }

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    this.suscripcionRuta = this.route.paramMap.subscribe((params) => {
      const codigo = (params.get('codigo') || '').trim();
      if (!codigo) {
        this.errorCarga = 'No se ha indicado ningún código de reserva.';
        this.cargando = false;
        this.cdr.detectChanges();
        return;
      }

      this.cargarTicket(codigo);
    });
  }

  ngOnDestroy(): void {
    this.suscripcionRuta?.unsubscribe();
  }

  private cargarTicket(codigo: string): void {
    this.cargando = true;
    this.errorCarga = '';

    try {
      const ultima = localStorage.getItem('cinetown_ultima_compra');
      if (ultima) {
        const parsed = JSON.parse(ultima);
        if (parsed?.compra?.codigo === codigo) {
          this.compra = parsed.compra;
          this.portadaPelicula = parsed.portada || '';
        }
      }

      if (!this.portadaPelicula) {
        const peliActiva = localStorage.getItem('cinetown_pelicula_activa');
        if (peliActiva) {
          this.portadaPelicula = JSON.parse(peliActiva)?.portada || '';
        }
      }
    } catch {}

    this.compraService.obtenerPorCodigo(codigo).subscribe({
      next: (datos) => {
        this.compra = datos;
        this.cargando = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        if (this.compra) {
          this.cargando = false;
          this.cdr.detectChanges();
          return;
        }
        this.errorCarga =
          err?.error?.detail ||
          err?.error?.mensaje ||
          err?.error?.message ||
          'No se ha encontrado la compra solicitada.';
        this.cargando = false;
        this.cdr.detectChanges();
      },
    });
  }

  formatearHora(hora?: string): string {
    return hora ? hora.slice(0, 5) : '--:--';
  }

  descargarTicket(): void {
    if (!this.compra || !isPlatformBrowser(this.platformId)) {
      return;
    }

    const contenido = [
      '========================================',
      '           CINETOWN - ENTRADA           ',
      '========================================',
      `Código de Reserva: ${this.compra.codigo}`,
      `Película:          ${this.compra.tituloPelicula}`,
      `Día:               ${this.compra.dia}`,
      `Sesión:            ${this.formatearHora(this.compra.horaSesion)}`,
      `Sala:              Sala ${this.compra.numeroSala}`,
      `Entradas:          ${this.compra.cantidad} (Acceso general)`,
      `Total Pagado:      ${Number(this.compra.total).toFixed(2)} €`,
      `Correo:            ${this.compra.email}`,
      '========================================',
      'Presenta este código en el acceso a sala.',
    ].join('\n');

    const blob = new Blob([contenido], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = `Ticket-${this.compra.codigo}.txt`;
    enlace.click();
    URL.revokeObjectURL(url);
  }

  volverACartelera(): void {
    this.router.navigate(['/']);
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
