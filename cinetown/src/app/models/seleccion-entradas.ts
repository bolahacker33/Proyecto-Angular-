import { CrearCompra } from './compra';
import { Sesion } from './sesion';
import { ordenarButacas } from '../utils/butacas';
import { calcularTotal, precioEntrada } from '../utils/precios';

/** Entradas que el usuario va a comprar para una sesión, con sus butacas. */
export class SeleccionEntradas {
  /** Máximo de entradas por compra (RN-05). */
  static readonly MAXIMO = 10;

  private _numEntradas = 1;
  private _butacas: string[] = [];

  constructor(private sesion: Sesion) {}

  /** Si hay butacas elegidas, las entradas son tantas como butacas. */
  get numEntradas(): number {
    return this._butacas.length > 0 ? this._butacas.length : this._numEntradas;
  }

  /** Mantiene el número de entradas entre 1 y 10. */
  set numEntradas(valor: number) {
    this._numEntradas = Math.min(SeleccionEntradas.MAXIMO, Math.max(1, valor));
  }

  /** Butacas elegidas, ordenadas por fila y número. */
  get butacas(): string[] {
    return ordenarButacas(this._butacas);
  }

  /** Añade o quita una butaca. Devuelve false si ya se ha llegado al máximo. */
  alternarButaca(butaca: string): boolean {
    if (this._butacas.includes(butaca)) {
      this._butacas = this._butacas.filter((b) => b !== butaca);
      return true;
    }
    if (this._butacas.length >= SeleccionEntradas.MAXIMO) return false;
    this._butacas = [...this._butacas, butaca];
    return true;
  }

  /** Quita las butacas que otra persona acaba de ocupar y devuelve cuáles eran. */
  quitarOcupadas(ocupadas: string[]): string[] {
    const perdidas = this._butacas.filter((b) => ocupadas.includes(b));
    this._butacas = this._butacas.filter((b) => !ocupadas.includes(b));
    return perdidas;
  }

  precioUnitario(): number {
    return precioEntrada(this.sesion.precioBase, this.sesion.fechaHoraInicio);
  }

  total(): number {
    return calcularTotal(this.precioUnitario(), this.numEntradas);
  }

  toCrearCompra(parkingUsado = false): CrearCompra {
    const compra: CrearCompra = { sesionId: this.sesion.id, numEntradas: this.numEntradas, parkingUsado };
    if (this._butacas.length > 0) compra.butacas = this.butacas;
    return compra;
  }
}
