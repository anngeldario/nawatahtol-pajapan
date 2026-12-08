import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import {
  FALLBACK_ACERTIJOS_FAMILIA,
  FALLBACK_DIALOGOS,
  FALLBACK_PUNTAJES_JUEGOS,
  FALLBACK_VOCABULARIO,
} from '../data/fallbackData';
import type {
  AcertijoFamilia,
  DialogoItem,
  InsertResult,
  NuevaPalabraSugerida,
  NuevoPuntajeJuego,
  PalabraSugerida,
  PuntajeJuego,
  VocabularioItem,
} from '../types/nahuat';

const RAW_SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const SUPABASE_ANON_KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? '';

function normalizeSupabaseUrl(rawUrl?: string): string {
  if (!rawUrl) return '';
  return rawUrl
    .trim()
    .replace(/\/+$/, '')
    .replace(/\/rest\/v1$/i, '');
}

export const SUPABASE_URL = normalizeSupabaseUrl(RAW_SUPABASE_URL);
export const AUDIO_BUCKET = 'audios';
export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

const OFFLINE_SCORES_KEY = 'nawatahtol_puntajes_offline';
const OFFLINE_SUGGESTIONS_KEY = 'nawatahtol_sugerencias_offline';

function readLocalList<T>(key: string): T[] {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function writeLocalList<T>(key: string, items: T[]): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(items));
  } catch {
    // Ignorar errores de cuota o modo privado
  }
}

export function getAudioUrl(audioPath: string | null | undefined): string | null {
  if (!audioPath) return null;
  const trimmed = audioPath.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;

  const cleanPath = trimmed.replace(/^\/+/, '');
  if (supabase) {
    const { data } = supabase.storage.from(AUDIO_BUCKET).getPublicUrl(cleanPath);
    if (data?.publicUrl) return data.publicUrl;
  }

  if (SUPABASE_URL) {
    return `${SUPABASE_URL}/storage/v1/object/public/${AUDIO_BUCKET}/${cleanPath}`;
  }

  return null;
}

export interface VocabularioFilters {
  categoria?: string;
  grafia?: string;
  search?: string;
}

function filterVocabularioLocal(
  items: VocabularioItem[],
  filters?: VocabularioFilters,
): VocabularioItem[] {
  if (!filters) return items;
  const cat = filters.categoria?.trim().toLowerCase();
  const grafia = filters.grafia?.trim().toUpperCase();
  const q = filters.search?.trim().toLowerCase();

  return items.filter((item) => {
    if (cat && cat !== 'todos' && item.categoria.toLowerCase() !== cat) return false;
    if (grafia && (item.grafia ?? '').toUpperCase() !== grafia) return false;
    if (q) {
      const matchNahuat = item.nahuat.toLowerCase().includes(q);
      const matchEspanol = item.espanol.toLowerCase().includes(q);
      const matchFonetica = (item.fonetica ?? '').toLowerCase().includes(q);
      if (!matchNahuat && !matchEspanol && !matchFonetica) return false;
    }
    return true;
  });
}

export async function getVocabulario(filters?: VocabularioFilters): Promise<VocabularioItem[]> {
  if (!supabase) {
    return filterVocabularioLocal(FALLBACK_VOCABULARIO, filters);
  }

  try {
    let query = supabase.from('vocabulario').select('*').order('id', { ascending: true });

    if (filters?.categoria && filters.categoria.toLowerCase() !== 'todos') {
      query = query.eq('categoria', filters.categoria);
    }
    if (filters?.grafia) {
      query = query.eq('grafia', filters.grafia.toUpperCase());
    }

    const { data, error } = await query;
    if (error || !data || data.length === 0) {
      return filterVocabularioLocal(FALLBACK_VOCABULARIO, filters);
    }

    const rows = data as VocabularioItem[];
    return filters?.search ? filterVocabularioLocal(rows, { search: filters.search }) : rows;
  } catch {
    return filterVocabularioLocal(FALLBACK_VOCABULARIO, filters);
  }
}

export async function getDialogos(escenaSlug?: string): Promise<DialogoItem[]> {
  const localFiltered = escenaSlug
    ? FALLBACK_DIALOGOS.filter((d) => d.escena_slug === escenaSlug)
    : FALLBACK_DIALOGOS;

  if (!supabase) return localFiltered;

  try {
    let query = supabase.from('dialogos').select('*').order('orden', { ascending: true });
    if (escenaSlug) {
      query = query.eq('escena_slug', escenaSlug);
    }
    const { data, error } = await query;
    if (error || !data || data.length === 0) {
      return localFiltered;
    }
    return data as DialogoItem[];
  } catch {
    return localFiltered;
  }
}

export async function getAcertijosFamilia(): Promise<AcertijoFamilia[]> {
  if (!supabase) return FALLBACK_ACERTIJOS_FAMILIA;

  try {
    const { data, error } = await supabase
      .from('acertijos_familia')
      .select('*')
      .order('id', { ascending: true });

    if (error || !data || data.length === 0) {
      return FALLBACK_ACERTIJOS_FAMILIA;
    }
    return data as AcertijoFamilia[];
  } catch {
    return FALLBACK_ACERTIJOS_FAMILIA;
  }
}

