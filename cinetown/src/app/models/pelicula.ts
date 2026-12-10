/** Pelicula tal y como llega en el JSON de la API. */
export interface Pelicula {
  id: number;
  titulo: string;
  anio: number;
  duracion: number;
  clasificacion: string;
  sinopsis: string;
  cartelera: boolean;
  generos: string[];
}

/** Datos que se envían a la API (CrearPelicula). */
export interface CrearPelicula {
  titulo: string;
  anio: number;
  duracion: number;
  clasificacion: string;
  sinopsis?: string;
  generos: string[];
}

/** Datos que se envían a la API (EditarPelicula). */
export type EditarPelicula = CrearPelicula;

/** Datos que se envían a la API (CambiarCartelera). */
export interface CambiarCartelera {
  cartelera: boolean;
}
