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
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { Subscription } from 'rxjs';
import { IonHeader, IonToolbar, IonContent, IonIcon, IonSpinner } from '@ionic/angular';
import { addIcons } from 'ionicons';
import {
  personCircleOutline,
  arrowBackOutline,
  alertCircleOutline,
  filmOutline,
  playCircleOutline,
  logOutOutline,
} from 'ionicons/icons';
import { PeliculaService } from '../servicios/pelicula-service';
import { SesionService } from '../servicios/sesion-service';
import { PeliculaBase } from '../modelos/PeliculaBase';
import { DetallePelicula } from '../modelos/DetallePelicula';
import { SesionBase } from '../modelos/SesionBase';
import { SesionPelicula } from '../modelos/SesionPelicula';
import { AuthService } from '../servicios/auth.service';

@Component({
  selector: 'app-detalle-pelicula',
  templateUrl: './detalle-pelicula.html',
  styleUrl: './detalle-pelicula.css',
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
export class DetallePeliculaComponent implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private sanitizer = inject(DomSanitizer);
  private peliculaService = inject(PeliculaService);
  private sesionService = inject(SesionService);
  private cdr = inject(ChangeDetectorRef);
  private platformId = inject(PLATFORM_ID);
  authService = inject(AuthService);

  private readonly MESES_CORTOS = [
    'Ene',
    'Feb',
    'Mar',
    'Abr',
    'May',
    'Jun',
    'Jul',
    'Ago',
    'Sep',
    'Oct',
    'Nov',
    'Dic',
  ];

  private suscripcionRuta: Subscription | null = null;

  personCircleOutline = personCircleOutline;
  arrowBackOutline = arrowBackOutline;
  alertCircleOutline = alertCircleOutline;
  filmOutline = filmOutline;
  playCircleOutline = playCircleOutline;
  logOutOutline = logOutOutline;

  pelicula: DetallePelicula | null = null;
  urlTrailerSeguro: SafeResourceUrl | null = null;

  sesiones: SesionPelicula[] = [];
  fechasDisponibles: string[] = [];
  fechaSeleccionada = '';
  diaSelect = '';
  mesSelect = '';

  paginaSesiones = 0;
  readonly sesionesPorPagina = 3;

  cargando = true;
  cargandoSesiones = false;
  errorCarga = '';

  constructor() {
    addIcons({
      personCircleOutline,
      arrowBackOutline,
      alertCircleOutline,
      filmOutline,
      playCircleOutline,
      logOutOutline,
    });
  }

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    this.suscripcionRuta = this.route.paramMap.subscribe((params) => {
      const idPelicula = Number(params.get('id'));
      if (isNaN(idPelicula) || idPelicula <= 0) {
        this.errorCarga = 'El identificador de la película no es válido.';
        this.cargando = false;
        this.cdr.detectChanges();
        return;
      }

      this.cargarPelicula(idPelicula);
    });
  }

  ngOnDestroy(): void {
    this.suscripcionRuta?.unsubscribe();
  }

  cargarPelicula(id: number): void {
    this.cargando = true;
    this.errorCarga = '';
    this.cdr.detectChanges();

    this.peliculaService.detallePelicula(id).subscribe({
      next: (datos) => {
        // Uso polimórfico sobre la clase base PeliculaBase -> DetallePelicula
        const ficha: PeliculaBase = new DetallePelicula(datos);
        console.log('[Polimorfismo PeliculaBase -> DetallePelicula]:', ficha.obtenerResumenFicha());

        this.pelicula = ficha as DetallePelicula;
        this.urlTrailerSeguro = this.construirUrlEmbed(this.pelicula.trailer);
        this.guardarUltimaPeliculaVista(this.pelicula);
        this.cargando = false;
        this.cdr.detectChanges();

        if (this.pelicula.publicada) {
          this.cargarSesiones(id);
        }
      },
      error: (err) => {
        this.errorCarga =
          err?.error?.mensaje ||
          err?.error?.message ||
          'No se ha podido cargar el detalle de la película.';
        this.cargando = false;
        this.cdr.detectChanges();
      },
    });
  }

  private cargarSesiones(idPelicula: number): void {
    this.cargandoSesiones = true;
    this.cdr.detectChanges();

    this.sesionService.obtenerSesionesPorPelicula(idPelicula).subscribe({
      next: (lista) => {
        const ahora = new Date();
        const hoyIso = `${ahora.getFullYear()}-${String(ahora.getMonth() + 1).padStart(2, '0')}-${String(ahora.getDate()).padStart(2, '0')}`;
        const horaActual = `${String(ahora.getHours()).padStart(2, '0')}:${String(ahora.getMinutes()).padStart(2, '0')}`;

        this.sesiones = [...lista]
          .map((s) => new SesionPelicula(s))
          .filter((s) => {
            if (s.dia < hoyIso) return false;
            if (s.dia === hoyIso && this.formatearHora(s.horaSesion) < horaActual) return false;
            return true;
          })
          .sort((a, b) => `${a.dia} ${a.horaSesion}`.localeCompare(`${b.dia} ${b.horaSesion}`));

        if (this.sesiones.length > 0) {
          // Uso polimórfico sobre la clase base SesionBase -> SesionPelicula
          const sesionActual: SesionBase = this.sesiones[0];
          console.log(
            '[Polimorfismo SesionBase -> SesionPelicula]:',
            sesionActual.obtenerDescripcionTarifa(),
          );
        }

        this.fechasDisponibles = Array.from(new Set(this.sesiones.map((s) => s.dia))).sort();

        if (this.fechasDisponibles.length > 0) {
          this.seleccionarFecha(this.fechasDisponibles[0]);
        }

        this.cargandoSesiones = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.sesiones = [];
        this.fechasDisponibles = [];
        this.cargandoSesiones = false;
        this.cdr.detectChanges();
      },
    });
  }

  private construirUrlEmbed(url: string): SafeResourceUrl | null {
    const limpia = (url || '').trim();
    if (!limpia) {
      return null;
    }

    let embed = limpia;

    if (limpia.includes('youtube.com/watch?v=')) {
      const videoId = limpia.split('v=')[1]?.split('&')[0];
      if (videoId) {
        embed = `https://www.youtube.com/embed/${videoId}`;
      }
    } else if (limpia.includes('youtu.be/')) {
      const videoId = limpia.split('youtu.be/')[1]?.split('?')[0];
      if (videoId) {
        embed = `https://www.youtube.com/embed/${videoId}`;
      }
    } else if (limpia.includes('youtube.com/shorts/')) {
      const videoId = limpia.split('shorts/')[1]?.split('?')[0];
      if (videoId) {
        embed = `https://www.youtube.com/embed/${videoId}`;
      }
    }

    return this.sanitizer.bypassSecurityTrustResourceUrl(embed);
  }

  private guardarUltimaPeliculaVista(pelicula: DetallePelicula): void {
    try {
      const clave = 'cinetown_historial';
      const guardado = localStorage.getItem(clave);
      const lista: { id: number; titulo: string; fecha: string }[] = guardado
        ? JSON.parse(guardado)
        : [];

      const sinDuplicados = lista.filter((item) => item.id !== pelicula.id);
      const actualizado = [
        { id: pelicula.id, titulo: pelicula.titulo, fecha: new Date().toISOString() },
        ...sinDuplicados,
      ].slice(0, 5);

      localStorage.setItem(clave, JSON.stringify(actualizado));
    } catch {}
  }

  seleccionarFecha(fechaIso: string): void {
    this.fechaSeleccionada = fechaIso;
    this.paginaSesiones = 0;

    const partes = fechaIso.split('-');
    if (partes.length === 3) {
      this.diaSelect = partes[2];
      const indiceMes = Number(partes[1]) - 1;
      this.mesSelect = this.MESES_CORTOS[indiceMes] ?? partes[1];
    }
  }

  get diasDelMesActivo(): string[] {
    const dias = this.fechasDisponibles
      .filter((f) => this.obtenerMesCorto(f) === this.mesSelect)
      .map((f) => f.split('-')[2]);
    return Array.from(new Set(dias));
  }

  get mesesDisponibles(): string[] {
    const meses = this.fechasDisponibles.map((f) => this.obtenerMesCorto(f));
    return Array.from(new Set(meses));
  }

  private obtenerMesCorto(fechaIso: string): string {
    const indice = Number(fechaIso.split('-')[1]) - 1;
    return this.MESES_CORTOS[indice] ?? '';
  }

  alCambiarDia(): void {
    const encontrada = this.fechasDisponibles.find(
      (f) => f.split('-')[2] === this.diaSelect && this.obtenerMesCorto(f) === this.mesSelect,
    );
    if (encontrada) {
      this.seleccionarFecha(encontrada);
    }
  }

  alCambiarMes(): void {
    const primeraDelMes = this.fechasDisponibles.find(
      (f) => this.obtenerMesCorto(f) === this.mesSelect,
    );
    if (primeraDelMes) {
      this.seleccionarFecha(primeraDelMes);
    }
  }

  get indiceFechaActual(): number {
    return this.fechasDisponibles.indexOf(this.fechaSeleccionada);
  }

  diaAnterior(): void {
    const idx = this.indiceFechaActual;
    if (idx > 0) {
      this.seleccionarFecha(this.fechasDisponibles[idx - 1]);
    }
  }

  diaSiguiente(): void {
    const idx = this.indiceFechaActual;
    if (idx >= 0 && idx < this.fechasDisponibles.length - 1) {
      this.seleccionarFecha(this.fechasDisponibles[idx + 1]);
    }
  }

  get sesionesFiltradas(): SesionPelicula[] {
    if (!this.fechaSeleccionada) {
      return this.sesiones;
    }
    return this.sesiones.filter((s) => s.dia === this.fechaSeleccionada);
  }

  get sesionesPaginadas(): SesionPelicula[] {
    const inicio = this.paginaSesiones * this.sesionesPorPagina;
    return this.sesionesFiltradas.slice(inicio, inicio + this.sesionesPorPagina);
  }

  get totalPaginasSesiones(): number {
    return Math.ceil(this.sesionesFiltradas.length / this.sesionesPorPagina);
  }

  paginaAnterior(): void {
    if (this.paginaSesiones > 0) {
      this.paginaSesiones--;
    }
  }

  paginaSiguiente(): void {
    if (this.paginaSesiones + 1 < this.totalPaginasSesiones) {
      this.paginaSesiones++;
    }
  }

  formatearClasificacion(clasificacion: string): string {
    return clasificacion === 'TP' ? 'TP (Todos los públicos)' : `+ ${clasificacion} años`;
  }

  formatearGeneros(pelicula: DetallePelicula): string {
    return pelicula.formatearGeneros();
  }

  formatearHora(hora: string): string {
    return hora ? hora.slice(0, 5) : '--:--';
  }

  seleccionarAsientos(sesion: SesionPelicula): void {
    if (sesion.idSesion != null) {
      if (isPlatformBrowser(this.platformId) && this.pelicula) {
        localStorage.setItem(
          'cinetown_pelicula_activa',
          JSON.stringify({
            id: this.pelicula.id,
            titulo: this.pelicula.titulo,
            portada: this.pelicula.portada,
          }),
        );
      }
      this.router.navigate(['/comprar', sesion.idSesion]);
    }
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