export async function getPuntajesJuegos(juego?: string, limit = 10): Promise<PuntajeJuego[]> {
  const localSaved = readLocalList<PuntajeJuego>(OFFLINE_SCORES_KEY);
  const fallbackCombined = [...localSaved, ...FALLBACK_PUNTAJES_JUEGOS]
    .filter((item) => !juego || item.juego === juego)
    .sort((a, b) => b.puntaje - a.puntaje)
    .slice(0, limit);

  if (!supabase) return fallbackCombined;

  try {
    let query = supabase
      .from('puntajes_juegos')
      .select('*')
      .order('puntaje', { ascending: false })
      .limit(limit);

    if (juego) {
      query = query.eq('juego', juego);
    }

    const { data, error } = await query;
    if (error || !data) {
      return fallbackCombined;
    }

    const remote = data as PuntajeJuego[];
    if (remote.length === 0 && localSaved.length > 0) {
      return fallbackCombined;
    }
    return remote;
  } catch {
    return fallbackCombined;
  }
}

export async function insertarPuntajeJuego(
  nuevo: NuevoPuntajeJuego,
): Promise<InsertResult<PuntajeJuego>> {
  const payload: NuevoPuntajeJuego = {
    nombre_jugador: nuevo.nombre_jugador.trim() || 'Estudiante',
    juego: nuevo.juego,
    puntaje: Math.max(0, Math.round(nuevo.puntaje)),
    tiempo_seg: nuevo.tiempo_seg ?? null,
  };

  const localRecord: PuntajeJuego = {
    id: Date.now(),
    created_at: new Date().toISOString(),
    ...payload,
  };

  if (!supabase) {
    const current = readLocalList<PuntajeJuego>(OFFLINE_SCORES_KEY);
    writeLocalList(OFFLINE_SCORES_KEY, [localRecord, ...current].slice(0, 30));
    return { ok: true, offline: true, data: localRecord };
  }

  try {
    const { error } = await supabase.from('puntajes_juegos').insert(payload);
    if (error) {
      const current = readLocalList<PuntajeJuego>(OFFLINE_SCORES_KEY);
      writeLocalList(OFFLINE_SCORES_KEY, [localRecord, ...current].slice(0, 30));
      return { ok: true, offline: true, data: localRecord, error: error.message };
    }
    return { ok: true, offline: false, data: localRecord };
  } catch (err) {
    const current = readLocalList<PuntajeJuego>(OFFLINE_SCORES_KEY);
    writeLocalList(OFFLINE_SCORES_KEY, [localRecord, ...current].slice(0, 30));
    return {
      ok: true,
      offline: true,
      data: localRecord,
      error: err instanceof Error ? err.message : 'Error de red',
    };
  }
}

function sortByCreatedAtDesc<T extends { created_at?: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const timeA = a.created_at ? Date.parse(a.created_at) : 0;
    const timeB = b.created_at ? Date.parse(b.created_at) : 0;
    return (Number.isNaN(timeB) ? 0 : timeB) - (Number.isNaN(timeA) ? 0 : timeA);
  });
}

export async function getPalabrasSugeridas(limit = 30): Promise<PalabraSugerida[]> {
  const localSorted = sortByCreatedAtDesc(readLocalList<PalabraSugerida>(OFFLINE_SUGGESTIONS_KEY));

  if (!supabase) {
    return localSorted.slice(0, limit);
  }

  try {
    const { data, error } = await supabase
      .from('palabras_sugeridas')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error || !data) {
      return localSorted.slice(0, limit);
    }

    const remote = data as PalabraSugerida[];
    const seen = new Set(
      remote.map(
        (item) => `${item.nahuat.trim().toLowerCase()}::${item.espanol.trim().toLowerCase()}`,
      ),
    );

    const uniqueLocal = localSorted.filter((item) => {
      const key = `${item.nahuat.trim().toLowerCase()}::${item.espanol.trim().toLowerCase()}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    return sortByCreatedAtDesc([...remote, ...uniqueLocal]).slice(0, limit);
  } catch {
    return localSorted.slice(0, limit);
  }
}

export async function insertarPalabraSugerida(
  nueva: NuevaPalabraSugerida,
): Promise<InsertResult<PalabraSugerida>> {
  const payload = {
    nahuat: nueva.nahuat.trim(),
    espanol: nueva.espanol.trim(),
    categoria: nueva.categoria?.trim() || null,
    notas: nueva.notas?.trim() || null,
    autor: nueva.autor?.trim() || null,
  };

  const localRecord: PalabraSugerida = {
    id: Date.now(),
    created_at: new Date().toISOString(),
    ...payload,
    revisada: false,
  };

  if (!supabase) {
    const current = readLocalList<PalabraSugerida>(OFFLINE_SUGGESTIONS_KEY);
    writeLocalList(OFFLINE_SUGGESTIONS_KEY, [localRecord, ...current].slice(0, 30));
    return { ok: true, offline: true, data: localRecord };
  }

  try {
    const { error } = await supabase.from('palabras_sugeridas').insert(payload);
    if (error) {
      const current = readLocalList<PalabraSugerida>(OFFLINE_SUGGESTIONS_KEY);
      writeLocalList(OFFLINE_SUGGESTIONS_KEY, [localRecord, ...current].slice(0, 30));
      return { ok: true, offline: true, data: localRecord, error: error.message };
    }
    return { ok: true, offline: false, data: localRecord };
  } catch (err) {
    const current = readLocalList<PalabraSugerida>(OFFLINE_SUGGESTIONS_KEY);
    writeLocalList(OFFLINE_SUGGESTIONS_KEY, [localRecord, ...current].slice(0, 30));
    return {
      ok: true,
      offline: true,
      data: localRecord,
      error: err instanceof Error ? err.message : 'Error de red',
    };
  }
}
