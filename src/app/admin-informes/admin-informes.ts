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
  barChartOutline,
  cashOutline,
  ticketOutline,
  receiptOutline,
  trendingUpOutline,
  downloadOutline,
  refreshOutline,
  alertCircleOutline,
  filmOutline,
  calendarOutline,
  searchOutline,
  closeCircleOutline,
} from 'ionicons/icons';
import { AuthService } from '../servicios/auth.service';
import { InformeService, VentaRegistroInforme } from '../servicios/informe-service';

export interface ResumenPeliculaInforme {
  titulo: string;
  compras: number;
  entradas: number;
  recaudacion: number;
  porcentaje: number;
}

export interface ResumenDiaInforme {
  fecha: string;
  compras: number;
  entradas: number;
  recaudacion: number;
}

@Component({
  selector: 'app-admin-informes',
  templateUrl: './admin-informes.html',
  styleUrl: './admin-informes.css',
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
export class AdminInformes implements OnInit {
  private informeService = inject(InformeService);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);
  private platformId = inject(PLATFORM_ID);
  authService = inject(AuthService);

  personCircleOutline = personCircleOutline;
  logOutOutline = logOutOutline;
  barChartOutline = barChartOutline;
  cashOutline = cashOutline;
  ticketOutline = ticketOutline;
  receiptOutline = receiptOutline;
  trendingUpOutline = trendingUpOutline;
  downloadOutline = downloadOutline;
  refreshOutline = refreshOutline;
  alertCircleOutline = alertCircleOutline;
  filmOutline = filmOutline;
  calendarOutline = calendarOutline;
  searchOutline = searchOutline;
  closeCircleOutline = closeCircleOutline;

  ventas: VentaRegistroInforme[] = [];

  fechaDesde = '';
  fechaHasta = '';
  peliculaFiltro = 'todas';
  busquedaCliente = '';
  rangoActivo: 'hoy' | '7dias' | 'mes' | 'todo' = 'todo';

  cargando = true;
  errorCarga = '';

  constructor() {
    addIcons({
      personCircleOutline,
      logOutOutline,
      barChartOutline,
      cashOutline,
      ticketOutline,
      receiptOutline,
      trendingUpOutline,
      downloadOutline,
      refreshOutline,
      alertCircleOutline,
      filmOutline,
      calendarOutline,
      searchOutline,
      closeCircleOutline,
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

    this.cargarInformes();
  }

  cargarInformes(): void {
    this.cargando = true;
    this.errorCarga = '';
    this.cdr.detectChanges();

    this.informeService.obtenerVentasParaInforme().subscribe({
      next: (datos) => {
        this.ventas = (datos ?? []).sort((a, b) => b.idCompra - a.idCompra);
        this.cargando = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.errorCarga =
          err?.error?.mensaje ||
          err?.error?.message ||
          'No se pudieron cargar los datos de recaudación e informes.';
        this.cargando = false;
        this.cdr.detectChanges();
      },
    });
  }

  aplicarRangoRapido(rango: 'hoy' | '7dias' | 'mes' | 'todo'): void {
    this.rangoActivo = rango;
    const hoy = new Date();
    const hoyIso = this.formatearFechaIso(hoy);

    if (rango === 'todo') {
      this.fechaDesde = '';
      this.fechaHasta = '';
      return;
    }

    if (rango === 'hoy') {
      this.fechaDesde = hoyIso;
      this.fechaHasta = hoyIso;
      return;
    }

    if (rango === '7dias') {
      const hace7 = new Date(hoy);
      hace7.setDate(hoy.getDate() - 6);
      this.fechaDesde = this.formatearFechaIso(hace7);
      this.fechaHasta = hoyIso;
      return;
    }

    if (rango === 'mes') {
      const inicioMes = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
      this.fechaDesde = this.formatearFechaIso(inicioMes);
      this.fechaHasta = hoyIso;
    }
  }

  alCambiarFechaManual(): void {
    this.rangoActivo = 'todo';
  }

  limpiarFiltros(): void {
    this.fechaDesde = '';
    this.fechaHasta = '';
    this.peliculaFiltro = 'todas';
    this.busquedaCliente = '';
    this.rangoActivo = 'todo';
  }

  get peliculasDisponibles(): string[] {
    const titulos = new Set<string>();
    for (const v of this.ventas) {
      if (v.peliculaTitulo) {
        titulos.add(v.peliculaTitulo);
      }
    }
    return Array.from(titulos).sort((a, b) => a.localeCompare(b));
  }

  get ventasFiltradas(): VentaRegistroInforme[] {
    const texto = this.busquedaCliente.trim().toLowerCase();

    return this.ventas.filter((v) => {
      if (this.fechaDesde && v.fecha < this.fechaDesde) {
        return false;
      }
      if (this.fechaHasta && v.fecha > this.fechaHasta) {
        return false;
      }
      if (this.peliculaFiltro !== 'todas' && v.peliculaTitulo !== this.peliculaFiltro) {
        return false;
      }
      if (
        texto &&
        !v.clienteEmail.toLowerCase().includes(texto) &&
        !v.clienteNombre.toLowerCase().includes(texto) &&
        !String(v.idCompra).includes(texto)
      ) {
        return false;
      }
      return true;
    });
  }

  get totalRecaudacion(): number {
    return this.ventasFiltradas.reduce((acc, v) => acc + v.total, 0);
  }

  get totalEntradas(): number {
    return this.ventasFiltradas.reduce((acc, v) => acc + v.cantidadEntradas, 0);
  }

  get totalOperaciones(): number {
    return this.ventasFiltradas.length;
  }

  get ticketMedio(): number {
    return this.totalOperaciones > 0 ? this.totalRecaudacion / this.totalOperaciones : 0;
  }

  get resumenPorPelicula(): ResumenPeliculaInforme[] {
    const mapa = new Map<string, { compras: number; entradas: number; recaudacion: number }>();

    for (const v of this.ventasFiltradas) {
      const actual = mapa.get(v.peliculaTitulo) ?? {
        compras: 0,
        entradas: 0,
        recaudacion: 0,
      };
      actual.compras += 1;
      actual.entradas += v.cantidadEntradas;
      actual.recaudacion += v.total;
      mapa.set(v.peliculaTitulo, actual);
    }

    const totalGlobal = this.totalRecaudacion;
    const resultado: ResumenPeliculaInforme[] = [];

    mapa.forEach((datos, titulo) => {
      resultado.push({
        titulo,
        compras: datos.compras,
        entradas: datos.entradas,
        recaudacion: datos.recaudacion,
        porcentaje: totalGlobal > 0 ? (datos.recaudacion / totalGlobal) * 100 : 0,
      });
    });

    return resultado.sort((a, b) => b.recaudacion - a.recaudacion);
  }

  get resumenPorDia(): ResumenDiaInforme[] {
    const mapa = new Map<string, { compras: number; entradas: number; recaudacion: number }>();

    for (const v of this.ventasFiltradas) {
      const actual = mapa.get(v.fecha) ?? { compras: 0, entradas: 0, recaudacion: 0 };
      actual.compras += 1;
      actual.entradas += v.cantidadEntradas;
      actual.recaudacion += v.total;
      mapa.set(v.fecha, actual);
    }

    const lista: ResumenDiaInforme[] = [];
    mapa.forEach((datos, fecha) => {
      lista.push({
        fecha,
        compras: datos.compras,
        entradas: datos.entradas,
        recaudacion: datos.recaudacion,
      });
    });

    return lista.sort((a, b) => b.fecha.localeCompare(a.fecha));
  }

  exportarCsv(): void {
    if (!isPlatformBrowser(this.platformId) || this.ventasFiltradas.length === 0) {
      return;
    }

    const cabecera = [
      'ID Compra',
      'Fecha',
      'Hora',
      'Cliente',
      'Email',
      'Pelicula',
      'Sala',
      'Sesion',
      'Entradas',
      'Total EUR',
    ];

    const filas = this.ventasFiltradas.map((v) => [
      v.idCompra,
      v.fecha,
      v.horaCompra,
      `"${v.clienteNombre.replace(/"/g, '""')}"`,
      `"${v.clienteEmail.replace(/"/g, '""')}"`,
      `"${v.peliculaTitulo.replace(/"/g, '""')}"`,
      v.salaNumero,
      `${v.sesionFecha} ${v.sesionHora}`.trim(),
      v.cantidadEntradas,
      v.total.toFixed(2),
    ]);

    const contenido =
      '\uFEFF' + [cabecera.join(';'), ...filas.map((f) => f.join(';'))].join('\n');
    const blob = new Blob([contenido], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);

    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = `informe-cinetown-${this.formatearFechaIso(new Date())}.csv`;
    enlace.click();
    URL.revokeObjectURL(url);
  }

  irACuenta(): void {
    if (this.authService.estaAutenticado()) {
      this.authService.cerrarSesion();
    } else {
      this.router.navigate(['/login']);
    }
  }

  private formatearFechaIso(fecha: Date): string {
    return `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}-${String(fecha.getDate()).padStart(2, '0')}`;
  }
}
