import { Component, OnInit, inject, ChangeDetectorRef, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { IonHeader, IonToolbar, IonContent, IonIcon, IonSpinner } from '@ionic/angular';
import { addIcons } from 'ionicons';
import {
  personCircleOutline,
  logOutOutline,
  ticketOutline,
  searchOutline,
  closeCircleOutline,
  alertCircleOutline,
  filmOutline,
  addCircleOutline,
  createOutline,
  calendarOutline,
  eyeOutline,
  eyeOffOutline,
  trashOutline,
  businessOutline,
  closeOutline,
  checkmarkCircleOutline,
} from 'ionicons/icons';
import { PeliculaService } from '../servicios/pelicula-service';
import { SesionService } from '../servicios/sesion-service';
import { AuthService } from '../servicios/auth.service';
import { PeliculaBase } from '../modelos/PeliculaBase';
import { PeliculaCartelera } from '../modelos/PeliculaCartelera';
import { CrearPelicula } from '../modelos/DetallePelicula';
import { Genero } from '../modelos/Generos';
import { SalaSesion } from '../modelos/SalaSesion';
import { CrearSesion, SesionPelicula } from '../modelos/SesionPelicula';

@Component({
  selector: 'app-cartelera',
  templateUrl: './cartelera.html',
  styleUrl: './cartelera.css',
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
export class Cartelera implements OnInit {
  private peliculaService = inject(PeliculaService);
  private sesionService = inject(SesionService);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);
  private platformId = inject(PLATFORM_ID);
  authService = inject(AuthService);

  personCircleOutline = personCircleOutline;
  logOutOutline = logOutOutline;
  ticketOutline = ticketOutline;
  searchOutline = searchOutline;
  closeCircleOutline = closeCircleOutline;
  alertCircleOutline = alertCircleOutline;
  filmOutline = filmOutline;
  addCircleOutline = addCircleOutline;
  createOutline = createOutline;
  calendarOutline = calendarOutline;
  eyeOutline = eyeOutline;
  eyeOffOutline = eyeOffOutline;
  trashOutline = trashOutline;
  businessOutline = businessOutline;
  closeOutline = closeOutline;
  checkmarkCircleOutline = checkmarkCircleOutline;

  peliculas: PeliculaCartelera[] = [];
  generosCatalogo: Genero[] = [];
  salas: SalaSesion[] = [];

  estadoSeleccionado: 'en-cartelera' | 'proximamente' | 'todas' = 'en-cartelera';
  textoBusqueda = '';
  generoSeleccionado = 'todos';
  edadSeleccionada = 'todas';

  indiceCarrusel = 0;
  transicionPista = 'transform 0.35s ease';

  cargando = true;
  errorCarga = '';
  errorAccesoCompras = '';
  mensajeExitoAdmin = '';

  // Modal Añadir / Modificar Película
  modalPeliculaAbierto = false;
  modoEdicionPelicula = false;
  idPeliculaEditando: number | null = null;
  cargandoDetalleEdicion = false;
  guardandoPelicula = false;
  errorModalPelicula = '';
  formPelicula: CrearPelicula = this.crearFormularioPeliculaVacio();
  generosSeleccionadosIds = new Set<number>();

  // Modal Salas y Programación de Sesiones
  modalSesionesAbierto = false;
  cargandoSesionesModal = false;
  guardandoSesion = false;
  errorModalSesion = '';
  exitoModalSesion = '';
  sesionesDiaModal: SesionPelicula[] = [];
  formSesion: CrearSesion = {
    idPelicula: 0,
    idSala: 0,
    dia: this.obtenerFechaHoyIso(),
    horaSesion: '18:00',
    precioBase: 8.5,
  };

  constructor() {
    addIcons({
      personCircleOutline,
      logOutOutline,
      ticketOutline,
      searchOutline,
      closeCircleOutline,
      alertCircleOutline,
      filmOutline,
      addCircleOutline,
      createOutline,
      calendarOutline,
      eyeOutline,
      eyeOffOutline,
      trashOutline,
      businessOutline,
      closeOutline,
      checkmarkCircleOutline,
    });
  }

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    if (this.authService.esAdmin()) {
      this.estadoSeleccionado = 'todas';
      this.cargarGenerosCatalogo();
      this.cargarSalas();
    }

    this.cargarCartelera();
  }

  cargarCartelera(): void {
    this.cargando = true;
    this.errorCarga = '';
    this.cdr.detectChanges();

    this.peliculaService.obtenerCartelera().subscribe({
      next: (datos) => {
        this.peliculas = (datos ?? []).map((p) => new PeliculaCartelera(p));

        if (this.peliculas.length > 0) {
          // Uso polimórfico sobre la clase base PeliculaBase -> PeliculaCartelera
          const fichaCartelera: PeliculaBase = this.peliculas[0];
          console.log(
            '[Polimorfismo PeliculaBase -> PeliculaCartelera]:',
            fichaCartelera.obtenerResumenFicha(),
          );
        }

        this.reiniciarCarrusel();
        this.cargando = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.errorCarga =
          err?.error?.mensaje || err?.error?.message || 'No se ha podido cargar la cartelera.';
        this.cargando = false;
        this.cdr.detectChanges();
      },
    });
  }

  private cargarGenerosCatalogo(): void {
    this.peliculaService.listarGeneros().subscribe({
      next: (datos) => {
        this.generosCatalogo = datos ?? [];
        this.cdr.detectChanges();
      },
      error: () => {},
    });
  }

  private cargarSalas(): void {
    this.sesionService.listarSalas().subscribe({
      next: (datos) => {
        this.salas = datos ?? [];
        if (this.salas.length > 0 && !this.formSesion.idSala) {
          this.formSesion.idSala = this.salas[0].id ?? 0;
        }
        this.cdr.detectChanges();
      },
      error: () => {},
    });
  }

  get generosDisponibles(): string[] {
    const nombres = new Set<string>();
    for (const p of this.peliculas) {
      for (const g of p.generos ?? []) {
        if (g?.nombre) {
          nombres.add(g.nombre);
        }
      }
    }
    return Array.from(nombres).sort((a, b) => a.localeCompare(b));
  }

  get peliculasFiltradas(): PeliculaCartelera[] {
    const busqueda = this.textoBusqueda.trim().toLowerCase();

    return this.peliculas.filter((p) => {
      if (this.estadoSeleccionado === 'en-cartelera' && !p.publicada) {
        return false;
      }
      if (this.estadoSeleccionado === 'proximamente' && p.publicada) {
        return false;
      }
      if (busqueda && !p.titulo.toLowerCase().includes(busqueda)) {
        return false;
      }
      if (
        this.generoSeleccionado !== 'todos' &&
        !(p.generos ?? []).some((g) => g.nombre === this.generoSeleccionado)
      ) {
        return false;
      }
      if (this.edadSeleccionada !== 'todas' && p.clasificacionEdad !== this.edadSeleccionada) {
        return false;
      }
      return true;
    });
  }

  get totalFiltradas(): number {
    return this.peliculasFiltradas.length;
  }

  get peliculasCarrusel(): PeliculaCartelera[] {
    return this.peliculasFiltradas;
  }

  get transformPista(): string {
    return `translateX(calc(-${this.indiceCarrusel} * ((100% + 2.1rem) / 3)))`;
  }

  cambiarEstado(estado: 'en-cartelera' | 'proximamente' | 'todas'): void {
    this.estadoSeleccionado = estado;
    this.reiniciarCarrusel();
  }

  reiniciarCarrusel(): void {
    this.indiceCarrusel = 0;
  }

  limpiarBusqueda(): void {
    this.textoBusqueda = '';
    this.reiniciarCarrusel();
  }

  limpiarFiltros(): void {
    this.textoBusqueda = '';
    this.generoSeleccionado = 'todos';
    this.edadSeleccionada = 'todas';
    this.estadoSeleccionado = 'todas';
    this.reiniciarCarrusel();
  }

  anteriorPelicula(): void {
    const maxIndice = Math.max(0, this.totalFiltradas - 3);
    if (this.indiceCarrusel > 0) {
      this.indiceCarrusel--;
    } else {
      this.indiceCarrusel = maxIndice;
    }
  }

  siguientePelicula(): void {
    const maxIndice = Math.max(0, this.totalFiltradas - 3);
    if (this.indiceCarrusel < maxIndice) {
      this.indiceCarrusel++;
    } else {
      this.indiceCarrusel = 0;
    }
  }

  formatearEdad(clasificacion: string): string {
    return clasificacion === 'TP' ? 'TP' : `+${clasificacion}`;
  }

  formatearGeneros(pelicula: PeliculaCartelera): string {
    return pelicula.formatearGeneros();
  }

  verDetalle(id: number): void {
    this.router.navigate(['/pelicula', id]);
  }

  irAMisCompras(): void {
    if (!this.authService.estaAutenticado()) {
      this.errorAccesoCompras = 'Inicia sesión para consultar tus compras registradas.';
      return;
    }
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

  // ==========================================================
  // FUNCIONALIDADES EXCLUSIVAS ADMIN: PELÍCULAS
  // ==========================================================

  abrirModalNuevaPelicula(): void {
    this.modoEdicionPelicula = false;
    this.idPeliculaEditando = null;
    this.errorModalPelicula = '';
    this.formPelicula = this.crearFormularioPeliculaVacio();
    this.generosSeleccionadosIds.clear();
    if (this.generosCatalogo.length === 0) {
      this.cargarGenerosCatalogo();
    }
    this.modalPeliculaAbierto = true;
  }

  abrirModalEditarPelicula(idPelicula: number): void {
    this.modoEdicionPelicula = true;
    this.idPeliculaEditando = idPelicula;
    this.errorModalPelicula = '';
    this.cargandoDetalleEdicion = true;
    this.modalPeliculaAbierto = true;

    if (this.generosCatalogo.length === 0) {
      this.cargarGenerosCatalogo();
    }

    this.peliculaService.detallePelicula(idPelicula).subscribe({
      next: (detalle) => {
        const { id: _ignorado, ...resto } = detalle;
        this.formPelicula = { ...resto };
        this.generosSeleccionadosIds = new Set((detalle.generos ?? []).map((g) => g.id));
        this.cargandoDetalleEdicion = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.errorModalPelicula =
          err?.error?.mensaje || 'No se pudieron cargar los datos de la película.';
        this.cargandoDetalleEdicion = false;
        this.cdr.detectChanges();
      },
    });
  }

  cerrarModalPelicula(): void {
    this.modalPeliculaAbierto = false;
    this.errorModalPelicula = '';
  }

  toggleGeneroPelicula(idGenero: number): void {
    if (this.generosSeleccionadosIds.has(idGenero)) {
      this.generosSeleccionadosIds.delete(idGenero);
    } else {
      this.generosSeleccionadosIds.add(idGenero);
    }
  }

  guardarPelicula(): void {
    this.errorModalPelicula = '';

    if (!this.formPelicula.titulo.trim() || !this.formPelicula.sinopsis.trim()) {
      this.errorModalPelicula = 'El título y la sinopsis son obligatorios.';
      return;
    }
    if ((this.formPelicula.portada || '').trim().startsWith('data:image')) {
      this.errorModalPelicula =
        'No pegues imágenes en Base64 (data:image). Usa una URL web (https://...) o una ruta de assets.';
      return;
    }
    if (this.generosSeleccionadosIds.size === 0) {
      this.errorModalPelicula = 'Selecciona al menos un género para la película.';
      return;
    }

    const generosPayload: Genero[] = this.generosCatalogo
      .filter((g) => this.generosSeleccionadosIds.has(g.id))
      .map((g) => ({ id: g.id, nombre: g.nombre }));

    const payload: CrearPelicula = {
      ...this.formPelicula,
      titulo: this.formPelicula.titulo.trim(),
      sinopsis: this.formPelicula.sinopsis.trim(),
      portada: this.extraerUrlDirectaImagen(this.formPelicula.portada || ''),
      trailer: (this.formPelicula.trailer || '').trim(),
      generos: generosPayload,
    };

    this.guardandoPelicula = true;

    const peticion$ =
      this.modoEdicionPelicula && this.idPeliculaEditando !== null
        ? this.peliculaService.modificarPelicula(this.idPeliculaEditando, payload)
        : this.peliculaService.crearPelicula(payload);

    peticion$.subscribe({
      next: (guardada) => {
        this.guardandoPelicula = false;
        this.modalPeliculaAbierto = false;
        this.mostrarMensajeAdmin(
          this.modoEdicionPelicula
            ? `Película "${guardada.titulo}" actualizada correctamente.`
            : `Película "${guardada.titulo}" añadida a CineTown.`,
        );
        this.cargarCartelera();
      },
      error: (err) => {
        this.guardandoPelicula = false;
        this.errorModalPelicula =
          err?.error?.mensaje ||
          err?.error?.message ||
          'Error al guardar la película. Revisa los datos.';
        this.cdr.detectChanges();
      },
    });
  }

  alternarPublicacionPelicula(pelicula: PeliculaCartelera): void {
    const nuevoEstado = !pelicula.publicada;
    this.peliculaService.cambiarEstadoCartelera(pelicula.id, nuevoEstado).subscribe({
      next: () => {
        pelicula.publicada = nuevoEstado;
        this.mostrarMensajeAdmin(
          nuevoEstado
            ? `"${pelicula.titulo}" publicada en cartelera.`
            : `"${pelicula.titulo}" retirada de cartelera.`,
        );
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.errorAccesoCompras =
          err?.error?.mensaje || 'No se pudo cambiar el estado en cartelera.';
        this.cdr.detectChanges();
      },
    });
  }

  eliminarPelicula(pelicula: PeliculaCartelera): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    const confirmado = window.confirm(
      `¿Seguro que deseas eliminar la película "${pelicula.titulo}"? Esta acción no se puede deshacer.`,
    );
    if (!confirmado) {
      return;
    }

    this.errorAccesoCompras = '';
    this.peliculaService.eliminarPelicula(pelicula.id).subscribe({
      next: () => {
        this.peliculas = this.peliculas.filter((p) => p.id !== pelicula.id);
        const maxIndice = Math.max(0, this.totalFiltradas - 3);
        if (this.indiceCarrusel > maxIndice) {
          this.indiceCarrusel = maxIndice;
        }
        this.mostrarMensajeAdmin(`Película "${pelicula.titulo}" eliminada correctamente.`);
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.errorAccesoCompras =
          err?.error?.mensaje ||
          err?.error?.message ||
          'No se pudo eliminar la película (comprueba que no tenga sesiones o compras asociadas).';
        this.cdr.detectChanges();
      },
    });
  }

  // ==========================================================
  // FUNCIONALIDADES EXCLUSIVAS ADMIN: SALAS Y SESIONES
  // ==========================================================

  get peliculasPublicadas(): PeliculaCartelera[] {
    return this.peliculas.filter((p) => p.publicada);
  }

  abrirModalSesiones(peliculaPreseleccionada?: PeliculaCartelera): void {
    this.errorModalSesion = '';
    this.exitoModalSesion = '';

    if (this.salas.length === 0) {
      this.cargarSalas();
    }

    const candidatas = this.peliculasPublicadas;
    const idPeliculaInicial =
      peliculaPreseleccionada && peliculaPreseleccionada.publicada
        ? peliculaPreseleccionada.id
        : (candidatas[0]?.id ?? 0);

    this.formSesion = {
      idPelicula: idPeliculaInicial,
      idSala: this.salas[0]?.id ?? 0,
      dia: this.obtenerFechaHoyIso(),
      horaSesion: '18:00',
      precioBase: 8.5,
    };

    this.modalSesionesAbierto = true;
    this.cargarSesionesDelDiaModal();
  }

  cerrarModalSesiones(): void {
    this.modalSesionesAbierto = false;
  }

  cargarSesionesDelDiaModal(): void {
    if (!this.formSesion.dia) {
      this.sesionesDiaModal = [];
      return;
    }
    this.cargandoSesionesModal = true;
    this.sesionService.obtenerSesionesPorFecha(this.formSesion.dia).subscribe({
      next: (lista) => {
        this.sesionesDiaModal = (lista ?? []).map((s) => new SesionPelicula(s));
        this.cargandoSesionesModal = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.sesionesDiaModal = [];
        this.cargandoSesionesModal = false;
        this.cdr.detectChanges();
      },
    });
  }

  programarNuevaSesion(): void {
    this.errorModalSesion = '';
    this.exitoModalSesion = '';

    if (!this.formSesion.idPelicula) {
      this.errorModalSesion = 'Selecciona una película activa en cartelera.';
      return;
    }
    if (!this.formSesion.idSala) {
      this.errorModalSesion = 'Selecciona una sala.';
      return;
    }
    if (!this.formSesion.dia || !this.formSesion.horaSesion) {
      this.errorModalSesion = 'Indica el día y la hora de la sesión.';
      return;
    }
    if (!this.formSesion.precioBase || this.formSesion.precioBase <= 0) {
      this.errorModalSesion = 'El precio base debe ser mayor que 0 €.';
      return;
    }

    this.guardandoSesion = true;

    this.sesionService.programarSesion(this.formSesion).subscribe({
      next: (creada) => {
        this.guardandoSesion = false;
        this.exitoModalSesion = `Sesión programada el ${creada.dia} a las ${creada.horaSesion.slice(0, 5)} (Sala ${creada.sala?.numeroSala ?? ''}).`;
        this.cargarSesionesDelDiaModal();
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.guardandoSesion = false;
        this.errorModalSesion =
          err?.error?.mensaje ||
          err?.error?.message ||
          'No se pudo programar la sesión (comprueba si hay solapamiento en la sala o fecha pasada).';
        this.cdr.detectChanges();
      },
    });
  }

  eliminarSesionModal(sesion: SesionPelicula): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    const confirmado = window.confirm(
      `¿Eliminar la sesión de "${sesion.pelicula?.titulo ?? 'esta película'}" a las ${sesion.horaSesion.slice(0, 5)} en Sala ${sesion.sala?.numeroSala ?? ''}?`,
    );
    if (!confirmado) {
      return;
    }

    this.errorModalSesion = '';
    this.exitoModalSesion = '';

    this.sesionService.eliminarSesion(sesion.idSesion).subscribe({
      next: () => {
        this.exitoModalSesion = 'Sesión eliminada correctamente.';
        this.cargarSesionesDelDiaModal();
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.errorModalSesion =
          err?.error?.mensaje ||
          err?.error?.message ||
          'No se pudo eliminar la sesión (puede tener entradas ya vendidas).';
        this.cdr.detectChanges();
      },
    });
  }

  private crearFormularioPeliculaVacio(): CrearPelicula {
    return {
      titulo: '',
      sinopsis: '',
      duracion: 110,
      anio: new Date().getFullYear(),
      clasificacionEdad: 'TP',
      publicada: true,
      portada: '',
      trailer: '',
      generos: [],
    };
  }

  private obtenerFechaHoyIso(): string {
    const hoy = new Date();
    return `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`;
  }

  private mostrarMensajeAdmin(texto: string): void {
    this.mensajeExitoAdmin = texto;
    setTimeout(() => {
      if (this.mensajeExitoAdmin === texto) {
        this.mensajeExitoAdmin = '';
        this.cdr.detectChanges();
      }
    }, 4500);
  }

  private extraerUrlDirectaImagen(url: string): string {
    const limpia = (url || '').trim().replace(/^["']|["']$/g, '');
    try {
      const parsed = new URL(limpia);
      const imgUrlParam = parsed.searchParams.get('imgurl');
      if (imgUrlParam) {
        return imgUrlParam;
      }
    } catch {}
    return limpia;
  }
}
