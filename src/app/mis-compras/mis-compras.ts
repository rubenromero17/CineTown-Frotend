import {
  Component,
  OnInit,
  OnDestroy,
  PLATFORM_ID,
  computed,
  inject,
  signal,
} from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Router, RouterLink } from '@angular/router';
import { Subscription, catchError, finalize, forkJoin, interval, of } from 'rxjs';
import { IonHeader, IonToolbar, IonContent, IonIcon, IonSpinner } from '@ionic/angular';
import { addIcons } from 'ionicons';
import {
  logOutOutline,
  personCircleOutline,
  calendarOutline,
  timeOutline,
  ticketOutline,
  filmOutline,
  chevronDownOutline,
  chevronUpOutline,
  searchOutline,
  peopleOutline,
  cashOutline,
  addCircleOutline,
  lockClosedOutline,
  checkmarkCircleOutline,
  closeCircleOutline,
} from 'ionicons/icons';
import { AuthService } from '../servicios/auth.service';

export interface GrupoSesionCompras {
  clave: string;
  idSesion: number | null;
  numeroSala: number;
  tituloPelicula: string;
  portada: string;
  dia: string;
  horaSesion: string;
  finSesion: string;
  capacidadSala: number;
  asientosDisponibles: number | null;
  entradasVendidas: number;
  entradasCanceladas: number;
  totalRecaudado: number;
  comprasActivasCount: number;
  compras: any[];
  expirada?: boolean;
}

@Component({
  selector: 'app-mis-compras',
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
  templateUrl: './mis-compras.html',
  styleUrl: './mis-compras.css',
})
export class MisComprasComponent implements OnInit, OnDestroy {
  private http = inject(HttpClient);
  private platformId = inject(PLATFORM_ID);
  private router = inject(Router);
  authService = inject(AuthService);

  private readonly apiComprasUrl = 'http://localhost:8083/api/v1/compras';
  private readonly apiPeliculasUrl = 'http://localhost:8083/api/v1/peliculas';
  private readonly apiSesionesUrl = 'http://localhost:8083/api/v1/sesiones';

  private suscripcionReloj: Subscription | null = null;

  logOutOutline = logOutOutline;
  personCircleOutline = personCircleOutline;
  calendarOutline = calendarOutline;
  timeOutline = timeOutline;
  ticketOutline = ticketOutline;
  filmOutline = filmOutline;
  chevronDownOutline = chevronDownOutline;
  chevronUpOutline = chevronUpOutline;
  searchOutline = searchOutline;
  peopleOutline = peopleOutline;
  cashOutline = cashOutline;
  addCircleOutline = addCircleOutline;
  lockClosedOutline = lockClosedOutline;
  checkmarkCircleOutline = checkmarkCircleOutline;
  closeCircleOutline = closeCircleOutline;

  ahora = signal<Date>(new Date());
  compras = signal<any[]>([]);
  gruposSesiones = signal<GrupoSesionCompras[]>([]);
  sesionesExpandidas = signal<Set<string>>(new Set());

  filtroTexto = signal('');
  filtroEstadoSesion = signal<'todas' | 'con-ventas' | 'sin-ventas'>('todas');

  cargando = signal(true);
  mensajeError = signal('');
  mensajeOk = signal('');
  cancelandoCodigo = signal<string | null>(null);

  comprasVisibles = computed(() => {
    const referenciaAhora = this.ahora();
    return this.compras().map((compra) => {
      const expirada = this.esSesionExpirada(
        compra.dia,
        compra.horaSesion,
        compra.finSesion,
        referenciaAhora,
      );
      const cancelada = (compra.estado || '').toLowerCase() === 'cancelada';
      const asistida = !cancelada && expirada;

      return {
        ...compra,
        expirada,
        cancelada,
        asistida,
      };
    });
  });

  comprasActivas = computed(() =>
    this.comprasVisibles()
      .filter((c) => !c.cancelada && !c.expirada)
      .sort((a, b) => {
        const cmpDia = String(a.dia || '').localeCompare(String(b.dia || ''));
        if (cmpDia !== 0) return cmpDia;
        return String(a.horaSesion || '').localeCompare(String(b.horaSesion || ''));
      }),
  );

