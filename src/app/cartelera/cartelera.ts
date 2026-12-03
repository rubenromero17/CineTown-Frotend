import {
  Component,
  OnInit,
  OnDestroy,
  inject,
  ChangeDetectorRef,
  PLATFORM_ID,
  NgZone,
} from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { interval, Subscription } from 'rxjs';
import { IonHeader, IonToolbar, IonContent, IonIcon, IonSpinner } from '@ionic/angular';
import { addIcons } from 'ionicons';
import {
  personCircleOutline,
  alertCircleOutline,
  filmOutline,
  searchOutline,
  closeCircleOutline,
} from 'ionicons/icons';
import { PeliculaService } from '../servicios/receta-service';
import { PeliculaCartelera } from '../modelos/PeliculaCartelera';

@Component({
  selector: 'app-cartelera',
  templateUrl: './cartelera.html',
  styleUrl: './cartelera.css',
  standalone: true,
  imports: [CommonModule, FormsModule, IonHeader, IonToolbar, IonContent, IonIcon, IonSpinner],
})
export class Cartelera implements OnInit, OnDestroy {
  private peliculaService = inject(PeliculaService);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);
  private platformId = inject(PLATFORM_ID);
  private ngZone = inject(NgZone);

  personCircleOutline = personCircleOutline;
  alertCircleOutline = alertCircleOutline;
  filmOutline = filmOutline;
  searchOutline = searchOutline;
  closeCircleOutline = closeCircleOutline;

  peliculas: PeliculaCartelera[] = [];
  generosDisponibles: string[] = [];
  peliculasCarrusel: PeliculaCartelera[] = [];
  totalFiltradas = 0;

  textoBusqueda = '';
  generoSeleccionado = 'todos';
  edadSeleccionada = 'todas';
  estadoSeleccionado: 'en-cartelera' | 'proximamente' | 'todas' = 'en-cartelera';

  indiceCarrusel = 0;
  animando = false;
  transformPista = 'translateX(0px)';
  transicionPista = 'none';

  private suscripcionRefresco: Subscription | null = null;
  ultimaActualizacion: Date | null = null;

  private timerCarrusel: ReturnType<typeof setTimeout> | null = null;
  private direccionPendiente: 1 | -1 | null = null;

  cargando = true;
  errorCarga = '';

  constructor() {
    addIcons({
      personCircleOutline,
      alertCircleOutline,
      filmOutline,
      searchOutline,
      closeCircleOutline,
    });
  }

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.cargarCartelera();
      // Actualizamos vista cada 30 segundos
      this.suscripcionRefresco = interval(30000).subscribe(() => {
        this.cargarCartelera(true);
      });
    }
  }

  ngOnDestroy(): void {
    if (this.timerCarrusel) {
      clearTimeout(this.timerCarrusel);
    }
    if (this.suscripcionRefresco) {
      this.suscripcionRefresco.unsubscribe();
    }
  }

  cargarCartelera(silencioso = false): void {
    if (!silencioso) {
      this.cargando = true;
      this.errorCarga = '';
      this.cdr.detectChanges();
    }

    this.peliculaService.obtenerCartelera().subscribe({
      next: (datos) => {
        this.peliculas = datos;
        this.extraerGeneros(datos);
        this.actualizarCarrusel(!silencioso);
        this.ultimaActualizacion = new Date();
        this.errorCarga = '';
        this.cargando = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error al cargar la cartelera:', err);
        if (!silencioso) {
          this.errorCarga =
            'No se ha podido conectar con el servidor de CineTown. Comprueba que el backend esté activo.';
        }
        this.cargando = false;
        this.cdr.detectChanges();
      },
    });
  }

  private extraerGeneros(lista: PeliculaCartelera[]): void {
    const conjunto = new Set<string>();
    lista.forEach((pelicula) => {
      pelicula.generos?.forEach((g) => conjunto.add(g.nombre));
    });
    this.generosDisponibles = Array.from(conjunto).sort();
  }

  private obtenerPeliculasFiltradas(): PeliculaCartelera[] {
    return this.peliculas.filter((pelicula) => {
      const coincideTitulo = pelicula.titulo
        .toLowerCase()
        .includes(this.textoBusqueda.trim().toLowerCase());

      const coincideGenero =
        this.generoSeleccionado === 'todos' ||
        pelicula.generos?.some((g) => g.nombre === this.generoSeleccionado);

      const coincideEdad =
        this.edadSeleccionada === 'todas' || pelicula.clasificacionEdad === this.edadSeleccionada;

      const coincideEstado =
        this.estadoSeleccionado === 'todas' ||
        (this.estadoSeleccionado === 'en-cartelera' && pelicula.publicada) ||
        (this.estadoSeleccionado === 'proximamente' && !pelicula.publicada);

      return coincideTitulo && coincideGenero && coincideEdad && coincideEstado;
    });
  }

  actualizarCarrusel(reiniciarIndice = false): void {
    if (this.timerCarrusel) {
      clearTimeout(this.timerCarrusel);
      this.timerCarrusel = null;
    }

    const lista = this.obtenerPeliculasFiltradas();
    const total = lista.length;
    this.totalFiltradas = total;

    if (reiniciarIndice) {
      this.indiceCarrusel = 0;
    }

    this.animando = false;
    this.direccionPendiente = null;
    this.transicionPista = 'none';

    if (total === 0) {
      this.peliculasCarrusel = [];
      this.transformPista = 'translateX(0px)';
      return;
    }

    if (total <= 3) {
      this.peliculasCarrusel = [...lista];
      this.transformPista = 'translateX(0px)';
      return;
    }

    const desplazamiento = [-1, 0, 1, 2, 3];
    this.peliculasCarrusel = desplazamiento.map((offset) => {
      const indiceCircular = (((this.indiceCarrusel + offset) % total) + total) % total;
      return lista[indiceCircular];
    });
    this.transformPista = 'translateX(calc(-100% / 3 - 0.7rem))';
  }

  private completarPasoPendiente(): void {
    if (this.timerCarrusel) {
      clearTimeout(this.timerCarrusel);
      this.timerCarrusel = null;
    }
    if (this.direccionPendiente !== null && this.totalFiltradas > 3) {
      this.indiceCarrusel =
        (this.indiceCarrusel + this.direccionPendiente + this.totalFiltradas) % this.totalFiltradas;
      this.actualizarCarrusel(false);
      this.cdr.detectChanges();
    }
  }

  // Animaciones de transición tanto para siguiente como para anterior película (280ms con cubic-bezier)
  siguientePelicula(): void {
    if (this.totalFiltradas <= 3) {
      return;
    }

    if (this.animando) {
      this.completarPasoPendiente();
    }

    this.animando = true;
    this.direccionPendiente = 1;
    this.transicionPista = 'transform 0.28s cubic-bezier(0.25, 0.8, 0.25, 1)';
    this.transformPista = 'translateX(calc(-200% / 3 - 1.4rem))';
    this.cdr.detectChanges();

    this.timerCarrusel = setTimeout(() => {
      this.ngZone.run(() => {
        this.indiceCarrusel = (this.indiceCarrusel + 1) % this.totalFiltradas;
        this.actualizarCarrusel(false);
        this.cdr.markForCheck();
        this.cdr.detectChanges();
      });
    }, 280);
  }

  anteriorPelicula(): void {
    if (this.totalFiltradas <= 3) {
      return;
    }

    if (this.animando) {
      this.completarPasoPendiente();
    }

    this.animando = true;
    this.direccionPendiente = -1;
    this.transicionPista = 'transform 0.28s cubic-bezier(0.25, 0.8, 0.25, 1)';
    this.transformPista = 'translateX(0px)';
    this.cdr.detectChanges();

    this.timerCarrusel = setTimeout(() => {
      this.ngZone.run(() => {
        this.indiceCarrusel = (this.indiceCarrusel - 1 + this.totalFiltradas) % this.totalFiltradas;
        this.actualizarCarrusel(false);
        this.cdr.markForCheck();
        this.cdr.detectChanges();
      });
    }, 280);
  }

  cambiarEstado(nuevoEstado: 'en-cartelera' | 'proximamente' | 'todas'): void {
    this.estadoSeleccionado = nuevoEstado;
    this.actualizarCarrusel(true);
  }

  reiniciarCarrusel(): void {
    this.actualizarCarrusel(true);
  }

  limpiarBusqueda(): void {
    this.textoBusqueda = '';
    this.actualizarCarrusel(true);
  }

  limpiarFiltros(): void {
    this.textoBusqueda = '';
    this.generoSeleccionado = 'todos';
    this.edadSeleccionada = 'todas';
    this.estadoSeleccionado = 'todas';
    this.actualizarCarrusel(true);
  }

  formatearEdad(clasificacion: string): string {
    return clasificacion === 'TP' ? 'TP' : `+${clasificacion}`;
  }

  formatearGeneros(pelicula: PeliculaCartelera): string {
    if (!pelicula.generos || pelicula.generos.length === 0) {
      return 'Sin género';
    }
    return pelicula.generos.map((g) => g.nombre).join(', ');
  }

  verDetalle(idPelicula: number): void {
    console.log('Navegando a película con ID:', idPelicula);
    this.router.navigate(['/pelicula', idPelicula]);
  }
  // En caso de fallo en la carga de la imagen, se reemplaza con un SVG con el texto "CINETOWN"
  onErrorImagen(evento: Event): void {
    const imagen = evento.target as HTMLImageElement;
    imagen.src =
      'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="600" viewBox="0 0 400 600"><rect width="400" height="600" fill="%23142030"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="%23f5c518" font-family="sans-serif" font-size="24" font-weight="bold">CINETOWN</text></svg>';
  }
}
