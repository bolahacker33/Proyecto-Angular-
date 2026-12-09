/** Compra tal y como la devuelve la API. */
export interface Compra {
  codigo: string;
  sesionId: number;
  pelicula: string;
  sala: number;
  fechaHoraInicio: string;
  numEntradas: number;
  precioTotal: number;
  estado: string;
  parkingUsado: boolean;
  fechaCompra: string;
  username: string | null;
  /** Butacas concretas de la compra (A1, A2…). Vacío en compras antiguas. */
  butacas?: string[];
}

/** Datos que se envían para crear una compra. */
export interface CrearCompra {
  sesionId: number;
  numEntradas: number;
  parkingUsado?: boolean;
  /** Butacas elegidas en el mapa; tiene que haber tantas como entradas. */
  butacas?: string[];
}