  comprasPasadasOCanceladas = computed(() =>
    this.comprasVisibles()
      .filter((c) => c.cancelada || c.expirada)
      .sort((a, b) => {
        const cmpDia = String(b.dia || '').localeCompare(String(a.dia || ''));
        if (cmpDia !== 0) return cmpDia;
        return String(b.horaSesion || '').localeCompare(String(a.horaSesion || ''));
      }),
  );

  sesionesFiltradas = computed(() => {
    const texto = this.filtroTexto().trim().toLowerCase();
    const estadoFiltro = this.filtroEstadoSesion();
    const referenciaAhora = this.ahora();

    return this.gruposSesiones()
      .map((grupo) => ({
        ...grupo,
        expirada: this.esSesionExpirada(
          grupo.dia,
          grupo.horaSesion,
          grupo.finSesion,
          referenciaAhora,
        ),
      }))
      .filter((grupo) => {
        if (estadoFiltro === 'con-ventas' && grupo.entradasVendidas === 0) {
          return false;
        }
        if (estadoFiltro === 'sin-ventas' && grupo.entradasVendidas > 0) {
          return false;
        }
        if (!texto) {
          return true;
        }

        const coincideCabecera =
          grupo.tituloPelicula.toLowerCase().includes(texto) ||
          `sala ${grupo.numeroSala}`.includes(texto) ||
          grupo.dia.toLowerCase().includes(texto) ||
          grupo.horaSesion.toLowerCase().includes(texto);

        const coincideComprador =
          !grupo.expirada &&
          grupo.compras.some(
            (c) =>
              (c.email && c.email.toLowerCase().includes(texto)) ||
              (c.codigo && c.codigo.toLowerCase().includes(texto)),
          );

        return coincideCabecera || coincideComprador;
      });
  });

  totalEntradasVendidasGlobal = computed(() =>
    this.gruposSesiones().reduce((acc, g) => acc + g.entradasVendidas, 0),
  );

  totalRecaudadoGlobal = computed(() =>
    this.gruposSesiones().reduce((acc, g) => acc + g.totalRecaudado, 0),
  );

