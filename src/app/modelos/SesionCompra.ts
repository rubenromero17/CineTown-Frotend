import { SesionBase } from './SesionBase';

export class SesionCompra extends SesionBase {
  tarifaAplicada?: string;
  capacidadSala?: number;
  asientosLibres?: number;
  asientosDisponibles?: number;
  asientosDisponible?: number;

  constructor(datos: Partial<SesionCompra> = {}) {
    super(datos);
    this.tarifaAplicada = datos.tarifaAplicada;
    this.capacidadSala = datos.capacidadSala;
    this.asientosLibres = datos.asientosLibres;
    this.asientosDisponibles = datos.asientosDisponibles;
    this.asientosDisponible = datos.asientosDisponible;
  }

  override obtenerDescripcionTarifa(): string {
    if (this.tarifaAplicada) {
      return this.tarifaAplicada;
    }
    return this.tieneDescuento()
      ? `Promoción aplicada (${this.precioAplicado.toFixed(2)} €)`
      : `Entrada estándar (${this.precioAplicado.toFixed(2)} €)`;
  }
}
