/** Recaudacion tal y como llega en el JSON de la API. */
export interface Recaudacion {
  peliculaId: number;
  titulo: string;
  entradasVendidas: number;
  recaudacionTotal: number;
}

/** Ocupacion tal y como llega en el JSON de la API. */
export interface Ocupacion {
  sesionId: number;
  pelicula: string;
  sala: number;
  fechaHoraInicio: string;
  capacidad: number;
  entradasVendidas: number;
  porcentajeOcupacion: number;
}