  constructor() {
    addIcons({
      logOutOutline,
      personCircleOutline,
      calendarOutline,
      timeOutline,
      ticketOutline,
      filmOutline,
      chevronDownOutline,
      chevronUpOutline,
      searchOutline,
      peopleOutline,
      cashOutline,
      addCircleOutline,
      lockClosedOutline,
      checkmarkCircleOutline,
      closeCircleOutline,
    });
  }

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.cargarCompras();
      this.suscripcionReloj = interval(30000).subscribe(() => {
        this.ahora.set(new Date());
      });
    }
  }

  ngOnDestroy(): void {
    this.suscripcionReloj?.unsubscribe();
  }

  private crearCabecerasAuth(): HttpHeaders {
    const token = this.authService.obtenerToken();
    return token ? new HttpHeaders({ Authorization: `Bearer ${token}` }) : new HttpHeaders();
  }

  cargarCompras(): void {
    this.cargando.set(true);
    this.mensajeError.set('');
    this.ahora.set(new Date());

    const esTaquillaOAdmin = this.authService.esTaquillaOAdmin();

    forkJoin({
      comprasResp: this.http
        .get<any>(`${this.apiComprasUrl}?size=500`, { headers: this.crearCabecerasAuth() })
        .pipe(catchError(() => of([]))),
      peliculasResp: this.http
        .get<any>(`${this.apiPeliculasUrl}?size=100`)
        .pipe(catchError(() => of([]))),
      sesionesResp: this.http
        .get<any>(`${this.apiSesionesUrl}?size=200`)
        .pipe(catchError(() => of([]))),
    })
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe({
        next: ({ comprasResp, peliculasResp, sesionesResp }) => {
          const listaCompras = Array.isArray(comprasResp)
            ? comprasResp
            : (comprasResp?.content ?? []);

          const listaPeliculas = Array.isArray(peliculasResp)
            ? peliculasResp
            : (peliculasResp?.content ?? []);

          const listaSesiones = Array.isArray(sesionesResp)
            ? sesionesResp
            : (sesionesResp?.content ?? []);

          const mapaPortadas = new Map<string, string>();
          for (const peli of listaPeliculas) {
            if (peli?.titulo && peli?.portada) {
              mapaPortadas.set(peli.titulo.trim().toLowerCase(), peli.portada);
            }
          }

          const mapaSesionesInfo = new Map<number, any>();
          for (const s of listaSesiones) {
            const id = s.idSesion ?? s.id;
            if (id != null) {
              mapaSesionesInfo.set(Number(id), s);
            }
          }

          const comprasEnriquecidas = listaCompras.map((compra: any) => {
            const claveTitulo = (compra.tituloPelicula || '').trim().toLowerCase();
            const sesionAsociada =
              compra.idSesion != null ? mapaSesionesInfo.get(Number(compra.idSesion)) : null;
            const portada =
              compra.portada ||
              compra.portadaPelicula ||
              sesionAsociada?.pelicula?.portada ||
              mapaPortadas.get(claveTitulo) ||
              '';
            const finSesion = compra.finSesion || sesionAsociada?.finSesion || '';
            return { ...compra, portada, finSesion };
          });

          this.compras.set(comprasEnriquecidas);

          if (esTaquillaOAdmin) {
            const grupos = this.construirGruposPorSesion(
              listaSesiones,
              comprasEnriquecidas,
              mapaPortadas,
            );
            this.gruposSesiones.set(grupos);
            if (grupos.length === 0) {
              this.mensajeError.set('No hay sesiones ni compras registradas todavía.');
            }
          } else if (comprasEnriquecidas.length === 0) {
            this.mensajeError.set('Todavía no tienes compras registradas.');
          }
        },
        error: (err) => {
          this.compras.set([]);
          this.gruposSesiones.set([]);
          this.mensajeError.set(
            err.error?.detail || err.error?.mensaje || 'No se pudieron cargar los datos.',
          );
        },
      });
  }

  private construirGruposPorSesion(
    listaSesiones: any[],
    listaCompras: any[],
    mapaPortadas: Map<string, string>,
  ): GrupoSesionCompras[] {
    const mapaGrupos = new Map<string, GrupoSesionCompras>();

    for (const s of listaSesiones) {
      const idSesion = s.idSesion ?? s.id ?? null;
      const titulo = s.pelicula?.titulo || s.tituloPelicula || 'Película CineTown';
      const numeroSala = s.sala?.numeroSala ?? s.numeroSala ?? 1;
      const dia = s.dia || '';
      const hora = this.formatearHora(s.horaSesion);
      const fin = s.finSesion ? this.formatearHora(s.finSesion) : '';
      const clave = idSesion != null ? `sesion-${idSesion}` : `${titulo}-${dia}-${hora}-${numeroSala}`;
      const portada =
        s.pelicula?.portada || mapaPortadas.get(titulo.trim().toLowerCase()) || '';
      const capacidad = s.sala?.capacidad ?? s.capacidadSala ?? 100;
      const disponibles =
        s.asientosDisponibles ?? s.asientosDisponible ?? s.asientosLibres ?? null;

      mapaGrupos.set(clave, {
        clave,
        idSesion,
        numeroSala,
        tituloPelicula: titulo,
        portada,
        dia,
        horaSesion: hora,
        finSesion: fin,
        capacidadSala: capacidad,
        asientosDisponibles: disponibles,
        entradasVendidas: 0,
        entradasCanceladas: 0,
        totalRecaudado: 0,
        comprasActivasCount: 0,
        compras: [],
      });
    }

    for (const compra of listaCompras) {
      const idSesion = compra.idSesion ?? null;
      const titulo = compra.tituloPelicula || 'Película CineTown';
      const numeroSala = compra.numeroSala ?? 1;
      const dia = compra.dia || '';
      const hora = this.formatearHora(compra.horaSesion);
      const fin = compra.finSesion ? this.formatearHora(compra.finSesion) : '';
      const clave = idSesion != null ? `sesion-${idSesion}` : `${titulo}-${dia}-${hora}-${numeroSala}`;

      if (!mapaGrupos.has(clave)) {
        mapaGrupos.set(clave, {
          clave,
          idSesion,
          numeroSala,
          tituloPelicula: titulo,
          portada: compra.portada || mapaPortadas.get(titulo.trim().toLowerCase()) || '',
          dia,
          horaSesion: hora,
          finSesion: fin,
          capacidadSala: 100,
          asientosDisponibles: null,
          entradasVendidas: 0,
          entradasCanceladas: 0,
          totalRecaudado: 0,
          comprasActivasCount: 0,
          compras: [],
        });
      }

      const grupo = mapaGrupos.get(clave)!;
      if (!grupo.finSesion && fin) {
        grupo.finSesion = fin;
      }
      grupo.compras.push(compra);

      const estado = (compra.estado || '').toLowerCase();
      if (estado === 'comprada') {
        grupo.entradasVendidas += Number(compra.cantidad || 0);
        grupo.totalRecaudado = Math.round((grupo.totalRecaudado + Number(compra.total || 0)) * 100) / 100;
        grupo.comprasActivasCount++;
      } else if (estado === 'cancelada') {
        grupo.entradasCanceladas += Number(compra.cantidad || 0);
      }
    }

    const resultado = Array.from(mapaGrupos.values());
    for (const g of resultado) {
      g.compras.sort((a, b) => String(b.fechaCompra || '').localeCompare(String(a.fechaCompra || '')));
    }

    resultado.sort((a, b) => {
      const cmpDia = a.dia.localeCompare(b.dia);
      if (cmpDia !== 0) return cmpDia;
      const cmpHora = a.horaSesion.localeCompare(b.horaSesion);
      if (cmpHora !== 0) return cmpHora;
      return a.numeroSala - b.numeroSala;
    });

    return resultado;
  }

  esSesionExpirada(
    dia?: string,
    horaInicio?: string,
    horaFin?: string,
    referencia: Date = new Date(),
  ): boolean {
    if (!dia || !dia.includes('-')) {
      return false;
    }

    const partesFecha = dia.split('-').map(Number);
    if (partesFecha.length < 3 || partesFecha.some(isNaN)) {
      return false;
    }

    const [anio, mes, diaNum] = partesFecha;
    const horaObjetivo = horaFin || horaInicio || '23:59:59';
    const [horas = 23, minutos = 59, segundos = 0] = horaObjetivo.split(':').map(Number);

    const fechaLimite = new Date(anio, mes - 1, diaNum, horas, minutos, segundos);

    if (horaFin && horaInicio && horaInicio.includes(':')) {
      const [hIni = 0, mIni = 0] = horaInicio.split(':').map(Number);
      if (horas < hIni || (horas === hIni && minutos < mIni)) {
        fechaLimite.setDate(fechaLimite.getDate() + 1);
      }
    }

    return referencia.getTime() >= fechaLimite.getTime();
  }

  toggleSesion(grupo: GrupoSesionCompras): void {
    if (grupo.expirada) {
      return;
    }

    const actual = new Set(this.sesionesExpandidas());
    if (actual.has(grupo.clave)) {
      actual.delete(grupo.clave);
    } else {
      actual.add(grupo.clave);
    }
    this.sesionesExpandidas.set(actual);
  }

  estaExpandida(clave: string): boolean {
    return this.sesionesExpandidas().has(clave);
  }

  irAVenderSesion(grupo: GrupoSesionCompras, evento: Event): void {
    evento.stopPropagation();
    if (grupo.expirada || !grupo.idSesion) {
      return;
    }
    this.router.navigate(['/comprar', grupo.idSesion]);
  }

  cancelarCompra(compra: any, evento?: Event): void {
    evento?.stopPropagation();
    if (compra.expirada) {
      return;
    }

    const codigo = compra.codigo;
    this.cancelandoCodigo.set(codigo);
    this.mensajeError.set('');
    this.mensajeOk.set('');

    this.http
      .patch<any>(
        `${this.apiComprasUrl}/${codigo}/cancelar`,
        {},
        { headers: this.crearCabecerasAuth() },
      )
      .pipe(finalize(() => this.cancelandoCodigo.set(null)))
      .subscribe({
        next: () => {
          this.mensajeOk.set(`Compra ${codigo} cancelada correctamente.`);
          this.cargarCompras();
        },
        error: (err) => {
          this.mensajeError.set(
            err.error?.detail || err.error?.mensaje || 'No se pudo cancelar la compra.',
          );
        },
      });
  }

  formatearHora(hora?: string): string {
    return hora ? hora.slice(0, 5) : '--:--';
  }

  onErrorImagen(evento: Event): void {
    const imagen = evento.target as HTMLImageElement;
    imagen.src =
      'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="300" height="450" viewBox="0 0 300 450"><rect width="300" height="450" fill="%231e2d40"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="%23f5c518" font-family="sans-serif" font-size="22" font-weight="bold">CINETOWN</text></svg>';
  }

  irACuenta(): void {
    if (this.authService.estaAutenticado()) {
      this.authService.cerrarSesion();
    } else {
      this.router.navigate(['/login']);
    }
  }
}
