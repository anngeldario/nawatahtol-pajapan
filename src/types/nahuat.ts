export type CategoriaVocabulario =
  | 'alfabeto'
  | 'lugares'
  | 'estados'
  | 'oficios'
  | 'familia'
  | 'cuerpo'
  | 'colores'
  | 'mercado'
  | 'saludos'
  | 'aula';

export interface VocabularioItem {
  id: number;
  nahuat: string;
  espanol: string;
  fonetica: string | null;
  categoria: CategoriaVocabulario | string;
  grafia: string | null;
  audio_path: string | null;
  ejemplo_nahuat: string | null;
  ejemplo_espanol: string | null;
  clase_origen: string | null;
  created_at?: string;
}

export interface DialogoOpcion {
  nahuat: string;
  espanol: string;
  correcta: boolean;
  pista: string;
}

export interface DialogoItem {
  id: number;
  escena_slug: string;
  escena_titulo: string;
  orden: number;
  hablante: string;
  nahuat: string;
  fonetica: string | null;
  espanol: string;
  audio_path: string | null;
  opciones: DialogoOpcion[];
}

export interface AcertijoFamilia {
  id: number;
  pregunta_nahuat: string;
  pregunta_espanol: string;
  respuesta_correcta: string;
  traduccion_respuesta: string;
  distractores: string[];
}

export interface PuntajeJuego {
  id: number;
  created_at: string;
  nombre_jugador: string;
  juego: string;
  puntaje: number;
  tiempo_seg?: number | null;
}

export interface NuevoPuntajeJuego {
  nombre_jugador: string;
  juego: string;
  puntaje: number;
  tiempo_seg?: number | null;
}

export interface PalabraSugerida {
  id: number;
  created_at: string;
  nahuat: string;
  espanol: string;
  categoria: string | null;
  notas: string | null;
  autor: string | null;
  revisada: boolean;
}

export interface NuevaPalabraSugerida {
  nahuat: string;
  espanol: string;
  categoria?: string | null;
  notas?: string | null;
  autor?: string | null;
}

export interface InsertResult<T> {
  ok: boolean;
  offline: boolean;
  data?: T;
  error?: string;
}

export interface GrafiaInfo {
  grafia: string;
  nombre: string;
  regla: string;
}

export type MundoId =
  | 'alfabeto'
  | 'cuerpo'
  | 'familia'
  | 'laboratorio'
  | 'juegos'
  | 'simulador';

export type MundoTheme =
  | 'selva'
  | 'mar'
  | 'bugambilia'
  | 'maiz'
  | 'coral'
  | 'laguna';

export interface MundoConfig {
  id: MundoId;
  numero: string;
  etiqueta: string;
  titulo: string;
  descripcion: string;
  ruta: string;
  theme: MundoTheme;
}
