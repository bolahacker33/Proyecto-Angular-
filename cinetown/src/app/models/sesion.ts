/** Sesion tal y como llega en el JSON de la API. */
export interface Sesion {
  id: number;
  pelicula: string;
  sala: number;
  capacidad: number;
  precioBase: number;
  precioDia: number;
  fechaHoraInicio: string;
  fechaHoraFin: string;
  asientosLibres: number;
}

/** Datos que se envían a la API (CrearSesion). */
export interface CrearSesion {
  peliculaId: number;
  salaId: number;
  fechaHoraInicio: string;
  precioBase: number;
}
