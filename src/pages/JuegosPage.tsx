import { type FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AudioButton } from '../components/AudioButton';
import { VictoryConfetti } from '../components/VictoryConfetti';
import { useProgress } from '../context/ProgressContext';
import {
  getAcertijosFamilia,
  getAudioUrl,
  getPuntajesJuegos,
  getVocabulario,
  insertarPuntajeJuego,
} from '../lib/supabase';
import type { AcertijoFamilia, PuntajeJuego, VocabularioItem } from '../types/nahuat';

type JuegoTab = 'loteria' | 'memorama' | 'acertijos';
type MemoramaTema = 'ilustradas' | 'alfabeto' | 'familia' | 'cuerpo' | 'colores' | 'mercado';
type FiltroPuntaje = 'todos' | 'loteria' | 'memorama' | 'acertijos';
type ScoreboardView = 'mis_puntajes' | 'top_grupo';

interface LocalScoreEntry {
  id: string;
  juego: JuegoTab;
  puntaje: number;
  tiempo_seg: number | null;
  fecha: string;
}

interface PendingGroupScore {
  juego: JuegoTab;
  puntaje: number;
  tiempoSeg?: number;
}
type LoteriaMazo =
  | 'ilustrada'
  | 'animales_naturaleza'
  | 'comunidad_lugares'
  | 'mercado_alimentos'
  | 'audio_real';
type LoteriaModalidad = 'linea' | 'esquinas' | 'tabla_llena';
type PrintableBoardCount = 1 | 4 | 8;
type PrintMode = 'boards' | 'deck';

interface MemoramaCard {
  uid: string;
  pairId: number;
  kind: 'nahuat' | 'espanol';
  text: string;
  subtext: string | null;
  audioPath: string | null;
  colorHex: string | null;
  illustration: string | null;
}

interface CategoryVisual {
  label: string;
  icon: string;
  borderClass: string;
  tintBgClass: string;
  textClass: string;
  badgeBgClass: string;
  innerBorderClass: string;
  accentBarClass: string;
  illustration: string;
}

const PLAYER_NAME_KEY = 'nawatahtol_nombre_jugador';
const LOCAL_SCORES_KEY = 'nawatahtol_mis_puntajes_v1';

const JUEGO_LABEL: Record<JuegoTab, string> = {
  loteria: 'Lotería',
  memorama: 'Memorama',
  acertijos: 'Acertijos',
};

const VERIFIED_AUDIO_PATHS = new Set<string>([
  'alfabeto/awagat.mp3',
  'alfabeto/elot.mp3',
  'alfabeto/chahpolin.mp3',
  'alfabeto/ilwit.mp3',
  'alfabeto/topoh.mp3',
  'alfabeto/istak.mp3',
  'alfabeto/gahli.mp3',
  'alfabeto/bawit.mp3',
  'alfabeto/gawah.mp3',
  'alfabeto/masat.mp3',
  'alfabeto/tomat.mp3',
  'alfabeto/tamal.mp3',
  'alfabeto/tzongal.mp3',
  'alfabeto/xapon.mp3',
  'alfabeto/xiwit.mp3',
  'saludos/nigahsan_nonok.mp3',
  'saludos/ma_yekti.mp3',
  'saludos/pia_lioh.mp3',
  'saludos/pia_tago.mp3',
  'saludos/niyegonok.mp3',
  'saludos/pia_tax.mp3',
  'saludos/xigalagi_ximotali.mp3',
  'saludos/gen_tonok.mp3',
  'saludos/mosta_timottah.mp3',
  'saludos/tasohkamati.mp3',
  'simulador/camino_1.mp3',
  'simulador/camino_2.mp3',
  'simulador/aula_1.mp3',
  'simulador/comunidad_1.mp3',
  'simulador/mercado_1.mp3',
]);

const COLOR_SWATCH_MAP: Record<string, string> = {
  chiltik: '#DC2626',
  tahtaltik: '#7C4A27',
  xoxoktik: '#16A34A',
  axoxoktik: '#2563EB',
  noxtik: '#7E22CE',
  pistik: '#18181B',
  tenextik: '#6B7280',
  aposa: '#F472B6',
  achiltik: '#EA580C',
  agostik: '#FDE68A',
  atenextik: '#D1D5DB',
  istak: '#FFFFFF',
  gostik: '#EAB308',
};

const CATEGORY_VISUALS: Record<string, CategoryVisual> = {
  alfabeto: {
    label: 'Alfabeto',
    icon: 'menu_book',
    borderClass: 'border-selva',
    tintBgClass: 'bg-selva-tint',
    textClass: 'text-selva-text',
    badgeBgClass: 'bg-selva text-white',
    innerBorderClass: 'border-selva/40',
    accentBarClass: 'bg-selva',
    illustration: '/illustrations/mundo-alfabeto.png',
  },
  saludos: {
    label: 'Saludos',
    icon: 'waving_hand',
    borderClass: 'border-laguna',
    tintBgClass: 'bg-laguna-tint',
    textClass: 'text-laguna-text',
    badgeBgClass: 'bg-laguna text-white',
    innerBorderClass: 'border-laguna/40',
    accentBarClass: 'bg-laguna',
    illustration: '/illustrations/hero-saludo.png',
  },
  cuerpo: {
    label: 'Cuerpo',
    icon: 'accessibility_new',
    borderClass: 'border-mar',
    tintBgClass: 'bg-mar-tint',
    textClass: 'text-mar-text',
    badgeBgClass: 'bg-mar text-white',
    innerBorderClass: 'border-mar/40',
    accentBarClass: 'bg-mar',
    illustration: '/illustrations/mundo-cuerpo.png',
  },
  familia: {
    label: 'Familia',
    icon: 'family_restroom',
    borderClass: 'border-bugambilia',
    tintBgClass: 'bg-bugambilia-tint',
    textClass: 'text-bugambilia-text',
    badgeBgClass: 'bg-bugambilia text-white',
    innerBorderClass: 'border-bugambilia/40',
    accentBarClass: 'bg-bugambilia',
    illustration: '/illustrations/mundo-familia.png',
  },
  colores: {
    label: 'Colores',
    icon: 'palette',
    borderClass: 'border-maiz-deep',
    tintBgClass: 'bg-maiz-tint',
    textClass: 'text-maiz-text',
    badgeBgClass: 'bg-maiz-deep text-white',
    innerBorderClass: 'border-maiz-deep/45',
    accentBarClass: 'bg-maiz-deep',
    illustration: '/illustrations/mundo-juegos.png',
  },
  mercado: {
    label: 'Mercado',
    icon: 'storefront',
    borderClass: 'border-coral',
    tintBgClass: 'bg-coral-tint',
    textClass: 'text-coral-text',
    badgeBgClass: 'bg-coral text-white',
    innerBorderClass: 'border-coral/40',
    accentBarClass: 'bg-coral',
    illustration: '/illustrations/escena-mercado.png',
  },
  lugares: {
    label: 'Lugares',
    icon: 'location_on',
    borderClass: 'border-selva',
    tintBgClass: 'bg-selva-tint',
    textClass: 'text-selva-text',
    badgeBgClass: 'bg-selva text-white',
    innerBorderClass: 'border-selva/40',
    accentBarClass: 'bg-selva',
    illustration: '/illustrations/escena-camino.png',
  },
  oficios: {
    label: 'Oficios',
    icon: 'work',
    borderClass: 'border-maiz-deep',
    tintBgClass: 'bg-maiz-tint',
    textClass: 'text-maiz-text',
    badgeBgClass: 'bg-maiz-deep text-white',
    innerBorderClass: 'border-maiz-deep/45',
    accentBarClass: 'bg-maiz-deep',
    illustration: '/illustrations/escena-comunidad.png',
  },
  estados: {
    label: 'Estados',
    icon: 'mood',
    borderClass: 'border-bugambilia',
    tintBgClass: 'bg-bugambilia-tint',
    textClass: 'text-bugambilia-text',
    badgeBgClass: 'bg-bugambilia text-white',
    innerBorderClass: 'border-bugambilia/40',
    accentBarClass: 'bg-bugambilia',
    illustration: '/illustrations/mundo-simulador.png',
  },
  aula: {
    label: 'Aula',
    icon: 'school',
    borderClass: 'border-laguna',
    tintBgClass: 'bg-laguna-tint',
    textClass: 'text-laguna-text',
    badgeBgClass: 'bg-laguna text-white',
    innerBorderClass: 'border-laguna/40',
    accentBarClass: 'bg-laguna',
    illustration: '/illustrations/escena-aula.png',
  },
};

const DEFAULT_CATEGORY_VISUAL: CategoryVisual = {
  label: 'Vocabulario',
  icon: 'style',
  borderClass: 'border-coral',
  tintBgClass: 'bg-coral-tint',
  textClass: 'text-coral-text',
  badgeBgClass: 'bg-coral text-white',
  innerBorderClass: 'border-coral/40',
  accentBarClass: 'bg-coral',
  illustration: '/illustrations/mundo-juegos.png',
};

const LOTERIA_ILUSTRADA_SLUGS = [
  // Existentes (24)
  'awagat',
  'bawit',
  'chagalin',
  'chahpolin',
  'chihli',
  'elot',
  'gahli',
  'gawah',
  'ilwit',
  'masat',
  'matzah',
  'metat',
  'mikoh',
  'ohti',
  'pio',
  'tamal',
  'tamaxtilgahli',
  'tegolot',
  'teopan',
  'tomat',
  'topoh',
  'tzongal',
  'wahkal',
  'xapon',
  // Nuevas (16 verificadas en public/illustrations/loteria/)
  'totot',
  'goyot',
  'moto',
  'tzinangas',
  'taxkal',
  'ahayot',
  'gagawat',
  'tebisih',
  'milpan',
  'tepet',
  'apan',
  'chigiwit',
  'petat',
  'ikpal',
  'amikoh',
  'xiwit',
] as const;

const LOTERIA_ILUSTRADA_SET = new Set<string>(LOTERIA_ILUSTRADA_SLUGS);

const ANIMALES_NATURALEZA_SLUGS = new Set<string>([
  'bawit',
  'chagalin',
  'chahpolin',
  'gawah',
  'masat',
  'mikoh',
  'pio',
  'tegolot',
  'topoh',
  'totot',
  'goyot',
  'moto',
  'tzinangas',
  'tebisih',
  'amikoh',
  'tepet',
]);

const COMUNIDAD_LUGARES_SLUGS = new Set<string>([
  'gahli',
  'ilwit',
  'metat',
  'ohti',
  'tamaxtilgahli',
  'teopan',
  'wahkal',
  'xapon',
  'milpan',
  'tepet',
  'apan',
  'chigiwit',
  'petat',
  'ikpal',
  'xiwit',
]);

const MERCADO_ALIMENTOS_SLUGS = new Set<string>([
  'awagat',
  'chagalin',
  'chihli',
  'elot',
  'matzah',
  'tamal',
  'tomat',
  'topoh',
  'taxkal',
  'ahayot',
  'gagawat',
  'tebisih',
  'amikoh',
  'chigiwit',
  'wahkal',
]);

const LOTERIA_BOARD_SIZE = 12;

function normalizeLoteriaSlug(nahuat: string): string {
  return nahuat
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function getLoteriaIllustration(nahuat: string): string | null {
  const slug = normalizeLoteriaSlug(nahuat);
  return LOTERIA_ILUSTRADA_SET.has(slug) ? `/illustrations/loteria/${slug}.png` : null;
}

const PRINT_BOARD_COUNTS: PrintableBoardCount[] = [1, 4, 8];

const LOTERIA_MAZOS: { id: LoteriaMazo; label: string; subtitle: string; icon: string }[] = [
  {
    id: 'ilustrada',
    label: 'Lotería Ilustrada Completa (40 cartas)',
    subtitle: '40 cartas con ilustración original',
    icon: 'palette',
  },
  {
    id: 'animales_naturaleza',
    label: 'Animales y Naturaleza (16 cartas)',
    subtitle: '16 cartas ilustradas de fauna y entorno',
    icon: 'forest',
  },
  {
    id: 'comunidad_lugares',
    label: 'Comunidad y Lugares (15 cartas)',
    subtitle: '15 cartas ilustradas del pueblo y hogar',
    icon: 'location_city',
  },
  {
    id: 'mercado_alimentos',
    label: 'Mercado y Alimentos (15 cartas)',
    subtitle: '15 cartas ilustradas de cocina e ingredientes',
    icon: 'storefront',
  },
  {
    id: 'audio_real',
    label: 'Con audio real (14 cartas)',
    subtitle: '14 cartas ilustradas con voz grabada',
    icon: 'volume_up',
  },
];

const LOTERIA_MODALIDADES: { id: LoteriaModalidad; label: string; icon: string }[] = [
  { id: 'linea', label: 'Línea (fila o columna)', icon: 'linear_scale' },
  { id: 'esquinas', label: '4 esquinas', icon: 'crop_free' },
  { id: 'tabla_llena', label: 'Tabla llena (12)', icon: 'grid_on' },
];

const MEMORAMA_TEMAS: { id: MemoramaTema; label: string }[] = [
  { id: 'ilustradas', label: 'Ilustradas' },
  { id: 'alfabeto', label: 'Alfabeto' },
  { id: 'familia', label: 'Familia' },
  { id: 'cuerpo', label: 'Cuerpo' },
  { id: 'colores', label: 'Colores' },
  { id: 'mercado', label: 'Mercado' },
];

const WIN_LINES_3X4: number[][] = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [9, 10, 11],
  [0, 3, 6, 9],
  [1, 4, 7, 10],
  [2, 5, 8, 11],
];

const CORNER_INDICES_3X4: number[] = [0, 2, 9, 11];
const FULL_BOARD_INDICES_3X4: number[] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

function hasVerifiedAudio(audioPath: string | null | undefined): boolean {
  if (!audioPath) return false;
  const clean = audioPath.trim().replace(/^\/+/, '');
  return VERIFIED_AUDIO_PATHS.has(clean);
}

function getCategoryVisual(categoria: string): CategoryVisual {
  return CATEGORY_VISUALS[categoria.trim().toLowerCase()] ?? DEFAULT_CATEGORY_VISUAL;
}

function getColorSwatchHex(nahuat: string): string | null {
  return COLOR_SWATCH_MAP[nahuat.trim().toLowerCase()] ?? null;
}

function getLoteriaCellWordClass(word: string): string {
  const longestToken = word
    .trim()
    .split(/\s+/)
    .reduce((max, token) => Math.max(max, token.length), 0);
  if (longestToken >= 11) {
    return 'text-[11px] sm:text-xs md:text-sm';
  }
  if (longestToken >= 8) {
    return 'text-xs sm:text-xs md:text-sm';
  }
  return 'text-xs sm:text-sm md:text-base';
}

function formatCardNumber(num: number): string {
  return `#${String(num).padStart(2, '0')}`;
}

function deduplicateVocabulario(items: VocabularioItem[]): VocabularioItem[] {
  const bySlug = new Map<string, VocabularioItem>();
  const seenIds = new Set<number>();

  for (const item of items) {
    const slug = normalizeLoteriaSlug(item.nahuat);
    if (!slug) continue;

    const existing = bySlug.get(slug);
    if (!existing) {
      if (seenIds.has(item.id)) continue;
      bySlug.set(slug, item);
      seenIds.add(item.id);
    } else if (!hasVerifiedAudio(existing.audio_path) && hasVerifiedAudio(item.audio_path)) {
      if (item.id === existing.id || !seenIds.has(item.id)) {
        seenIds.delete(existing.id);
        bySlug.set(slug, item);
        seenIds.add(item.id);
      }
    }
  }
  return Array.from(bySlug.values());
}

function isValidUniqueBoard(board: VocabularioItem[], expectedSize: number): boolean {
  if (board.length !== expectedSize) return false;
  const uniqueIds = new Set(board.map((item) => item.id));
  const uniqueSlugs = new Set(board.map((item) => normalizeLoteriaSlug(item.nahuat)));
  return uniqueIds.size === expectedSize && uniqueSlugs.size === expectedSize;
}

function pickUniqueLoteriaBoard(pool: VocabularioItem[], boardSize: number): VocabularioItem[] {
  const uniquePool = deduplicateVocabulario(pool);
  const shuffled = shuffleArray(uniquePool);
  const board: VocabularioItem[] = [];
  const usedIds = new Set<number>();
  const usedSlugs = new Set<string>();

  for (const item of shuffled) {
    if (board.length >= boardSize) break;
    const slug = normalizeLoteriaSlug(item.nahuat);
    if (!slug || usedIds.has(item.id) || usedSlugs.has(slug)) continue;
    usedIds.add(item.id);
    usedSlugs.add(slug);
    board.push(item);
  }
  return board;
}

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildLoteriaDeck(items: VocabularioItem[], mazo: LoteriaMazo): VocabularioItem[] {
  const deduped = deduplicateVocabulario(items);
  if (deduped.length === 0) return [];

  // 100% de las cartas en todos los mazos deben tener ilustración PNG real
  const illustratedBySlug = new Map<string, VocabularioItem>();
  for (const item of deduped) {
    if (getLoteriaIllustration(item.nahuat) === null) continue;
    const slug = normalizeLoteriaSlug(item.nahuat);
    const existing = illustratedBySlug.get(slug);
    if (
      !existing ||
      (!hasVerifiedAudio(existing.audio_path) && hasVerifiedAudio(item.audio_path))
    ) {
      illustratedBySlug.set(slug, item);
    }
  }

  const allIllustrated = deduplicateVocabulario(Array.from(illustratedBySlug.values()));
  if (allIllustrated.length === 0) return [];

  if (mazo === 'ilustrada') {
    return shuffleArray(allIllustrated);
  }

  if (mazo === 'animales_naturaleza') {
    const pool = allIllustrated.filter((item) =>
      ANIMALES_NATURALEZA_SLUGS.has(normalizeLoteriaSlug(item.nahuat)),
    );
    return shuffleArray(pool.length >= LOTERIA_BOARD_SIZE ? pool : allIllustrated);
  }

  if (mazo === 'comunidad_lugares') {
    const pool = allIllustrated.filter((item) =>
      COMUNIDAD_LUGARES_SLUGS.has(normalizeLoteriaSlug(item.nahuat)),
    );
    return shuffleArray(pool.length >= LOTERIA_BOARD_SIZE ? pool : allIllustrated);
  }

  if (mazo === 'mercado_alimentos') {
    const pool = allIllustrated.filter((item) =>
      MERCADO_ALIMENTOS_SLUGS.has(normalizeLoteriaSlug(item.nahuat)),
    );
    return shuffleArray(pool.length >= LOTERIA_BOARD_SIZE ? pool : allIllustrated);
  }

  const withAudio = allIllustrated.filter((item) => hasVerifiedAudio(item.audio_path));
  return shuffleArray(withAudio.length >= LOTERIA_BOARD_SIZE ? withAudio : allIllustrated);
}

function countSharedCards(aIds: Set<number>, bIds: Set<number>): number {
  let shared = 0;
  for (const id of aIds) {
    if (bIds.has(id)) shared += 1;
  }
  return shared;
}

function generateUniqueLoteriaBoards(
  pool: VocabularioItem[],
  count: 1 | 4 | 8,
): VocabularioItem[][] {
  const deduped = deduplicateVocabulario(
    pool.filter((item) => getLoteriaIllustration(item.nahuat) !== null),
  );
  if (deduped.length === 0) return [];

  const boardSize = Math.min(LOTERIA_BOARD_SIZE, deduped.length);
  const boards: VocabularioItem[][] = [];
  const boardIdSets: Set<number>[] = [];
  const seenSortedSignatures = new Set<string>();
  const seenOrderSignatures = new Set<string>();
  const canVaryCombination = deduped.length > boardSize;

  const tryAddBoards = (maxOverlap: number | null, maxAttempts: number) => {
    for (let attempt = 0; attempt < maxAttempts && boards.length < count; attempt += 1) {
      const candidate = pickUniqueLoteriaBoard(deduped, boardSize);
      if (!isValidUniqueBoard(candidate, boardSize)) continue;

      const sortedSignature = [...candidate]
        .map((item) => normalizeLoteriaSlug(item.nahuat))
        .sort()
        .join('|');
      const orderSignature = candidate
        .map((item) => `${item.id}:${normalizeLoteriaSlug(item.nahuat)}`)
        .join('|');

      if (canVaryCombination) {
        if (seenSortedSignatures.has(sortedSignature)) continue;
        const candidateSet = new Set(candidate.map((item) => item.id));
        if (
          maxOverlap !== null &&
          boardIdSets.some((existingSet) => countSharedCards(candidateSet, existingSet) > maxOverlap)
        ) {
          continue;
        }
        seenSortedSignatures.add(sortedSignature);
        seenOrderSignatures.add(orderSignature);
        boardIdSets.push(candidateSet);
        boards.push(candidate);
      } else {
        if (seenOrderSignatures.has(orderSignature)) continue;
        seenOrderSignatures.add(orderSignature);
        boardIdSets.push(new Set(candidate.map((item) => item.id)));
        boards.push(candidate);
      }
    }
  };

  if (deduped.length >= 20) {
    tryAddBoards(8, count * 90);
    if (boards.length < count) {
      tryAddBoards(10, count * 70);
    }
  }

  if (boards.length < count) {
    tryAddBoards(null, count * 80);
  }

  let fallbackGuard = 0;
  while (boards.length < count && fallbackGuard < count * 40) {
    fallbackGuard += 1;
    const candidate = pickUniqueLoteriaBoard(deduped, boardSize);
    if (!isValidUniqueBoard(candidate, boardSize)) continue;
    const orderSignature = candidate
      .map((item) => `${item.id}:${normalizeLoteriaSlug(item.nahuat)}`)
      .join('|');
    if (seenOrderSignatures.has(orderSignature)) continue;
    seenOrderSignatures.add(orderSignature);
    boards.push(candidate);
  }

  return boards;
}

function formatSeconds(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function readStoredPlayerName(): string {
  try {
    return window.localStorage.getItem(PLAYER_NAME_KEY) ?? '';
  } catch {
    return '';
  }
}

function writeStoredPlayerName(name: string): void {
  try {
    window.localStorage.setItem(PLAYER_NAME_KEY, name);
  } catch {
    // Ignorar errores de almacenamiento
  }
}

function readLocalScores(): LocalScoreEntry[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_SCORES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is LocalScoreEntry =>
        Boolean(item) &&
        typeof item.id === 'string' &&
        (item.juego === 'loteria' || item.juego === 'memorama' || item.juego === 'acertijos') &&
        typeof item.puntaje === 'number',
    );
  } catch {
    return [];
  }
}

function writeLocalScores(entries: LocalScoreEntry[]): void {
  try {
    window.localStorage.setItem(LOCAL_SCORES_KEY, JSON.stringify(entries.slice(0, 50)));
  } catch {
    // Ignorar errores de almacenamiento
  }
}

function formatShortDate(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return '';
  return new Intl.DateTimeFormat('es-MX', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
    .format(parsed)
    .replace(/\./g, '');
}

export function JuegosPage() {
  const { markWorldVisited } = useProgress();

  const [activeTab, setActiveTab] = useState<JuegoTab>('loteria');
  const [playerName, setPlayerName] = useState<string>(() => readStoredPlayerName());
  const [vocabulario, setVocabulario] = useState<VocabularioItem[]>([]);
  const [acertijos, setAcertijos] = useState<AcertijoFamilia[]>([]);
  const [puntajes, setPuntajes] = useState<PuntajeJuego[]>([]);
  const [localScores, setLocalScores] = useState<LocalScoreEntry[]>(() => readLocalScores());
  const [scoreView, setScoreView] = useState<ScoreboardView>('mis_puntajes');
  const [filtroPuntaje, setFiltroPuntaje] = useState<FiltroPuntaje>('todos');
  const [loadingPuntajes, setLoadingPuntajes] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sessionScore, setSessionScore] = useState(0);
  const [sessionStreak, setSessionStreak] = useState(0);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [pendingGroupScore, setPendingGroupScore] = useState<PendingGroupScore | null>(null);
  const [namePromptInput, setNamePromptInput] = useState('');
  const [savingGroupScore, setSavingGroupScore] = useState(false);
  const [confettiTrigger, setConfettiTrigger] = useState(0);

  // Lotería state
  const [loteriaMazo, setLoteriaMazo] = useState<LoteriaMazo>('ilustrada');
  const [loteriaModalidad, setLoteriaModalidad] = useState<LoteriaModalidad>('linea');
  const [loteriaDeck, setLoteriaDeck] = useState<VocabularioItem[]>([]);
  const [loteriaBoard, setLoteriaBoard] = useState<VocabularioItem[]>([]);
  const [calledIds, setCalledIds] = useState<number[]>([]);
  const [markedIds, setMarkedIds] = useState<number[]>([]);
  const [winningCellIndices, setWinningCellIndices] = useState<number[]>([]);
  const [loteriaWon, setLoteriaWon] = useState(false);
  const [loteriaNotice, setLoteriaNotice] = useState<string | null>(null);
  const [loteriaVisualHelp, setLoteriaVisualHelp] = useState(false);
  const [autoCallerActive, setAutoCallerActive] = useState(false);
  const [projectorMode, setProjectorMode] = useState(false);
  const [printBoardCount, setPrintBoardCount] = useState<PrintableBoardCount>(4);
  const [printMode, setPrintMode] = useState<PrintMode>('boards');
  const [printableBoards, setPrintableBoards] = useState<VocabularioItem[][]>([]);
  const [showMazoPanel, setShowMazoPanel] = useState(false);
  const [showPrintPanel, setShowPrintPanel] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const loteriaStartRef = useRef<number>(Date.now());
  const printTimeoutRef = useRef<number | null>(null);
  const printContainerRef = useRef<HTMLElement | null>(null);

  // Memorama state
  const [memoramaTema, setMemoramaTema] = useState<MemoramaTema>('ilustradas');
  const [memoramaCards, setMemoramaCards] = useState<MemoramaCard[]>([]);
  const [flippedUids, setFlippedUids] = useState<string[]>([]);
  const [matchedPairIds, setMatchedPairIds] = useState<number[]>([]);
  const [memoramaAttempts, setMemoramaAttempts] = useState(0);
  const [memoramaSeconds, setMemoramaSeconds] = useState(0);
  const [memoramaRunning, setMemoramaRunning] = useState(false);
  const [memoramaWon, setMemoramaWon] = useState(false);
  const memoramaLockRef = useRef(false);
  const memoramaTimeoutRef = useRef<number | null>(null);

  // Acertijos state
  const [acertijoIndex, setAcertijoIndex] = useState(0);
  const [acertijoOptions, setAcertijoOptions] = useState<string[]>([]);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [acertijoScore, setAcertijoScore] = useState(0);
  const [acertijoStreak, setAcertijoStreak] = useState(0);
  const [acertijoFinished, setAcertijoFinished] = useState(false);
  const acertijoStartRef = useRef<number>(Date.now());

  // Shared audio ref for automatic verified MP3 playback (Auto-Cantador & Memorama match)
  const gameAudioRef = useRef<HTMLAudioElement | null>(null);

  const stopGameAudio = useCallback(() => {
    if (gameAudioRef.current) {
      try {
        gameAudioRef.current.pause();
        gameAudioRef.current.currentTime = 0;
      } catch {
        // Ignorar
      }
      gameAudioRef.current = null;
    }
  }, []);

  const playVerifiedAudio = useCallback(
    (audioPath: string | null | undefined) => {
      if (!hasVerifiedAudio(audioPath)) return;
      const url = getAudioUrl(audioPath);
      if (!url) return;
      stopGameAudio();
      const audio = new Audio(url);
      gameAudioRef.current = audio;
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          // Ignorar bloqueo de autoplay del navegador
        });
      }
    },
    [stopGameAudio],
  );

  const clearMemoramaTimeout = useCallback(() => {
    if (memoramaTimeoutRef.current !== null) {
      window.clearTimeout(memoramaTimeoutRef.current);
      memoramaTimeoutRef.current = null;
    }
  }, []);

  const clearPrintTimeout = useCallback(() => {
    if (printTimeoutRef.current !== null) {
      window.clearTimeout(printTimeoutRef.current);
      printTimeoutRef.current = null;
    }
  }, []);

  const loadPuntajes = useCallback(async (filtro: FiltroPuntaje) => {
    setLoadingPuntajes(true);
    const rows = await getPuntajesJuegos(filtro === 'todos' ? undefined : filtro, 10);
    setPuntajes(rows);
    setLoadingPuntajes(false);
  }, []);

  const publishToGroup = useCallback(
    async (nombre: string, juego: JuegoTab, puntaje: number, tiempoSeg?: number) => {
      setSavingGroupScore(true);
      try {
        const result = await insertarPuntajeJuego({
          nombre_jugador: nombre,
          juego,
          puntaje,
          tiempo_seg: tiempoSeg ?? null,
        });
        if (result.ok) {
          setSaveNotice(
            result.offline
              ? `Puntaje guardado en Mis puntajes (${puntaje} pts, sin conexión con el grupo).`
              : `Puntaje guardado en Mis puntajes y en Top del grupo como ${nombre} (${puntaje} pts).`,
          );
          await loadPuntajes(filtroPuntaje);
        }
      } finally {
        setSavingGroupScore(false);
      }
    },
    [filtroPuntaje, loadPuntajes],
  );

  const saveScore = useCallback(
    async (juego: JuegoTab, puntaje: number, tiempoSeg?: number) => {
      const localEntry: LocalScoreEntry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        juego,
        puntaje,
        tiempo_seg: typeof tiempoSeg === 'number' ? tiempoSeg : null,
        fecha: new Date().toISOString(),
      };
      setLocalScores((prev) => {
        const next = [localEntry, ...prev].slice(0, 50);
        writeLocalScores(next);
        return next;
      });

      const trimmedName = playerName.trim();
      if (!trimmedName) {
        setPendingGroupScore({ juego, puntaje, tiempoSeg });
        setNamePromptInput('');
        setSaveNotice(`Guardado en Mis puntajes (${puntaje} pts). Escribe tu nombre si quieres subirlo al Top del grupo.`);
        return;
      }

      setPendingGroupScore(null);
      await publishToGroup(trimmedName, juego, puntaje, tiempoSeg);
    },
    [playerName, publishToGroup],
  );

  const handleConfirmGroupName = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!pendingGroupScore) return;
    const cleaned = namePromptInput.trim();
    if (!cleaned) return;
    setPlayerName(cleaned);
    writeStoredPlayerName(cleaned);
    const pending = pendingGroupScore;
    setPendingGroupScore(null);
    setNamePromptInput('');
    await publishToGroup(cleaned, pending.juego, pending.puntaje, pending.tiempoSeg);
  };

  const startLoteriaGame = useCallback(
    (items: VocabularioItem[], mazo: LoteriaMazo) => {
      const deck = deduplicateVocabulario(buildLoteriaDeck(items, mazo));
      if (deck.length === 0) return;
      const boardSize = Math.min(LOTERIA_BOARD_SIZE, deck.length);
      let boardPool = pickUniqueLoteriaBoard(deck, boardSize);
      if (!isValidUniqueBoard(boardPool, boardSize)) {
        boardPool = deck.slice(0, boardSize);
      }
      stopGameAudio();
      setAutoCallerActive(false);
      setLoteriaDeck(deck);
      setLoteriaBoard(boardPool);
      setCalledIds([deck[0].id]);
      setMarkedIds([]);
      setWinningCellIndices([]);
      setLoteriaWon(false);
      setLoteriaNotice(null);
      loteriaStartRef.current = Date.now();
    },
    [stopGameAudio],
  );

  const startMemoramaGame = useCallback(
    (items: VocabularioItem[], tema: MemoramaTema) => {
      clearMemoramaTimeout();
      stopGameAudio();
      const byTema =
        tema === 'ilustradas'
          ? deduplicateVocabulario(
              items.filter((item) => getLoteriaIllustration(item.nahuat) !== null),
            )
          : tema === 'colores'
            ? items.filter((item) => {
                const cat = item.categoria.toLowerCase();
                const lowerName = item.nahuat.trim().toLowerCase();
                return cat === 'colores' || lowerName === 'istak' || lowerName === 'gostik';
              })
            : items.filter((item) => item.categoria.toLowerCase() === tema);

      const pool =
        byTema.length >= 6
          ? byTema
          : [...byTema, ...items.filter((i) => !byTema.some((b) => b.id === i.id))];
      const chosen = shuffleArray(pool).slice(0, 6);
      const cards: MemoramaCard[] = shuffleArray(
        chosen.flatMap((item) => {
          const colorHex =
            tema === 'colores' ? COLOR_SWATCH_MAP[item.nahuat.trim().toLowerCase()] ?? null : null;
          const verifiedAudio = hasVerifiedAudio(item.audio_path) ? item.audio_path : null;
          const illustration = getLoteriaIllustration(item.nahuat);
          return [
            {
              uid: `n-${item.id}`,
              pairId: item.id,
              kind: 'nahuat' as const,
              text: item.nahuat,
              subtext: item.fonetica,
              audioPath: verifiedAudio,
              colorHex,
              illustration,
            },
            {
              uid: `e-${item.id}`,
              pairId: item.id,
              kind: 'espanol' as const,
              text: item.espanol,
              subtext: null,
              audioPath: verifiedAudio,
              colorHex,
              illustration: null,
            },
          ];
        }),
      );
      memoramaLockRef.current = false;
      setMemoramaCards(cards);
      setFlippedUids([]);
      setMatchedPairIds([]);
      setMemoramaAttempts(0);
      setMemoramaSeconds(0);
      setMemoramaRunning(false);
      setMemoramaWon(false);
    },
    [clearMemoramaTimeout, stopGameAudio],
  );

  const startAcertijosGame = useCallback((list: AcertijoFamilia[]) => {
    const shuffled = shuffleArray(list);
    setAcertijos(shuffled);
    setAcertijoIndex(0);
    setSelectedOption(null);
    setAcertijoScore(0);
    setAcertijoStreak(0);
    setAcertijoFinished(false);
    acertijoStartRef.current = Date.now();
    if (shuffled.length > 0) {
      const first = shuffled[0];
      setAcertijoOptions(shuffleArray([first.respuesta_correcta, ...first.distractores]));
    } else {
      setAcertijoOptions([]);
    }
  }, []);

  useEffect(() => {
    markWorldVisited('juegos');
    let active = true;
    Promise.all([getVocabulario(), getAcertijosFamilia(), getPuntajesJuegos(undefined, 10)]).then(
      ([vocabData, acertijosData, puntajesData]) => {
        if (!active) return;
        const dedupedVocab = deduplicateVocabulario(vocabData);
        setVocabulario(dedupedVocab);
        setPuntajes(puntajesData);
        startLoteriaGame(dedupedVocab, 'ilustrada');
        startMemoramaGame(dedupedVocab, 'ilustradas');
        startAcertijosGame(acertijosData);
        setLoading(false);
      },
    );
    return () => {
      active = false;
    };
  }, [markWorldVisited, startAcertijosGame, startLoteriaGame, startMemoramaGame]);

  // Clean up timeouts and audio on unmount
  useEffect(() => {
    return () => {
      clearMemoramaTimeout();
      clearPrintTimeout();
      stopGameAudio();
    };
  }, [clearMemoramaTimeout, clearPrintTimeout, stopGameAudio]);

  // Reset acertijos start time on entering tab & pause auto-caller when leaving loteria
  useEffect(() => {
    if (activeTab === 'acertijos') {
      acertijoStartRef.current = Date.now();
    }
    if (activeTab !== 'loteria') {
      setAutoCallerActive(false);
    }
  }, [activeTab]);

  // Memorama timer
  useEffect(() => {
    if (!memoramaRunning || memoramaWon) return;
    const intervalId = window.setInterval(() => {
      setMemoramaSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(intervalId);
  }, [memoramaRunning, memoramaWon]);

  // Auto-Cantador every 5 seconds with automatic verified MP3 playback
  useEffect(() => {
    if (!autoCallerActive || loteriaWon || activeTab !== 'loteria') return;
    if (calledIds.length >= loteriaDeck.length) {
      setAutoCallerActive(false);
      return;
    }

    const intervalId = window.setInterval(() => {
      setCalledIds((prev) => {
        if (prev.length >= loteriaDeck.length) {
          setAutoCallerActive(false);
          return prev;
        }
        const nextCard = loteriaDeck[prev.length];
        if (!nextCard) {
          setAutoCallerActive(false);
          return prev;
        }
        playVerifiedAudio(nextCard.audio_path);
        return [...prev, nextCard.id];
      });
      setLoteriaNotice(null);
    }, 5000);

    return () => window.clearInterval(intervalId);
  }, [activeTab, autoCallerActive, calledIds.length, loteriaDeck, loteriaWon, playVerifiedAudio]);

  const handlePlayerNameChange = (value: string) => {
    setPlayerName(value);
    writeStoredPlayerName(value);
  };

  const handleFilterPuntajeChange = (nextFilter: FiltroPuntaje) => {
    setFiltroPuntaje(nextFilter);
    void loadPuntajes(nextFilter);
  };

  // Lotería derived values
  const currentLoteriaCard = useMemo(() => {
    if (calledIds.length === 0) return null;
    const lastId = calledIds[calledIds.length - 1];
    return loteriaDeck.find((item) => item.id === lastId) ?? null;
  }, [calledIds, loteriaDeck]);

  const calledCardsHistory = useMemo(() => {
    return calledIds
      .map((id) => loteriaDeck.find((item) => item.id === id))
      .filter((item): item is VocabularioItem => Boolean(item))
      .reverse();
  }, [calledIds, loteriaDeck]);

  const handleSelectLoteriaMazo = (mazo: LoteriaMazo) => {
    setLoteriaMazo(mazo);
    startLoteriaGame(vocabulario, mazo);
  };

  const handleSelectLoteriaModalidad = (modalidad: LoteriaModalidad) => {
    setLoteriaModalidad(modalidad);
    setLoteriaNotice(null);
    setWinningCellIndices([]);
  };

  const handleNextLoteriaCard = () => {
    if (loteriaWon || calledIds.length >= loteriaDeck.length) return;
    const nextCard = loteriaDeck[calledIds.length];
    if (!nextCard) return;
    setCalledIds((prev) => [...prev, nextCard.id]);
    setLoteriaNotice(null);
    playVerifiedAudio(nextCard.audio_path);
  };

  const handleToggleAutoCaller = () => {
    if (loteriaWon || calledIds.length >= loteriaDeck.length) return;
    setAutoCallerActive((prev) => {
      const next = !prev;
      if (next && currentLoteriaCard) {
        playVerifiedAudio(currentLoteriaCard.audio_path);
      }
      return next;
    });
  };

  const handleToggleLoteriaCell = (item: VocabularioItem) => {
    if (loteriaWon) return;
    setLoteriaNotice(null);
    setMarkedIds((prev) =>
      prev.includes(item.id) ? prev.filter((id) => id !== item.id) : [...prev, item.id],
    );
  };

  const handleChangeLoteriaBoard = () => {
    const uniqueDeck = deduplicateVocabulario(loteriaDeck);
    if (uniqueDeck.length === 0) return;
    const boardSize = Math.min(LOTERIA_BOARD_SIZE, uniqueDeck.length);
    const currentSet = new Set(loteriaBoard.map((item) => item.id));
    const currentSignature = [...loteriaBoard]
      .map((item) => normalizeLoteriaSlug(item.nahuat))
      .sort()
      .join('|');

    let nextBoard = pickUniqueLoteriaBoard(uniqueDeck, boardSize);
    if (uniqueDeck.length > boardSize) {
      const maxOverlap = uniqueDeck.length >= 20 ? 8 : boardSize - 1;
      for (let attempt = 0; attempt < 60; attempt += 1) {
        const candidate = pickUniqueLoteriaBoard(uniqueDeck, boardSize);
        if (!isValidUniqueBoard(candidate, boardSize)) continue;
        const candidateSig = [...candidate]
          .map((item) => normalizeLoteriaSlug(item.nahuat))
          .sort()
          .join('|');
        if (candidateSig === currentSignature) continue;
        const shared = countSharedCards(new Set(candidate.map((item) => item.id)), currentSet);
        if (shared <= maxOverlap) {
          nextBoard = candidate;
          break;
        }
        nextBoard = candidate;
      }
    }

    if (!isValidUniqueBoard(nextBoard, boardSize)) {
      nextBoard = uniqueDeck.slice(0, boardSize);
    }

    setLoteriaBoard(nextBoard);
    setMarkedIds([]);
    setWinningCellIndices([]);
    setLoteriaWon(false);
    setLoteriaNotice(null);
  };

  const triggerPrintWhenImagesReady = useCallback(() => {
    clearPrintTimeout();
    printTimeoutRef.current = window.setTimeout(() => {
      printTimeoutRef.current = null;
      const container = printContainerRef.current;
      const images = container ? Array.from(container.querySelectorAll('img')) : [];
      const decodePromises = images.map((img) => {
        if (typeof img.decode === 'function') {
          return img.decode().catch(() => undefined);
        }
        if (img.complete) return Promise.resolve();
        return new Promise<void>((resolve) => {
          img.addEventListener('load', () => resolve(), { once: true });
          img.addEventListener('error', () => resolve(), { once: true });
        });
      });

      const fallbackTimeout = new Promise<void>((resolve) => {
        window.setTimeout(resolve, 450);
      });

      void Promise.race([Promise.all(decodePromises), fallbackTimeout]).then(() => {
        window.print();
      });
    }, 80);
  }, [clearPrintTimeout]);

  const handlePrintLoteriaBoards = () => {
    const illustratedFallback = buildLoteriaDeck(vocabulario, 'ilustrada');
    const sourcePool = loteriaDeck.length >= LOTERIA_BOARD_SIZE ? loteriaDeck : illustratedFallback;
    if (sourcePool.length === 0) return;
    const generated = generateUniqueLoteriaBoards(sourcePool, printBoardCount);
    setPrintMode('boards');
    setPrintableBoards(generated);
    triggerPrintWhenImagesReady();
  };

  const handlePrintLoteriaDeck = () => {
    const sourcePool =
      loteriaDeck.length > 0 ? loteriaDeck : buildLoteriaDeck(vocabulario, 'ilustrada');
    if (sourcePool.length === 0) return;
    setPrintMode('deck');
    triggerPrintWhenImagesReady();
  };

  const handleShoutLoteria = () => {
    if (loteriaWon || loteriaBoard.length === 0) return;

    const isCellValid = (cellIdx: number) => {
      const cellItem = loteriaBoard[cellIdx];
      if (!cellItem) return false;
      return markedIds.includes(cellItem.id) && calledIds.includes(cellItem.id);
    };

    const unmarkedOrUncalledDetails = (indices: number[]) => {
      let missingMarks = 0;
      const uncalledNames: string[] = [];
      for (const idx of indices) {
        const cellItem = loteriaBoard[idx];
        if (!cellItem) continue;
        const marked = markedIds.includes(cellItem.id);
        const called = calledIds.includes(cellItem.id);
        if (!marked) {
          missingMarks += 1;
        } else if (!called) {
          uncalledNames.push(cellItem.nahuat);
        }
      }
      return { missingMarks, uncalledNames };
    };

    let matchedPattern: number[] | null = null;
    let feedbackMessage = '';

    if (loteriaModalidad === 'linea') {
      const winningLine = WIN_LINES_3X4.find((line) => line.every(isCellValid));
      if (winningLine) {
        matchedPattern = winningLine;
      } else {
        const markedNotCalled = loteriaBoard.filter(
          (item) => markedIds.includes(item.id) && !calledIds.includes(item.id),
        );
        if (markedNotCalled.length > 0) {
          feedbackMessage = `Aún no es Lotería: marcaste cartas que no han sido cantadas (${markedNotCalled
            .slice(0, 3)
            .map((i) => i.nahuat)
            .join(', ')}).`;
        } else {
          feedbackMessage =
            'Todavía te faltan fichas para completar una línea (fila de 3 o columna de 4) con cartas ya cantadas.';
        }
      }
    } else if (loteriaModalidad === 'esquinas') {
      if (CORNER_INDICES_3X4.every(isCellValid)) {
        matchedPattern = CORNER_INDICES_3X4;
      } else {
        const { missingMarks, uncalledNames } = unmarkedOrUncalledDetails(CORNER_INDICES_3X4);
        if (uncalledNames.length > 0) {
          feedbackMessage = `Aún no completas las 4 esquinas: ${uncalledNames.join(', ')} todavía no ha(n) sido cantada(s).`;
        } else {
          feedbackMessage = `Te falta marcar ${missingMarks} esquina${missingMarks === 1 ? '' : 's'} cantada${missingMarks === 1 ? '' : 's'} para ganar.`;
        }
      }
    } else {
      const boardIndices = FULL_BOARD_INDICES_3X4.slice(0, loteriaBoard.length);
      if (boardIndices.every(isCellValid)) {
        matchedPattern = boardIndices;
      } else {
        const { missingMarks, uncalledNames } = unmarkedOrUncalledDetails(boardIndices);
        if (uncalledNames.length > 0) {
          feedbackMessage = `Falta para Tabla llena: ${uncalledNames.length} ficha${
            uncalledNames.length === 1 ? '' : 's'
          } marcada${uncalledNames.length === 1 ? '' : 's'} aún no sale${
            uncalledNames.length === 1 ? '' : 'n'
          } (${uncalledNames.slice(0, 3).join(', ')}).`;
        } else {
          feedbackMessage = `Te faltan ${missingMarks} casilla${
            missingMarks === 1 ? '' : 's'
          } por marcar para completar Tabla llena (12).`;
        }
      }
    }

    if (!matchedPattern) {
      setLoteriaNotice(feedbackMessage);
      return;
    }

    const elapsedSec = Math.max(1, Math.round((Date.now() - loteriaStartRef.current) / 1000));
    let earned = 140;
    if (loteriaModalidad === 'esquinas') {
      earned = Math.max(120, Math.min(160, 160 - Math.max(0, calledIds.length - 4) * 2));
    } else if (loteriaModalidad === 'linea') {
      earned = Math.max(130, Math.min(180, 180 - Math.max(0, calledIds.length - 3) * 2));
    } else {
      earned = Math.max(180, Math.min(220, 220 - Math.max(0, calledIds.length - 12) * 3));
    }

    setAutoCallerActive(false);
    setWinningCellIndices(matchedPattern);
    setLoteriaWon(true);
    setConfettiTrigger((prev) => prev + 1);
    setLoteriaNotice(null);
    setSessionScore((prev) => prev + earned);
    setSessionStreak((prev) => prev + 1);
    void saveScore('loteria', earned, elapsedSec);
  };

  // Memorama handlers
  const handleSelectTema = (tema: MemoramaTema) => {
    setMemoramaTema(tema);
    startMemoramaGame(vocabulario, tema);
  };

  const handleFlipMemoramaCard = (card: MemoramaCard) => {
    if (memoramaLockRef.current || memoramaWon) return;
    if (flippedUids.includes(card.uid) || matchedPairIds.includes(card.pairId)) return;

    if (!memoramaRunning) {
      setMemoramaRunning(true);
    }

    const nextFlipped = [...flippedUids, card.uid];
    setFlippedUids(nextFlipped);

    if (nextFlipped.length < 2) return;

    const nextAttempts = memoramaAttempts + 1;
    setMemoramaAttempts(nextAttempts);
    const [firstUid, secondUid] = nextFlipped;
    const firstCard = memoramaCards.find((c) => c.uid === firstUid);
    const secondCard = memoramaCards.find((c) => c.uid === secondUid);

    if (firstCard && secondCard && firstCard.pairId === secondCard.pairId) {
      const nextMatched = [...matchedPairIds, firstCard.pairId];
      setMatchedPairIds(nextMatched);
      setFlippedUids([]);
      playVerifiedAudio(firstCard.audioPath ?? secondCard.audioPath);

      if (nextMatched.length === 6) {
        setMemoramaWon(true);
        setConfettiTrigger((prev) => prev + 1);
        setMemoramaRunning(false);
        const earned = Math.max(60, 200 - nextAttempts * 8 - Math.floor(memoramaSeconds / 3));
        setSessionScore((prev) => prev + earned);
        setSessionStreak((prev) => prev + 1);
        void saveScore('memorama', earned, memoramaSeconds);
      }
      return;
    }

    memoramaLockRef.current = true;
    clearMemoramaTimeout();
    memoramaTimeoutRef.current = window.setTimeout(() => {
      setFlippedUids([]);
      memoramaLockRef.current = false;
      memoramaTimeoutRef.current = null;
    }, 750);
  };

  // Acertijos handlers
  const currentAcertijo = acertijos[acertijoIndex] ?? null;
  const acertijoProgressPct =
    acertijos.length > 0 ? Math.round(((acertijoIndex + 1) / acertijos.length) * 100) : 0;

  const handleAnswerAcertijo = (option: string) => {
    if (!currentAcertijo || selectedOption !== null) return;
    setSelectedOption(option);
    const isCorrect = option === currentAcertijo.respuesta_correcta;
    if (isCorrect) {
      const nextStreak = acertijoStreak + 1;
      const points = 15 + (nextStreak > 1 ? 5 : 0);
      setAcertijoStreak(nextStreak);
      setAcertijoScore((prev) => prev + points);
      setSessionScore((prev) => prev + points);
      setSessionStreak((prev) => prev + 1);
    } else {
      setAcertijoStreak(0);
      setSessionStreak(0);
    }
  };

  const handleNextAcertijo = () => {
    if (acertijoIndex + 1 >= acertijos.length) {
      setAcertijoFinished(true);
      setConfettiTrigger((prev) => prev + 1);
      const elapsedSec = Math.max(1, Math.round((Date.now() - acertijoStartRef.current) / 1000));
      void saveScore('acertijos', acertijoScore, elapsedSec);
      return;
    }
    const nextIdx = acertijoIndex + 1;
    const nextItem = acertijos[nextIdx];
    setAcertijoIndex(nextIdx);
    setSelectedOption(null);
    setAcertijoOptions(shuffleArray([nextItem.respuesta_correcta, ...nextItem.distractores]));
  };

  const currentCardVisual = currentLoteriaCard
    ? getCategoryVisual(currentLoteriaCard.categoria)
    : DEFAULT_CATEGORY_VISUAL;

  const currentColorSwatch = currentLoteriaCard
    ? getColorSwatchHex(currentLoteriaCard.nahuat)
    : null;

  const currentCardIllustration = currentLoteriaCard
    ? getLoteriaIllustration(currentLoteriaCard.nahuat)
    : null;

  const activeModalidadLabel =
    LOTERIA_MODALIDADES.find((m) => m.id === loteriaModalidad)?.label ?? 'Línea (fila o columna)';

  const filteredLocalScores = useMemo(
    () =>
      filtroPuntaje === 'todos'
        ? localScores
        : localScores.filter((entry) => entry.juego === filtroPuntaje),
    [localScores, filtroPuntaje],
  );

  const personalBestByGame = useMemo(() => {
    const best: Record<JuegoTab, number | null> = {
      loteria: null,
      memorama: null,
      acertijos: null,
    };
    for (const entry of localScores) {
      const current = best[entry.juego];
      if (current === null || entry.puntaje > current) {
        best[entry.juego] = entry.puntaje;
      }
    }
    return best;
  }, [localScores]);

  const activeMazoLabel =
    LOTERIA_MAZOS.find((m) => m.id === loteriaMazo)?.label ?? 'Lotería de Pajapan';

  const boardsToPrint = useMemo(() => {
    if (printableBoards.length > 0) return printableBoards;
    return loteriaBoard.length > 0 ? [loteriaBoard] : [];
  }, [loteriaBoard, printableBoards]);

  const deckPrintPages = useMemo(() => {
    const source =
      loteriaDeck.length > 0
        ? loteriaDeck
        : deduplicateVocabulario(
            vocabulario.filter((item) => getLoteriaIllustration(item.nahuat) !== null),
          );
    const pages: { cardNumber: number; item: VocabularioItem }[][] = [];
    for (let i = 0; i < source.length; i += 9) {
      pages.push(
        source.slice(i, i + 9).map((item, offset) => ({
          cardNumber: i + offset + 1,
          item,
        })),
      );
    }
    return pages;
  }, [loteriaDeck, vocabulario]);

  return (
    <main className="max-w-7xl mx-auto px-md md:px-xl py-lg flex flex-col gap-lg bg-surface print:max-w-none print:p-0 print:m-0 print:gap-0 print:bg-white">
      <style>{`
        @media print {
          @page {
            size: letter portrait;
            margin: 10mm;
          }
          html,
          body {
            margin: 0 !important;
            padding: 0 !important;
            background: #FFFFFF !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .loteria-print-root,
          .loteria-print-root * {
            box-sizing: border-box !important;
          }
          .loteria-print-page {
            width: 190mm;
            height: 248mm;
            max-height: 248mm;
            margin: 0 auto;
            overflow: hidden;
            break-inside: avoid;
            page-break-inside: avoid;
            page-break-after: always;
            break-after: page;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
          }
          .loteria-print-page:last-child {
            page-break-after: auto;
            break-after: auto;
          }
        }
      `}</style>
      <VictoryConfetti
        active={loteriaWon || memoramaWon || acertijoFinished}
        triggerKey={confettiTrigger}
      />
      {/* Encabezado formal compacto */}
      <section className="rounded-2xl bg-white border border-surface-container-high shadow-card p-md md:p-lg flex flex-col gap-md print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-sm">
          <div className="flex flex-wrap items-center gap-sm">
            <span className="px-sm py-0.5 rounded-full bg-coral-tint text-coral-text font-label text-label-sm">
              Módulo 05 · Aprender jugando
            </span>
            <h1 className="font-display text-headline-lg-mobile md:text-headline-lg text-on-surface">
              Juegos Didácticos
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-xs">
            <span className="inline-flex items-center gap-xs px-sm py-xs rounded-full bg-maiz-tint text-maiz-text border border-maiz-deep/30 font-label text-label-sm tabular-nums">
              <span className="material-symbols-rounded text-body-lg icon-filled text-maiz-deep" aria-hidden="true">
                stars
              </span>
              <span>Puntaje: {sessionScore}</span>
            </span>
            <span className="inline-flex items-center gap-xs px-sm py-xs rounded-full bg-coral-tint text-coral-text border border-coral/25 font-label text-label-sm tabular-nums">
              <span className="material-symbols-rounded text-body-lg icon-filled text-coral" aria-hidden="true">
                local_fire_department
              </span>
              <span>Racha: {sessionStreak}</span>
            </span>
          </div>
        </div>

        {/* Nombre del jugador + 3 pestañas */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-sm pt-sm border-t border-surface-container-high">
          <label className="relative flex items-center w-full lg:max-w-xs">
            <span className="sr-only">Nombre del jugador</span>
            <span
              className="material-symbols-rounded text-title-lg text-on-surface-muted absolute left-3 pointer-events-none"
              aria-hidden="true"
            >
              person
            </span>
            <input
              type="text"
              value={playerName}
              onChange={(e) => handlePlayerNameChange(e.target.value)}
              placeholder="Escribe tu nombre..."
              maxLength={32}
              className="w-full pl-10 pr-md py-xs rounded-xl bg-surface border border-surface-container-high text-on-surface font-body text-body-md focus:outline-none focus:ring-2 focus:ring-coral/35 focus:border-coral"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-xs w-full lg:w-auto" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'loteria'}
              onClick={() => setActiveTab('loteria')}
              className={`inline-flex items-center justify-center gap-xs px-md py-xs rounded-xl border font-label text-label-md transition-colors ${
                activeTab === 'loteria'
                  ? 'bg-coral text-white border-coral'
                  : 'bg-surface text-on-surface border-surface-container-high hover:border-coral/50 hover:bg-coral-tint/40'
              }`}
            >
              <span className="material-symbols-rounded text-title-lg icon-filled" aria-hidden="true">
                style
              </span>
              <span>Lotería de Pajapan</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'memorama'}
              onClick={() => setActiveTab('memorama')}
              className={`inline-flex items-center justify-center gap-xs px-md py-xs rounded-xl border font-label text-label-md transition-colors ${
                activeTab === 'memorama'
                  ? 'bg-mar text-white border-mar'
                  : 'bg-surface text-on-surface border-surface-container-high hover:border-mar/50 hover:bg-mar-tint/40'
              }`}
            >
              <span className="material-symbols-rounded text-title-lg icon-filled" aria-hidden="true">
                grid_view
              </span>
              <span>Memorama</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'acertijos'}
              onClick={() => setActiveTab('acertijos')}
              className={`inline-flex items-center justify-center gap-xs px-md py-xs rounded-xl border font-label text-label-md transition-colors ${
                activeTab === 'acertijos'
                  ? 'bg-bugambilia text-white border-bugambilia'
                  : 'bg-surface text-on-surface border-surface-container-high hover:border-bugambilia/50 hover:bg-bugambilia-tint/40'
              }`}
            >
              <span className="material-symbols-rounded text-title-lg icon-filled" aria-hidden="true">
                quiz
              </span>
              <span>Acertijos ¿Ak hin?</span>
            </button>
          </div>
        </div>

        {saveNotice && (
          <div
            role="status"
            className="rounded-xl bg-selva-tint border border-selva/35 px-md py-sm flex items-center justify-between gap-sm text-selva-text font-label text-label-md"
          >
            <span className="inline-flex items-center gap-xs">
              <span className="material-symbols-rounded text-title-lg icon-filled" aria-hidden="true">
                check_circle
              </span>
              <span>{saveNotice}</span>
            </span>
            <button
              type="button"
              onClick={() => setSaveNotice(null)}
              className="text-selva-deep hover:underline text-label-sm"
            >
              Cerrar
            </button>
          </div>
        )}

        {pendingGroupScore && (
          <form
            onSubmit={handleConfirmGroupName}
            className="rounded-xl bg-[#FFFBF2] border border-maiz-deep/35 px-md py-sm flex flex-col sm:flex-row sm:items-center justify-between gap-sm animate-scale-in"
          >
            <div className="flex items-center gap-xs text-maiz-text">
              <span className="material-symbols-rounded text-title-lg text-maiz-deep icon-filled shrink-0" aria-hidden="true">
                emoji_events
              </span>
              <span className="font-body text-body-md">
                Guarda tus <strong className="tabular-nums">{pendingGroupScore.puntaje} pts</strong> de{' '}
                {JUEGO_LABEL[pendingGroupScore.juego]} en <strong>Top del grupo</strong> (se recordará tu nombre):
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-xs shrink-0">
              <input
                type="text"
                value={namePromptInput}
                onChange={(e) => setNamePromptInput(e.target.value)}
                placeholder="Escribe tu nombre..."
                maxLength={32}
                required
                className="px-md py-xs rounded-xl bg-white border border-maiz-deep/40 text-on-surface font-body text-body-md focus:outline-none focus:ring-2 focus:ring-maiz-deep/35 w-48"
              />
              <button
                type="submit"
                disabled={savingGroupScore || !namePromptInput.trim()}
                className="px-md py-xs rounded-xl bg-maiz-deep text-white font-label text-label-sm hover:brightness-95 disabled:opacity-50 transition-all cursor-pointer"
              >
                {savingGroupScore ? 'Guardando...' : 'Publicar'}
              </button>
              <button
                type="button"
                onClick={() => setPendingGroupScore(null)}
                className="px-sm py-xs rounded-xl bg-white text-on-surface-muted border border-surface-container-high font-label text-label-sm hover:text-on-surface transition-colors cursor-pointer"
              >
                Ahora no
              </button>
            </div>
          </form>
        )}
      </section>

      {loading ? (
        <section className="rounded-2xl bg-white border border-surface-container-high shadow-card p-xl text-center font-body text-body-lg text-on-surface-muted print:hidden">
          Cargando juegos y vocabulario...
        </section>
      ) : (
        <>
          {/* 1) LOTERÍA DE PAJAPAN */}
          {activeTab === 'loteria' && (
            <section key={activeTab} className="flex flex-col gap-lg animate-fade-slide-in">
              {/* Barra compacta de configuración de Lotería (paneles colapsables) */}
              <div className="rounded-2xl bg-white border border-surface-container-high shadow-card px-md py-sm flex flex-col gap-sm print:hidden">
                <div className="flex flex-wrap items-center justify-between gap-sm">
                  {/* Resumen siempre visible: mazo activo + modalidad activa */}
                  <div className="flex flex-wrap items-center gap-xs min-w-0">
                    <span className="inline-flex items-center gap-xs px-sm py-xs rounded-full bg-coral-tint text-coral-text font-label text-label-sm">
                      <span className="material-symbols-rounded text-body-md icon-filled" aria-hidden="true">
                        style
                      </span>
                      <span>{activeMazoLabel}</span>
                    </span>
                    <span className="inline-flex items-center gap-xs px-sm py-xs rounded-full bg-maiz-tint text-maiz-text border border-maiz-deep/30 font-label text-label-sm">
                      <span className="material-symbols-rounded text-body-md" aria-hidden="true">
                        emoji_events
                      </span>
                      <span>{activeModalidadLabel}</span>
                    </span>
                  </div>

                  {/* Acciones compactas: Mazos, Imprimir, Modo Salón */}
                  <div className="flex flex-wrap items-center gap-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setShowMazoPanel((prev) => !prev);
                        setShowPrintPanel(false);
                      }}
                      aria-expanded={showMazoPanel}
                      className={`inline-flex items-center gap-xs px-md py-xs rounded-xl border font-label text-label-sm transition-colors ${
                        showMazoPanel
                          ? 'bg-coral text-white border-coral'
                          : 'bg-surface text-on-surface border-surface-container-high hover:border-coral/50 hover:bg-surface-warm'
                      }`}
                    >
                      <span className="material-symbols-rounded text-body-lg" aria-hidden="true">
                        tune
                      </span>
                      <span>Mazos</span>
                      <span className="material-symbols-rounded text-body-lg" aria-hidden="true">
                        {showMazoPanel ? 'expand_less' : 'expand_more'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setShowPrintPanel((prev) => !prev);
                        setShowMazoPanel(false);
                      }}
                      aria-expanded={showPrintPanel}
                      className={`inline-flex items-center gap-xs px-md py-xs rounded-xl border font-label text-label-sm transition-colors ${
                        showPrintPanel
                          ? 'bg-selva text-white border-selva'
                          : 'bg-surface text-on-surface border-surface-container-high hover:border-selva/50 hover:bg-surface-warm'
                      }`}
                    >
                      <span className="material-symbols-rounded text-body-lg" aria-hidden="true">
                        print
                      </span>
                      <span>Imprimir</span>
                      <span className="material-symbols-rounded text-body-lg" aria-hidden="true">
                        {showPrintPanel ? 'expand_less' : 'expand_more'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setProjectorMode((prev) => !prev)}
                      aria-pressed={projectorMode}
                      className={`inline-flex items-center gap-xs px-md py-xs rounded-xl border font-label text-label-sm transition-colors ${
                        projectorMode
                          ? 'bg-laguna text-white border-laguna'
                          : 'bg-surface text-laguna-text border-surface-container-high hover:border-laguna/60 hover:bg-laguna-tint/50'
                      }`}
                    >
                      <span className="material-symbols-rounded text-body-lg" aria-hidden="true">
                        {projectorMode ? 'close_fullscreen' : 'cast_for_education'}
                      </span>
                      <span>{projectorMode ? 'Salir de Modo Salón' : 'Modo Salón'}</span>
                    </button>
                  </div>
                </div>

                {/* Panel colapsable: Mazos, modalidad de victoria y ayuda visual */}
                {showMazoPanel && (
                  <div className="flex flex-col gap-md pt-sm border-t border-surface-container-high">
                    <div className="flex flex-col gap-xs">
                      <span className="font-label text-label-sm text-on-surface-muted uppercase tracking-wide">
                        Mazo de cartas (100% ilustradas)
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-sm">
                        {LOTERIA_MAZOS.map((mazo) => {
                          const active = loteriaMazo === mazo.id;
                          return (
                            <button
                              key={mazo.id}
                              type="button"
                              onClick={() => handleSelectLoteriaMazo(mazo.id)}
                              className={`rounded-xl border px-md py-sm text-left flex items-start gap-sm transition-colors ${
                                active
                                  ? 'bg-coral text-white border-coral'
                                  : 'bg-surface text-on-surface border-surface-container-high hover:border-coral/50 hover:bg-surface-warm'
                              }`}
                            >
                              <span
                                className={`material-symbols-rounded text-title-lg mt-0.5 shrink-0 ${
                                  active ? 'text-white icon-filled' : 'text-coral'
                                }`}
                                aria-hidden="true"
                              >
                                {mazo.icon}
                              </span>
                              <span className="flex flex-col">
                                <span className="font-label text-label-md leading-snug">{mazo.label}</span>
                                <span
                                  className={`font-body text-label-sm ${
                                    active ? 'text-white/90' : 'text-on-surface-muted'
                                  }`}
                                >
                                  {mazo.subtitle}
                                </span>
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-md pt-sm border-t border-surface-container-high">
                      <div className="flex flex-wrap items-center gap-xs">
                        <span className="font-label text-label-sm text-on-surface-muted uppercase tracking-wide mr-xs">
                          Victoria:
                        </span>
                        {LOTERIA_MODALIDADES.map((mod) => {
                          const active = loteriaModalidad === mod.id;
                          return (
                            <button
                              key={mod.id}
                              type="button"
                              onClick={() => handleSelectLoteriaModalidad(mod.id)}
                              className={`inline-flex items-center gap-xs px-md py-xs rounded-full border font-label text-label-sm transition-colors ${
                                active
                                  ? 'bg-maiz-deep text-white border-maiz-deep'
                                  : 'bg-surface text-on-surface-muted border-surface-container-high hover:border-maiz-deep/60 hover:text-on-surface'
                              }`}
                            >
                              <span className="material-symbols-rounded text-body-md" aria-hidden="true">
                                {mod.icon}
                              </span>
                              <span>{mod.label}</span>
                            </button>
                          );
                        })}
                      </div>

                      <button
                        type="button"
                        role="switch"
                        aria-checked={loteriaVisualHelp}
                        onClick={() => setLoteriaVisualHelp((prev) => !prev)}
                        className={`inline-flex items-center gap-xs px-md py-xs rounded-full border font-label text-label-sm transition-colors ${
                          loteriaVisualHelp
                            ? 'bg-maiz-tint text-maiz-text border-maiz-deep/45'
                            : 'bg-surface text-on-surface-muted border-surface-container-high hover:border-maiz-deep/50'
                        }`}
                      >
                        <span className="material-symbols-rounded text-title-lg" aria-hidden="true">
                          {loteriaVisualHelp ? 'visibility' : 'visibility_off'}
                        </span>
                        <span>Ayuda visual: {loteriaVisualHelp ? 'Activada' : 'Desactivada'}</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Panel colapsable: Herramientas de impresión (hoja Carta) */}
                {showPrintPanel && (
                  <div className="flex flex-wrap items-center justify-between gap-sm pt-sm border-t border-surface-container-high">
                    <div className="flex flex-wrap items-center gap-xs">
                      <div
                        className="inline-flex items-center gap-1 p-1 rounded-xl bg-surface border border-surface-container-high"
                        role="group"
                        aria-label="Cantidad de tableros para imprimir"
                      >
                        {PRINT_BOARD_COUNTS.map((count) => {
                          const active = printBoardCount === count;
                          return (
                            <button
                              key={count}
                              type="button"
                              onClick={() => setPrintBoardCount(count)}
                              aria-pressed={active}
                              className={`px-sm py-1 rounded-lg font-label text-label-sm tabular-nums transition-colors ${
                                active
                                  ? 'bg-coral text-white'
                                  : 'text-on-surface-muted hover:text-coral-text hover:bg-coral-tint/60'
                              }`}
                            >
                              {count} {count === 1 ? 'tablero' : 'tableros'}
                            </button>
                          );
                        })}
                      </div>

                      <button
                        type="button"
                        onClick={handlePrintLoteriaBoards}
                        disabled={loteriaDeck.length === 0 && vocabulario.length === 0}
                        className="inline-flex items-center gap-xs px-md py-xs rounded-xl bg-selva text-white border border-selva font-label text-label-sm hover:bg-selva-deep disabled:opacity-50 transition-colors"
                      >
                        <span className="material-symbols-rounded text-title-lg" aria-hidden="true">
                          print
                        </span>
                        <span>Imprimir tableros (1, 4 u 8 distintos)</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={handlePrintLoteriaDeck}
                      disabled={loteriaDeck.length === 0 && vocabulario.length === 0}
                      className="inline-flex items-center gap-xs px-md py-xs rounded-xl bg-surface text-on-surface border border-surface-container-high font-label text-label-sm hover:border-coral/60 hover:bg-surface-warm disabled:opacity-50 transition-colors"
                    >
                      <span className="material-symbols-rounded text-title-lg text-coral" aria-hidden="true">
                        content_cut
                      </span>
                      <span>Imprimir baraja de cartas (para recortar)</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Zona principal: Cantador + Tablero 3x4 */}
              <div
                className={`${
                  projectorMode
                    ? 'flex flex-col gap-lg'
                    : 'grid grid-cols-1 lg:grid-cols-12 gap-lg items-stretch'
                } print:hidden`}
              >
                {/* Cantador */}
                <div
                  className={`${
                    projectorMode ? 'w-full p-xl' : 'lg:col-span-5 p-lg h-full'
                  } rounded-2xl bg-white border border-surface-container-high shadow-card flex flex-col justify-between gap-md`}
                >
                  <div className="flex flex-col gap-md">
                    <div className="flex flex-wrap items-center justify-between gap-sm">
                      <div className="flex items-center gap-xs">
                        <span
                          className="material-symbols-rounded text-headline-md text-coral icon-filled"
                          aria-hidden="true"
                        >
                          campaign
                        </span>
                        <h2 className="font-headline text-headline-md text-on-surface">
                          {projectorMode ? 'Cantador · Modo Salón' : 'Cantador'}
                        </h2>
                      </div>
                      <span className="px-md py-xs rounded-full bg-coral-tint text-coral-text font-label text-label-sm tabular-nums">
                        {calledIds.length} / {loteriaDeck.length} cartas
                      </span>
                    </div>

                    {currentLoteriaCard && (
                      <div
                        key={`${currentLoteriaCard.id}-${calledIds.length}`}
                        className={`rounded-2xl bg-surface border ${currentCardVisual.borderClass} p-1.5 animate-scale-in`}
                      >
                      <div
                        className={`rounded-xl border border-dashed ${currentCardVisual.innerBorderClass} bg-white overflow-hidden flex flex-col`}
                      >
                        {/* Barra superior sobria */}
                        <div className={`h-1.5 w-full ${currentCardVisual.accentBarClass}`} />

                        <div
                          className={`${
                            projectorMode ? 'p-xl md:p-2xl gap-md' : 'p-lg gap-sm'
                          } flex flex-col items-center text-center`}
                        >
                          <div className="w-full flex items-center justify-between gap-xs">
                            <span
                              className={`inline-flex items-center gap-xs px-sm py-xs rounded-full font-label text-label-sm ${currentCardVisual.tintBgClass} ${currentCardVisual.textClass}`}
                            >
                              <span
                                className="material-symbols-rounded text-body-md icon-filled"
                                aria-hidden="true"
                              >
                                {currentColorSwatch ? 'palette' : currentCardVisual.icon}
                              </span>
                              <span>{currentColorSwatch ? 'Color' : currentCardVisual.label}</span>
                            </span>
                            <span className="px-sm py-xs rounded-full bg-surface text-on-surface font-label text-label-sm tabular-nums border border-surface-container-high">
                              {formatCardNumber(calledIds.length)}
                            </span>
                          </div>

                          {/* Emblema visual: ilustración individual, muestra de color real o emblema temático */}
                          {currentCardIllustration ? (
                            <div className="flex items-center justify-center my-xs">
                              <div
                                className={`rounded-xl bg-[#FFFBF2] border border-surface-container-high/80 p-2 overflow-hidden flex items-center justify-center ${
                                  projectorMode ? 'w-44 h-44 md:w-52 md:h-52' : 'w-36 h-36 sm:w-40 sm:h-40'
                                }`}
                              >
                                <img
                                  src={currentCardIllustration}
                                  alt={`Ilustración de ${currentLoteriaCard.nahuat} (${currentLoteriaCard.espanol})`}
                                  className="w-full h-full object-contain"
                                />
                              </div>
                            </div>
                          ) : currentColorSwatch ? (
                            <div className="flex flex-col items-center gap-xs my-xs">
                              <div
                                className={`relative rounded-full p-1.5 bg-surface border ${currentCardVisual.borderClass} ${
                                  projectorMode ? 'w-28 h-28' : 'w-24 h-24'
                                } flex items-center justify-center`}
                              >
                                <span
                                  className="w-full h-full rounded-full border border-on-surface/30 block"
                                  style={{ backgroundColor: currentColorSwatch }}
                                  aria-label={`Muestra de color real para ${currentLoteriaCard.nahuat}`}
                                />
                              </div>
                            </div>
                          ) : (
                            <div className="relative flex items-center justify-center my-xs">
                              <div
                                className={`rounded-xl bg-[#FFFBF2] border border-surface-container-high/80 p-1.5 overflow-hidden flex items-center justify-center ${
                                  projectorMode ? 'w-36 h-28' : 'w-28 h-24'
                                }`}
                              >
                                <img
                                  src={currentCardVisual.illustration}
                                  alt={`Ilustración de ${currentCardVisual.label}`}
                                  className="w-full h-full object-contain rounded-lg"
                                />
                              </div>
                              <div
                                className={`absolute -bottom-2 -right-2 rounded-full bg-white border border-surface-container-high flex items-center justify-center ${
                                  projectorMode ? 'w-12 h-12' : 'w-10 h-10'
                                }`}
                              >
                                <span
                                  className={`material-symbols-rounded icon-filled ${currentCardVisual.textClass} ${
                                    projectorMode ? 'text-headline-md' : 'text-title-lg'
                                  }`}
                                  aria-hidden="true"
                                >
                                  {currentCardVisual.icon}
                                </span>
                              </div>
                            </div>
                          )}

                          <p
                            lang="es"
                            className={`font-display text-on-surface leading-tight break-words hyphens-auto w-full ${
                              projectorMode
                                ? 'text-display-lg md:text-display-xl'
                                : 'text-display-lg-mobile md:text-display-lg'
                            }`}
                          >
                            {currentLoteriaCard.nahuat}
                          </p>

                          {currentLoteriaCard.fonetica && (
                            <p
                              className={`font-body text-on-surface-muted ${
                                projectorMode ? 'text-headline-md' : 'text-body-md'
                              }`}
                            >
                              [{currentLoteriaCard.fonetica}]
                            </p>
                          )}

                          <p
                            lang="es"
                            className={`font-headline text-on-surface-muted leading-tight break-words hyphens-auto w-full ${
                              projectorMode ? 'text-headline-lg' : 'text-title-lg'
                            }`}
                          >
                            {currentLoteriaCard.espanol}
                          </p>

                          <AudioButton
                            audioPath={
                              hasVerifiedAudio(currentLoteriaCard.audio_path)
                                ? currentLoteriaCard.audio_path
                                : null
                            }
                            phonetic={currentLoteriaCard.fonetica}
                            label={currentLoteriaCard.nahuat}
                            variant="coral"
                            buttonText={
                              hasVerifiedAudio(currentLoteriaCard.audio_path)
                                ? 'Escuchar carta'
                                : 'Ver guía fonética'
                            }
                            showWaves
                          />
                        </div>

                        {/* Barra inferior sobria */}
                        <div className={`h-1 w-full ${currentCardVisual.accentBarClass} opacity-75`} />
                      </div>
                    </div>
                  )}

                  {/* Controles rápidos del Cantador: Siguiente, Auto-Cantador (5s), Nueva partida */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-sm">
                    <button
                      type="button"
                      onClick={handleNextLoteriaCard}
                      disabled={loteriaWon || calledIds.length >= loteriaDeck.length}
                      className="inline-flex items-center justify-center gap-xs px-md py-sm rounded-xl bg-coral text-white border border-coral font-label text-label-md hover:bg-coral-deep disabled:opacity-50 transition-colors"
                    >
                      <span className="material-symbols-rounded text-title-lg" aria-hidden="true">
                        skip_next
                      </span>
                      <span>Siguiente</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleToggleAutoCaller}
                      disabled={loteriaWon || calledIds.length >= loteriaDeck.length}
                      className={`inline-flex items-center justify-center gap-xs px-md py-sm rounded-xl border font-label text-label-md disabled:opacity-50 transition-colors ${
                        autoCallerActive
                          ? 'bg-maiz-deep text-white border-maiz-deep hover:brightness-95'
                          : 'bg-selva text-white border-selva hover:bg-selva-deep'
                      }`}
                    >
                      <span
                        className="material-symbols-rounded text-title-lg icon-filled"
                        aria-hidden="true"
                      >
                        {autoCallerActive ? 'pause' : 'play_arrow'}
                      </span>
                      <span>{autoCallerActive ? 'Pausar (5s)' : 'Auto (5s)'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => startLoteriaGame(vocabulario, loteriaMazo)}
                      className="inline-flex items-center justify-center gap-xs px-md py-sm rounded-xl bg-surface text-on-surface border border-surface-container-high font-label text-label-md hover:border-coral/50 hover:bg-surface-warm transition-colors"
                    >
                      <span className="material-symbols-rounded text-title-lg" aria-hidden="true">
                        refresh
                      </span>
                      <span>Nueva</span>
                    </button>
                  </div>
                  </div>

                  {/* Tira compacta visual de las últimas 6 cartas cantadas */}
                  <div className="flex-1 rounded-xl bg-surface border border-surface-container-high p-md flex flex-col justify-between gap-sm">
                    <div className="flex flex-col gap-sm">
                      <div className="flex flex-wrap items-center justify-between gap-xs">
                        <span className="inline-flex items-center gap-xs font-label text-label-sm text-on-surface">
                          <span
                            className="material-symbols-rounded text-body-lg text-coral"
                            aria-hidden="true"
                          >
                            history
                          </span>
                          <span>Últimas cartas cantadas</span>
                        </span>
                        <span className="font-label text-label-sm text-on-surface-muted tabular-nums">
                          {Math.min(6, calledCardsHistory.length)} recientes
                        </span>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-xs">
                        {calledCardsHistory.slice(0, 6).map((item, idx) => {
                          const miniIllustration = getLoteriaIllustration(item.nahuat);
                          const miniColorSwatch = getColorSwatchHex(item.nahuat);
                          const miniVisual = getCategoryVisual(item.categoria);
                          const callOrder = calledCardsHistory.length - idx;
                          const isLatest = idx === 0;
                          return (
                            <div
                              key={`recent-${item.id}-${callOrder}`}
                              className={`rounded-xl border p-xs flex items-center gap-xs transition-colors ${
                                isLatest
                                  ? 'bg-coral-tint/70 border-coral/45'
                                  : 'bg-white border-surface-container-high'
                              }`}
                            >
                              {miniIllustration ? (
                                <span className="w-9 h-9 rounded-lg bg-[#FFFBF2] border border-surface-container-high/80 p-0.5 flex items-center justify-center overflow-hidden shrink-0">
                                  <img
                                    src={miniIllustration}
                                    alt={item.nahuat}
                                    className="w-full h-full object-contain"
                                  />
                                </span>
                              ) : miniColorSwatch ? (
                                <span
                                  className="w-9 h-9 rounded-lg border border-surface-container-high flex items-center justify-center bg-surface shrink-0"
                                >
                                  <span
                                    className="w-6 h-6 rounded-full border border-on-surface/30 block"
                                    style={{ backgroundColor: miniColorSwatch }}
                                  />
                                </span>
                              ) : (
                                <span
                                  className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${miniVisual.tintBgClass}`}
                                >
                                  <span
                                    className={`material-symbols-rounded text-title-md icon-filled ${miniVisual.textClass}`}
                                    aria-hidden="true"
                                  >
                                    {miniVisual.icon}
                                  </span>
                                </span>
                              )}

                              <div className="min-w-0 flex-1 flex flex-col">
                                <span
                                  className={`font-label text-[10px] leading-none tabular-nums ${
                                    isLatest ? 'text-coral-text' : 'text-on-surface-muted'
                                  }`}
                                >
                                  {formatCardNumber(callOrder)}
                                </span>
                                <span className="font-headline text-label-sm text-on-surface truncate leading-tight">
                                  {item.nahuat}
                                </span>
                                <span className="font-body text-[10px] text-on-surface-muted truncate leading-tight">
                                  {item.espanol}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex flex-col gap-xs pt-xs border-t border-surface-container-high">
                      <button
                        type="button"
                        onClick={() => setShowHistory((prev) => !prev)}
                        aria-expanded={showHistory}
                        className="self-start inline-flex items-center gap-0.5 font-label text-label-sm text-coral-text hover:underline"
                      >
                        <span>
                          {showHistory
                            ? `Ocultar historial completo (${calledCardsHistory.length})`
                            : `Ver historial completo (${calledCardsHistory.length})`}
                        </span>
                        <span className="material-symbols-rounded text-body-md" aria-hidden="true">
                          {showHistory ? 'expand_less' : 'expand_more'}
                        </span>
                      </button>

                      {showHistory && (
                        <div className="flex flex-wrap gap-xs max-h-36 overflow-y-auto pt-xs border-t border-surface-container-high">
                          {calledCardsHistory.map((item, idx) => (
                            <span
                              key={`${item.id}-${idx}`}
                              className={`px-sm py-xs rounded-lg font-label text-label-sm ${
                                idx === 0 ? 'bg-coral text-white' : 'bg-coral-tint text-coral-text'
                              }`}
                            >
                              {item.nahuat}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Tablero 3x4 (12 casillas) */}
                <div
                  className={`${
                    projectorMode ? 'w-full' : 'lg:col-span-7 h-full'
                  } rounded-2xl bg-white border border-surface-container-high shadow-card p-lg flex flex-col gap-md`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-sm">
                    <div className="flex flex-col gap-0.5">
                      <div className="flex items-center gap-sm">
                        <h2 className="font-headline text-headline-md text-on-surface">
                          Tablero 3×4
                        </h2>
                        <span className="px-sm py-0.5 rounded-full bg-surface text-on-surface-muted border border-surface-container-high font-label text-label-sm tabular-nums">
                          {markedIds.length} / {loteriaBoard.length || LOTERIA_BOARD_SIZE}
                        </span>
                      </div>
                      <span className="font-body text-label-sm text-on-surface-muted">
                        Meta: {activeModalidadLabel} · Coloca fichas y pulsa ¡Gritar Lotería!
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-xs">
                      <button
                        type="button"
                        onClick={handleChangeLoteriaBoard}
                        disabled={loteriaDeck.length === 0}
                        className="inline-flex items-center gap-xs px-md py-sm rounded-xl bg-surface text-on-surface border border-surface-container-high font-label text-label-sm hover:border-coral/50 hover:bg-surface-warm disabled:opacity-50 transition-colors"
                      >
                        <span className="material-symbols-rounded text-title-lg text-coral" aria-hidden="true">
                          shuffle
                        </span>
                        <span>Cambiar tablero</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleShoutLoteria}
                        disabled={loteriaWon}
                        className="inline-flex items-center gap-xs px-lg py-sm rounded-xl bg-maiz-deep text-white border border-maiz-deep font-headline text-title-lg disabled:opacity-50 hover:brightness-95 transition-all"
                      >
                        <span
                          className="material-symbols-rounded text-headline-md icon-filled"
                          aria-hidden="true"
                        >
                          campaign
                        </span>
                        <span>¡Gritar Lotería!</span>
                      </button>
                    </div>
                  </div>

                  {loteriaNotice && (
                    <div
                      role="alert"
                      className="rounded-xl bg-maiz-tint border border-maiz-deep/35 px-md py-sm flex items-center gap-sm text-maiz-text font-label text-label-sm"
                    >
                      <span className="material-symbols-rounded text-title-lg icon-filled shrink-0 text-maiz-deep" aria-hidden="true">
                        info
                      </span>
                      <span>{loteriaNotice}</span>
                    </div>
                  )}

                  {loteriaWon && (
                    <div className="rounded-xl bg-selva-tint border border-selva/35 p-md flex flex-wrap items-center justify-between gap-sm text-selva-text animate-victory-card">
                      <div className="flex items-center gap-sm">
                        <span
                          className="material-symbols-rounded text-headline-lg icon-filled"
                          aria-hidden="true"
                        >
                          celebration
                        </span>
                        <div>
                          <p className="font-headline text-title-lg">¡Lotería verificada!</p>
                          <p className="font-body text-body-md">
                            Completaste {activeModalidadLabel} con cartas cantadas.
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => startLoteriaGame(vocabulario, loteriaMazo)}
                        className="px-md py-sm rounded-xl bg-selva text-white border border-selva font-label text-label-md hover:bg-selva-deep transition-colors"
                      >
                        Jugar otra vez
                      </button>
                    </div>
                  )}

                  <div className="grid grid-cols-3 gap-sm">
                    {loteriaBoard.map((item, cellIdx) => {
                      const isMarked = markedIds.includes(item.id);
                      const isCalled = calledIds.includes(item.id);
                      const isWinningCell = winningCellIndices.includes(cellIdx);
                      const visual = getCategoryVisual(item.categoria);
                      const colorSwatch = getColorSwatchHex(item.nahuat);
                      const cardIllustration = getLoteriaIllustration(item.nahuat);
                      const showYellowHelp = loteriaVisualHelp && isCalled && !isMarked;

                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleToggleLoteriaCell(item)}
                          aria-pressed={isMarked}
                          className={`relative rounded-xl border p-1 min-h-[152px] sm:min-h-[168px] flex flex-col transition-colors ${
                            isWinningCell
                              ? 'bg-selva-tint border-selva ring-2 ring-selva/40'
                              : showYellowHelp
                                ? 'bg-maiz-tint border-maiz-deep ring-2 ring-maiz/40'
                                : 'bg-white border-surface-container-high hover:border-coral/55'
                          }`}
                        >
                          <div
                            className={`w-full flex-1 rounded-lg border border-dashed ${
                              isWinningCell
                                ? 'border-selva/50 bg-selva-tint/40'
                                : showYellowHelp
                                  ? 'border-maiz-deep/45 bg-maiz-tint/50'
                                  : 'border-surface-container-high bg-surface/50'
                            } overflow-hidden flex flex-col justify-between text-center`}
                          >
                            {/* Barra superior de acento */}
                            <div className={`h-1 w-full shrink-0 ${visual.accentBarClass}`} />

                            <div className="flex-1 px-1.5 py-1.5 flex flex-col items-center justify-between gap-1">
                              {/* Insignia numérica + etiqueta de categoría */}
                              <div className="w-full flex items-center justify-between gap-1">
                                <span
                                  className={`px-1.5 py-0.5 rounded font-label text-[10px] leading-none tabular-nums ${visual.tintBgClass} ${visual.textClass}`}
                                >
                                  {formatCardNumber(cellIdx + 1)}
                                </span>
                                <span className="font-label text-[9px] uppercase tracking-wide text-on-surface-muted truncate">
                                  {colorSwatch ? 'Color' : visual.label}
                                </span>
                              </div>

                              {/* Emblema visual: ilustración original, muestra de color real o ícono temático */}
                              {cardIllustration ? (
                                <span className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl bg-[#FFFBF2] border border-surface-container-high/80 p-1 flex items-center justify-center overflow-hidden shrink-0">
                                  <img
                                    src={cardIllustration}
                                    alt={`Ilustración de ${item.nahuat}`}
                                    className="w-full h-full object-contain"
                                  />
                                </span>
                              ) : colorSwatch ? (
                                <span
                                  className={`w-11 h-11 rounded-full p-0.5 bg-white border ${visual.borderClass} flex items-center justify-center shrink-0`}
                                >
                                  <span
                                    className="w-full h-full rounded-full border border-on-surface/30 block"
                                    style={{ backgroundColor: colorSwatch }}
                                    aria-label={`Color ${item.nahuat}`}
                                  />
                                </span>
                              ) : (
                                <span
                                  className={`relative w-11 h-11 rounded-full bg-white border border-surface-container-high flex items-center justify-center overflow-hidden shrink-0`}
                                >
                                  <span
                                    className={`material-symbols-rounded text-headline-md icon-filled ${visual.textClass}`}
                                    aria-hidden="true"
                                  >
                                    {visual.icon}
                                  </span>
                                </span>
                              )}

                              {/* Palabra en náhuat nítida */}
                              <span
                                lang="es"
                                className={`font-headline font-bold ${getLoteriaCellWordClass(
                                  item.nahuat,
                                )} leading-tight text-on-surface break-words hyphens-auto w-full`}
                              >
                                {item.nahuat}
                              </span>

                              <span
                                lang="es"
                                className="font-body text-[10px] sm:text-[11px] text-on-surface-muted leading-tight break-words hyphens-auto w-full"
                              >
                                {item.espanol}
                              </span>
                            </div>

                            {/* Barra inferior de acento */}
                            <div
                              className={`h-0.5 w-full shrink-0 ${visual.accentBarClass} opacity-65`}
                            />
                          </div>

                          {/* Ficha artesanal redonda estilo barro/terracota */}
                          {isMarked && (
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-0 flex items-center justify-center"
                            >
                              <span className="w-12 h-12 rounded-full bg-coral border-2 border-white shadow-md flex items-center justify-center animate-chip-bounce">
                                <span className="w-8 h-8 rounded-full border border-dashed border-white/80 flex items-center justify-center">
                                  <span className="material-symbols-rounded text-title-lg text-white icon-filled">
                                    grain
                                  </span>
                                </span>
                              </span>
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* 2) MEMORAMA */}
          {activeTab === 'memorama' && (
            <section
              key={activeTab}
              className="rounded-2xl bg-white border border-surface-container-high shadow-card p-lg md:p-xl flex flex-col gap-lg animate-fade-slide-in print:hidden"
            >
              <div className="flex flex-wrap items-center justify-between gap-md">
                <div className="flex flex-col gap-xs">
                  <h2 className="font-headline text-headline-md text-on-surface">
                    Memorama Náhuat – Español
                  </h2>
                  <p className="font-body text-body-md text-on-surface-muted">
                    Encuentra los 6 pares del tema seleccionado
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-sm">
                  <span className="inline-flex items-center gap-xs px-md py-xs rounded-full bg-mar-tint border border-mar/25 font-label text-label-md text-mar-text tabular-nums">
                    <span className="material-symbols-rounded text-title-lg" aria-hidden="true">
                      touch_app
                    </span>
                    <span>Intentos: {memoramaAttempts}</span>
                  </span>
                  <span className="inline-flex items-center gap-xs px-md py-xs rounded-full bg-mar-tint border border-mar/25 font-label text-label-md text-mar-text tabular-nums">
                    <span className="material-symbols-rounded text-title-lg" aria-hidden="true">
                      timer
                    </span>
                    <span>{formatSeconds(memoramaSeconds)}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => startMemoramaGame(vocabulario, memoramaTema)}
                    className="inline-flex items-center gap-xs px-md py-xs rounded-xl bg-mar text-white border border-mar font-label text-label-md hover:bg-mar-deep transition-colors"
                  >
                    <span className="material-symbols-rounded text-title-lg" aria-hidden="true">
                      refresh
                    </span>
                    <span>Reiniciar</span>
                  </button>
                </div>
              </div>

              {/* Selector de tema */}
              <div className="flex flex-wrap gap-xs">
                {MEMORAMA_TEMAS.map((tema) => (
                  <button
                    key={tema.id}
                    type="button"
                    onClick={() => handleSelectTema(tema.id)}
                    className={`px-md py-xs rounded-full border font-label text-label-md transition-colors ${
                      memoramaTema === tema.id
                        ? 'bg-mar text-white border-mar'
                        : 'bg-surface text-on-surface border-surface-container-high hover:border-mar/50 hover:bg-mar-tint/40'
                    }`}
                  >
                    {tema.label}
                  </button>
                ))}
              </div>

              {memoramaWon && (
                <div className="rounded-xl bg-selva-tint border border-selva/35 p-md flex flex-wrap items-center justify-between gap-sm text-selva-text animate-victory-card">
                  <div className="flex items-center gap-sm">
                    <span
                      className="material-symbols-rounded text-headline-lg icon-filled"
                      aria-hidden="true"
                    >
                      emoji_events
                    </span>
                    <div>
                      <p className="font-headline text-title-lg">Memorama completado</p>
                      <p className="font-body text-body-md">
                        6 pares encontrados en {memoramaAttempts} intentos y{' '}
                        {formatSeconds(memoramaSeconds)}.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => startMemoramaGame(vocabulario, memoramaTema)}
                    className="px-md py-sm rounded-xl bg-selva text-white border border-selva font-label text-label-md hover:bg-selva-deep transition-colors"
                  >
                    Jugar de nuevo
                  </button>
                </div>
              )}

              {/* 12 cartas con giro 3D */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-md">
                {memoramaCards.map((card) => {
                  const isFlipped = flippedUids.includes(card.uid);
                  const isMatched = matchedPairIds.includes(card.pairId);
                  const revealed = isFlipped || isMatched;

                  return (
                    <div
                      key={card.uid}
                      className="min-h-[204px] sm:min-h-[214px]"
                      style={{ perspective: '900px' }}
                    >
                      <div
                        className="relative w-full h-full min-h-[204px] sm:min-h-[214px] transition-transform duration-500"
                        style={{
                          transformStyle: 'preserve-3d',
                          transform: revealed ? 'rotateY(180deg)' : 'rotateY(0deg)',
                        }}
                      >
                        {/* Cara trasera (oculta) */}
                        <button
                          type="button"
                          onClick={() => handleFlipMemoramaCard(card)}
                          aria-label="Voltear carta"
                          tabIndex={revealed ? -1 : 0}
                          className="absolute inset-0 w-full h-full rounded-xl border border-mar-deep/30 bg-mar text-white p-md flex flex-col items-center justify-center text-center gap-xs hover:bg-mar-deep transition-colors"
                          style={{ backfaceVisibility: 'hidden' }}
                        >
                          <span
                            className="material-symbols-rounded text-headline-lg"
                            aria-hidden="true"
                          >
                            help
                          </span>
                          <span className="font-label text-label-sm">Voltear</span>
                        </button>

                        {/* Cara frontal (revelada) */}
                        <div
                          className={`absolute inset-0 w-full h-full rounded-xl border p-sm flex flex-col items-center justify-center text-center gap-1.5 ${
                            isMatched
                              ? 'bg-selva-tint text-selva-text border-selva/40'
                              : 'bg-surface text-on-surface border-mar/40'
                          }`}
                          style={{
                            backfaceVisibility: 'hidden',
                            transform: 'rotateY(180deg)',
                          }}
                        >
                          <span className="px-sm py-0.5 rounded-full bg-white border border-surface-container-high text-on-surface-muted font-label text-[10px] uppercase">
                            {card.kind === 'nahuat' ? 'Náhuat' : 'Español'}
                          </span>

                          {card.colorHex ? (
                            <span
                              className="w-12 h-12 rounded-xl border border-on-surface/25 shadow-sm shrink-0"
                              style={{ backgroundColor: card.colorHex }}
                              aria-label={`Muestra de color ${card.text}`}
                            />
                          ) : (
                            card.kind === 'nahuat' &&
                            card.illustration && (
                              <div className="w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-lg bg-[#FFFBF2] border border-[#E5DED3] p-1 flex items-center justify-center overflow-hidden shrink-0">
                                <img
                                  src={card.illustration}
                                  alt={card.text}
                                  className="w-full h-full object-contain"
                                  loading="lazy"
                                />
                              </div>
                            )
                          )}

                          <span className="font-headline text-title-md sm:text-title-lg leading-tight break-words">
                            {card.text}
                          </span>

                          {card.subtext && (
                            <span className="font-body text-[11px] text-on-surface-muted leading-tight">
                              [{card.subtext}]
                            </span>
                          )}

                          {card.kind === 'nahuat' && (
                            <AudioButton
                              audioPath={card.audioPath}
                              phonetic={card.subtext}
                              label={`Escuchar ${card.text}`}
                              size="sm"
                              variant={isMatched ? 'selva' : 'mar'}
                            />
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* 3) ACERTIJOS DE FAMILIA (¿AK HIN?) */}
          {activeTab === 'acertijos' && (
            <section
              key={activeTab}
              className="rounded-2xl bg-white border border-surface-container-high shadow-card p-lg md:p-xl flex flex-col gap-lg animate-fade-slide-in print:hidden"
            >
              <div className="flex flex-wrap items-center justify-between gap-md">
                <div>
                  <h2 className="font-headline text-headline-md text-on-surface">
                    Acertijos de Familia (¿Ak hin?)
                  </h2>
                  <p className="font-body text-body-md text-on-surface-muted">
                    Responde los {acertijos.length} acertijos sobre parentesco en náhuat
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-sm">
                  <span className="px-md py-xs rounded-full bg-bugambilia-tint border border-bugambilia/25 font-label text-label-md text-bugambilia-text tabular-nums">
                    Puntos: {acertijoScore}
                  </span>
                  <span className="px-md py-xs rounded-full bg-bugambilia-tint border border-bugambilia/25 font-label text-label-md text-bugambilia-text tabular-nums">
                    Racha: {acertijoStreak}
                  </span>
                </div>
              </div>

              {acertijoFinished ? (
                <div className="rounded-xl bg-surface border border-surface-container-high p-xl flex flex-col items-center text-center gap-md animate-victory-card">
                  <span
                    className="material-symbols-rounded text-display-lg text-bugambilia icon-filled"
                    aria-hidden="true"
                  >
                    workspace_premium
                  </span>
                  <h3 className="font-display text-headline-lg-mobile md:text-headline-lg text-on-surface">
                    Completaste los {acertijos.length} acertijos
                  </h3>
                  <p className="font-body text-body-lg text-on-surface-muted">
                    Puntaje final: <strong className="tabular-nums text-on-surface">{acertijoScore}</strong> puntos
                  </p>
                  <button
                    type="button"
                    onClick={() => startAcertijosGame(acertijos)}
                    className="inline-flex items-center gap-xs px-lg py-sm rounded-xl bg-bugambilia text-white border border-bugambilia font-label text-label-md hover:bg-bugambilia-deep transition-colors"
                  >
                    <span className="material-symbols-rounded text-title-lg" aria-hidden="true">
                      refresh
                    </span>
                    <span>Volver a intentar</span>
                  </button>
                </div>
              ) : currentAcertijo ? (
                <div className="rounded-xl bg-surface border border-surface-container-high p-lg flex flex-col gap-lg">
                  {/* Barra de progreso visual */}
                  <div className="flex flex-col gap-xs">
                    <div className="flex items-center justify-between gap-sm">
                      <span className="px-md py-xs rounded-full bg-bugambilia-tint text-bugambilia-text font-label text-label-sm tabular-nums">
                        Acertijo {acertijoIndex + 1} / {acertijos.length}
                      </span>
                      <span className="font-label text-label-sm text-bugambilia-text tabular-nums">
                        {acertijoProgressPct}%
                      </span>
                    </div>
                    <div
                      role="progressbar"
                      aria-label="Progreso de acertijos"
                      aria-valuenow={acertijoIndex + 1}
                      aria-valuemin={1}
                      aria-valuemax={Math.max(1, acertijos.length)}
                      className="w-full h-2.5 rounded-full bg-bugambilia-tint border border-bugambilia/25 overflow-hidden"
                    >
                      <div
                        className="h-full rounded-full bg-bugambilia transition-all duration-300"
                        style={{ width: `${acertijoProgressPct}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex flex-col gap-xs">
                    <p className="font-display text-headline-lg-mobile md:text-headline-lg text-on-surface">
                      {currentAcertijo.pregunta_nahuat}
                    </p>
                    <p className="font-body text-body-lg text-on-surface-muted">
                      {currentAcertijo.pregunta_espanol}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-sm">
                    {acertijoOptions.map((option) => {
                      const isChosen = selectedOption === option;
                      const isCorrect = option === currentAcertijo.respuesta_correcta;
                      const showResult = selectedOption !== null;

                      let btnStyle =
                        'bg-white text-on-surface border-surface-container-high hover:border-bugambilia/60 hover:bg-bugambilia-tint/30';
                      if (showResult && isCorrect) {
                        btnStyle = 'bg-selva-tint text-selva-text border-selva animate-correct-pulse';
                      } else if (showResult && isChosen && !isCorrect) {
                        btnStyle = 'bg-coral-tint text-coral-text border-coral animate-shake';
                      }

                      return (
                        <button
                          key={option}
                          type="button"
                          disabled={showResult}
                          onClick={() => handleAnswerAcertijo(option)}
                          className={`rounded-xl border p-md text-left font-headline text-title-lg transition-colors ${btnStyle}`}
                        >
                          {option}
                        </button>
                      );
                    })}
                  </div>

                  {selectedOption !== null && (
                    <div className="flex flex-wrap items-center justify-between gap-md pt-sm border-t border-surface-container-high">
                      <div className="flex items-center gap-sm">
                        <span
                          className={`material-symbols-rounded text-headline-md icon-filled ${
                            selectedOption === currentAcertijo.respuesta_correcta
                              ? 'text-selva'
                              : 'text-coral'
                          }`}
                          aria-hidden="true"
                        >
                          {selectedOption === currentAcertijo.respuesta_correcta
                            ? 'check_circle'
                            : 'cancel'}
                        </span>
                        <p className="font-body text-body-md text-on-surface">
                          {selectedOption === currentAcertijo.respuesta_correcta
                            ? `Correcto: ${currentAcertijo.respuesta_correcta} (${currentAcertijo.traduccion_respuesta}).`
                            : `Respuesta correcta: ${currentAcertijo.respuesta_correcta} (${currentAcertijo.traduccion_respuesta}).`}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={handleNextAcertijo}
                        className="inline-flex items-center gap-xs px-lg py-sm rounded-xl bg-bugambilia text-white border border-bugambilia font-label text-label-md hover:bg-bugambilia-deep transition-colors"
                      >
                        <span>
                          {acertijoIndex + 1 >= acertijos.length ? 'Finalizar' : 'Siguiente'}
                        </span>
                        <span className="material-symbols-rounded text-title-lg" aria-hidden="true">
                          arrow_forward
                        </span>
                      </button>
                    </div>
                  )}
                </div>
              ) : null}
            </section>
          )}
        </>
      )}

      {/* Panel inferior: Mis puntajes (localStorage) + Top del grupo (Supabase) */}
      <section className="rounded-2xl bg-white border border-surface-container-high shadow-card p-lg md:p-xl flex flex-col gap-md print:hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-md">
          <div className="flex flex-wrap items-center gap-md">
            <div className="flex items-center gap-sm">
              <span
                className="material-symbols-rounded text-headline-lg text-maiz-deep icon-filled"
                aria-hidden="true"
              >
                emoji_events
              </span>
              <h2 className="font-headline text-headline-md text-on-surface">
                {scoreView === 'mis_puntajes' ? 'Mis puntajes' : 'Top del grupo'}
              </h2>
            </div>

            <div
              role="tablist"
              aria-label="Vista de puntajes"
              className="inline-flex items-center rounded-full bg-surface-warm p-1 border border-surface-container-high"
            >
              <button
                type="button"
                role="tab"
                aria-selected={scoreView === 'mis_puntajes'}
                onClick={() => setScoreView('mis_puntajes')}
                className={`px-md py-xs rounded-full font-label text-label-sm transition-colors cursor-pointer ${
                  scoreView === 'mis_puntajes'
                    ? 'bg-selva-deep text-white shadow-sm'
                    : 'text-on-surface-muted hover:text-on-surface'
                }`}
              >
                Mis puntajes
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={scoreView === 'top_grupo'}
                onClick={() => setScoreView('top_grupo')}
                className={`px-md py-xs rounded-full font-label text-label-sm transition-colors cursor-pointer ${
                  scoreView === 'top_grupo'
                    ? 'bg-maiz-deep text-white shadow-sm'
                    : 'text-on-surface-muted hover:text-on-surface'
                }`}
              >
                Top del grupo
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-xs">
            {(
              [
                { id: 'todos', label: 'Todos' },
                { id: 'loteria', label: 'Lotería' },
                { id: 'memorama', label: 'Memorama' },
                { id: 'acertijos', label: 'Acertijos' },
              ] as { id: FiltroPuntaje; label: string }[]
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => handleFilterPuntajeChange(f.id)}
                className={`px-md py-xs rounded-full border font-label text-label-sm transition-colors cursor-pointer ${
                  filtroPuntaje === f.id
                    ? 'bg-maiz-deep text-white border-maiz-deep'
                    : 'bg-surface text-on-surface-muted border-surface-container-high hover:border-maiz-deep/60 hover:text-on-surface'
                }`}
              >
                {f.label}
              </button>
            ))}

            {scoreView === 'top_grupo' && (
              <button
                type="button"
                onClick={() => void loadPuntajes(filtroPuntaje)}
                disabled={loadingPuntajes}
                className="inline-flex items-center gap-xs px-md py-xs rounded-full border border-surface-container-high bg-surface text-on-surface font-label text-label-sm hover:border-maiz-deep/60 hover:bg-maiz-tint/40 disabled:opacity-60 transition-colors cursor-pointer"
                aria-label="Actualizar puntajes del grupo"
              >
                <span
                  className={`material-symbols-rounded text-title-md ${
                    loadingPuntajes ? 'animate-spin' : ''
                  }`}
                  aria-hidden="true"
                >
                  refresh
                </span>
                <span>Actualizar</span>
              </button>
            )}
          </div>
        </div>

        {scoreView === 'mis_puntajes' ? (
          <div key="mis_puntajes" className="flex flex-col gap-md animate-fade-slide-in">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-sm">
              {(
                [
                  { id: 'loteria', label: 'Mejor Lotería', tone: 'bg-coral-tint text-coral-text border-coral/25' },
                  { id: 'memorama', label: 'Mejor Memorama', tone: 'bg-mar-tint text-mar-text border-mar/25' },
                  { id: 'acertijos', label: 'Mejor Acertijos', tone: 'bg-bugambilia-tint text-bugambilia-text border-bugambilia/25' },
                ] as { id: JuegoTab; label: string; tone: string }[]
              ).map((rec) => (
                <div
                  key={rec.id}
                  className={`rounded-xl border px-md py-sm flex items-center justify-between gap-sm ${rec.tone}`}
                >
                  <span className="font-label text-label-sm">{rec.label}</span>
                  <span className="font-display text-title-lg tabular-nums">
                    {personalBestByGame[rec.id] !== null ? `${personalBestByGame[rec.id]} pts` : '—'}
                  </span>
                </div>
              ))}
            </div>

            {filteredLocalScores.length === 0 ? (
              <p className="font-body text-body-md text-on-surface-muted">
                Aún no tienes partidas guardadas en este dispositivo para este filtro. Termina un juego para registrar tu récord personal.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-sm">
                {filteredLocalScores.slice(0, 10).map((entry, idx) => (
                  <div
                    key={entry.id}
                    className="rounded-xl bg-surface border border-surface-container-high px-md py-sm flex items-center justify-between gap-md"
                  >
                    <div className="flex items-center gap-sm">
                      <span className="w-8 h-8 rounded-full bg-selva-tint text-selva-text font-label text-label-md flex items-center justify-center tabular-nums">
                        {idx + 1}
                      </span>
                      <div>
                        <p className="font-headline text-title-lg text-on-surface">
                          {JUEGO_LABEL[entry.juego]}
                        </p>
                        <p className="font-label text-label-sm text-on-surface-muted">
                          {formatShortDate(entry.fecha)}
                          {typeof entry.tiempo_seg === 'number'
                            ? ` · ${formatSeconds(entry.tiempo_seg)}`
                            : ''}
                        </p>
                      </div>
                    </div>
                    <span className="px-md py-xs rounded-full bg-selva-tint text-selva-text border border-selva/25 font-label text-label-md tabular-nums">
                      {entry.puntaje} pts
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div key="top_grupo" className="animate-fade-slide-in">
            {loadingPuntajes ? (
              <p className="font-body text-body-md text-on-surface-muted">
                Actualizando puntajes del grupo...
              </p>
            ) : puntajes.length === 0 ? (
              <p className="font-body text-body-md text-on-surface-muted">
                Aún no hay puntajes registrados para este filtro.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-sm">
                {puntajes.map((p, idx) => (
                  <div
                    key={p.id}
                    className="rounded-xl bg-surface border border-surface-container-high px-md py-sm flex items-center justify-between gap-md"
                  >
                    <div className="flex items-center gap-sm">
                      <span className="w-8 h-8 rounded-full bg-maiz-tint text-maiz-text font-label text-label-md flex items-center justify-center tabular-nums">
                        {idx + 1}
                      </span>
                      <div>
                        <p className="font-headline text-title-lg text-on-surface">
                          {p.nombre_jugador}
                        </p>
                        <p className="font-label text-label-sm text-on-surface-muted uppercase">
                          {p.juego}
                          {typeof p.tiempo_seg === 'number'
                            ? ` · ${formatSeconds(p.tiempo_seg)}`
                            : ''}
                        </p>
                      </div>
                    </div>
                    <span className="px-md py-xs rounded-full bg-maiz-tint text-maiz-text border border-maiz-deep/25 font-label text-label-md tabular-nums">
                      {p.puntaje} pts
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Hoja imprimible de Lotería (Carta: tableros 3x4 o baraja recortable 3x3) */}
      <section
        ref={printContainerRef}
        id="loteria-print-sheet"
        className="loteria-print-root hidden print:block"
        aria-label={
          printMode === 'boards'
            ? 'Tableros de Lotería para imprimir'
            : 'Baraja de cartas de Lotería para recortar'
        }
      >
        {printMode === 'boards'
          ? boardsToPrint.map((cards, boardIdx) => {
              const boardNumber = boardIdx + 1;
              return (
                <div key={`print-board-page-${boardNumber}`} className="loteria-print-page">
                  <article
                    style={{
                      width: '176mm',
                      height: '244mm',
                      margin: '0 auto',
                      padding: '5mm',
                      border: '1.5pt solid #B84A32',
                      borderRadius: '4mm',
                      backgroundColor: '#FFFFFF',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      overflow: 'hidden',
                    }}
                  >
                    {/* Encabezado compacto (~18mm) */}
                    <header
                      style={{
                        height: '18mm',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '3mm',
                        borderBottom: '1pt solid #E5DDD4',
                        paddingBottom: '2mm',
                        overflow: 'hidden',
                      }}
                    >
                      <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                        <h2
                          className="font-display"
                          style={{
                            fontSize: '13.5pt',
                            lineHeight: 1.15,
                            color: '#1E1B18',
                            margin: 0,
                          }}
                        >
                          Nawatahtol Pajapan · Lotería Nivel I
                        </h2>
                        <p
                          className="font-body"
                          style={{
                            fontSize: '8pt',
                            lineHeight: 1.25,
                            color: '#5C554E',
                            margin: '1mm 0 0 0',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {activeMazoLabel} · {activeModalidadLabel} · 12 casillas (3×4)
                        </p>
                      </div>

                      <div
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'flex-end',
                          gap: '1.5mm',
                          flexShrink: 0,
                        }}
                      >
                        <span
                          className="font-label tabular-nums"
                          style={{
                            backgroundColor: '#B84A32',
                            color: '#FFFFFF',
                            fontSize: '8.5pt',
                            padding: '1mm 3mm',
                            borderRadius: '999px',
                            lineHeight: 1.1,
                          }}
                        >
                          Tablero #{boardNumber} de {boardsToPrint.length}
                        </span>
                        <span
                          className="font-body"
                          style={{
                            fontSize: '8pt',
                            color: '#3A3530',
                            lineHeight: 1.1,
                          }}
                        >
                          Nombre: __________________
                        </span>
                      </div>
                    </header>

                    {/* Cuadrícula fija 3x4 (204mm) */}
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(3, 1fr)',
                        gridTemplateRows: 'repeat(4, 1fr)',
                        gap: '3.5mm',
                        height: '204mm',
                      }}
                    >
                      {cards.map((item, cellIdx) => {
                        const visual = getCategoryVisual(item.categoria);
                        const colorSwatch = getColorSwatchHex(item.nahuat);
                        const cardIllustration = getLoteriaIllustration(item.nahuat);

                        return (
                          <div
                            key={`b${boardNumber}-c${item.id}-${cellIdx}`}
                            style={{
                              border: '1pt solid #B84A32',
                              borderRadius: '2.5mm',
                              padding: '1mm',
                              backgroundColor: '#FFFFFF',
                              overflow: 'hidden',
                              breakInside: 'avoid',
                              pageBreakInside: 'avoid',
                              display: 'flex',
                              flexDirection: 'column',
                            }}
                          >
                            <div
                              style={{
                                flex: 1,
                                border: '0.6pt dashed #D6CBC0',
                                borderRadius: '1.8mm',
                                padding: '1.5mm 1.5mm 1mm 1.5mm',
                                backgroundColor: '#FFFFFF',
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                textAlign: 'center',
                                overflow: 'hidden',
                              }}
                            >
                              <div
                                style={{
                                  width: '100%',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'space-between',
                                  gap: '1mm',
                                }}
                              >
                                <span
                                  className="font-label tabular-nums"
                                  style={{
                                    fontSize: '7pt',
                                    lineHeight: 1,
                                    padding: '0.6mm 1.4mm',
                                    borderRadius: '1mm',
                                    backgroundColor: '#F5ECE6',
                                    color: '#7A2E1D',
                                  }}
                                >
                                  {formatCardNumber(cellIdx + 1)}
                                </span>
                                <span
                                  className="font-label"
                                  style={{
                                    fontSize: '6.5pt',
                                    lineHeight: 1,
                                    textTransform: 'uppercase',
                                    color: '#6E665E',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                    whiteSpace: 'nowrap',
                                  }}
                                >
                                  {colorSwatch ? 'Color' : visual.label}
                                </span>
                              </div>

                              {cardIllustration ? (
                                <div
                                  style={{
                                    width: '28mm',
                                    height: '28mm',
                                    backgroundColor: '#FFFBF2',
                                    border: '0.5pt solid #E5DDD4',
                                    borderRadius: '2mm',
                                    padding: '1mm',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    overflow: 'hidden',
                                    flexShrink: 0,
                                  }}
                                >
                                  <img
                                    src={cardIllustration}
                                    alt={`Ilustración de ${item.nahuat}`}
                                    style={{
                                      width: '100%',
                                      height: '100%',
                                      objectFit: 'contain',
                                      display: 'block',
                                    }}
                                  />
                                </div>
                              ) : colorSwatch ? (
                                <div
                                  style={{
                                    width: '18mm',
                                    height: '18mm',
                                    borderRadius: '999px',
                                    padding: '1mm',
                                    border: '0.75pt solid #B84A32',
                                    backgroundColor: '#FFFFFF',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    flexShrink: 0,
                                  }}
                                >
                                  <span
                                    style={{
                                      width: '100%',
                                      height: '100%',
                                      borderRadius: '999px',
                                      border: '0.5pt solid #9A9188',
                                      backgroundColor: colorSwatch,
                                      display: 'block',
                                    }}
                                  />
                                </div>
                              ) : (
                                <div
                                  style={{
                                    width: '18mm',
                                    height: '18mm',
                                    borderRadius: '999px',
                                    border: '0.75pt solid #D6CBC0',
                                    backgroundColor: '#FFFBF2',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    flexShrink: 0,
                                  }}
                                >
                                  <span
                                    className={`material-symbols-rounded icon-filled ${visual.textClass}`}
                                    style={{ fontSize: '20pt' }}
                                    aria-hidden="true"
                                  >
                                    {visual.icon}
                                  </span>
                                </div>
                              )}

                              <div style={{ width: '100%', overflow: 'hidden' }}>
                                <div
                                  lang="es"
                                  className="font-headline"
                                  style={{
                                    fontSize: '10.5pt',
                                    fontWeight: 700,
                                    lineHeight: 1.1,
                                    color: '#1E1B18',
                                    overflowWrap: 'break-word',
                                  }}
                                >
                                  {item.nahuat}
                                </div>
                                <div
                                  lang="es"
                                  className="font-body"
                                  style={{
                                    fontSize: '8pt',
                                    lineHeight: 1.15,
                                    color: '#5C554E',
                                    marginTop: '0.5mm',
                                    overflowWrap: 'break-word',
                                  }}
                                >
                                  {item.espanol}
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Pie compacto (~6mm) */}
                    <footer
                      className="font-body"
                      style={{
                        height: '6mm',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderTop: '0.75pt solid #E5DDD4',
                        paddingTop: '1mm',
                        fontSize: '7.5pt',
                        color: '#6E665E',
                        textAlign: 'center',
                      }}
                    >
                      AVELI · Mtro. Félix Antonio Jáuregui · Pajapan, Veracruz
                    </footer>
                  </article>
                </div>
              );
            })
          : deckPrintPages.map((pageCards, pageIdx) => (
              <div
                key={`print-deck-page-${pageIdx}`}
                className="loteria-print-page"
                style={{ justifyContent: 'flex-start', gap: '3.5mm' }}
              >
                {/* Encabezado de página de baraja (~11mm) */}
                <header
                  style={{
                    height: '11mm',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '3mm',
                    borderBottom: '1pt solid #E5DDD4',
                    paddingBottom: '1.5mm',
                    overflow: 'hidden',
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                    <h2
                      className="font-display"
                      style={{
                        fontSize: '11.5pt',
                        lineHeight: 1.15,
                        color: '#1E1B18',
                        margin: 0,
                      }}
                    >
                      Baraja de Lotería · Nawatahtol Pajapan
                    </h2>
                    <p
                      className="font-body"
                      style={{
                        fontSize: '7.5pt',
                        lineHeight: 1.2,
                        color: '#5C554E',
                        margin: 0,
                      }}
                    >
                      {activeMazoLabel}
                    </p>
                  </div>
                  <span
                    className="font-label"
                    style={{
                      fontSize: '8pt',
                      color: '#5C554E',
                      flexShrink: 0,
                    }}
                  >
                    Recortar por la línea punteada · Hoja {pageIdx + 1} de {deckPrintPages.length}
                  </span>
                </header>

                {/* Cuadrícula fija 3x3 de cartas (59mm x 73mm) */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(3, 59mm)',
                    gridTemplateRows: 'repeat(3, 73mm)',
                    gap: '3.5mm',
                    justifyContent: 'center',
                  }}
                >
                  {pageCards.map(({ cardNumber, item }) => {
                    const visual = getCategoryVisual(item.categoria);
                    const colorSwatch = getColorSwatchHex(item.nahuat);
                    const cardIllustration = getLoteriaIllustration(item.nahuat);

                    return (
                      <article
                        key={`deck-card-${item.id}-${cardNumber}`}
                        style={{
                          width: '59mm',
                          height: '73mm',
                          border: '0.75pt dashed #B8AFA3',
                          padding: '2mm',
                          backgroundColor: '#FFFFFF',
                          overflow: 'hidden',
                          breakInside: 'avoid',
                          pageBreakInside: 'avoid',
                          display: 'flex',
                          flexDirection: 'column',
                        }}
                      >
                        <div
                          style={{
                            flex: 1,
                            border: '1pt solid #B84A32',
                            borderRadius: '2.5mm',
                            padding: '2mm',
                            backgroundColor: '#FFFFFF',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            textAlign: 'center',
                            overflow: 'hidden',
                          }}
                        >
                          <div
                            style={{
                              width: '100%',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: '1mm',
                            }}
                          >
                            <span
                              className="font-label tabular-nums"
                              style={{
                                fontSize: '7.5pt',
                                lineHeight: 1,
                                padding: '0.7mm 1.6mm',
                                borderRadius: '1mm',
                                backgroundColor: '#B84A32',
                                color: '#FFFFFF',
                              }}
                            >
                              {formatCardNumber(cardNumber)}
                            </span>
                            <span
                              className="font-label"
                              style={{
                                fontSize: '6.5pt',
                                lineHeight: 1,
                                textTransform: 'uppercase',
                                color: '#6E665E',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {colorSwatch ? 'Color' : visual.label}
                            </span>
                          </div>

                          {cardIllustration ? (
                            <div
                              style={{
                                width: '38mm',
                                height: '38mm',
                                backgroundColor: '#FFFBF2',
                                border: '0.5pt solid #E5DDD4',
                                borderRadius: '2.5mm',
                                padding: '1.5mm',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                overflow: 'hidden',
                                flexShrink: 0,
                              }}
                            >
                              <img
                                src={cardIllustration}
                                alt={`Ilustración de ${item.nahuat}`}
                                style={{
                                  width: '100%',
                                  height: '100%',
                                  objectFit: 'contain',
                                  display: 'block',
                                }}
                              />
                            </div>
                          ) : colorSwatch ? (
                            <div
                              style={{
                                width: '24mm',
                                height: '24mm',
                                borderRadius: '999px',
                                padding: '1.5mm',
                                border: '1pt solid #B84A32',
                                backgroundColor: '#FFFFFF',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0,
                              }}
                            >
                              <span
                                style={{
                                  width: '100%',
                                  height: '100%',
                                  borderRadius: '999px',
                                  border: '0.5pt solid #9A9188',
                                  backgroundColor: colorSwatch,
                                  display: 'block',
                                }}
                              />
                            </div>
                          ) : (
                            <div
                              style={{
                                width: '24mm',
                                height: '24mm',
                                borderRadius: '999px',
                                border: '0.75pt solid #D6CBC0',
                                backgroundColor: '#FFFBF2',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0,
                              }}
                            >
                              <span
                                className={`material-symbols-rounded icon-filled ${visual.textClass}`}
                                style={{ fontSize: '26pt' }}
                                aria-hidden="true"
                              >
                                {visual.icon}
                              </span>
                            </div>
                          )}

                          <div style={{ width: '100%', overflow: 'hidden' }}>
                            <div
                              lang="es"
                              className="font-headline"
                              style={{
                                fontSize: '11.5pt',
                                fontWeight: 700,
                                lineHeight: 1.1,
                                color: '#1E1B18',
                                overflowWrap: 'break-word',
                              }}
                            >
                              {item.nahuat}
                            </div>
                            {item.fonetica && (
                              <div
                                className="font-body"
                                style={{
                                  fontSize: '7.5pt',
                                  lineHeight: 1.15,
                                  color: '#6E665E',
                                  marginTop: '0.4mm',
                                  overflowWrap: 'break-word',
                                }}
                              >
                                [{item.fonetica}]
                              </div>
                            )}
                            <div
                              lang="es"
                              className="font-body"
                              style={{
                                fontSize: '8.5pt',
                                lineHeight: 1.15,
                                color: '#4A4642',
                                marginTop: '0.5mm',
                                overflowWrap: 'break-word',
                              }}
                            >
                              {item.espanol}
                            </div>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            ))}
      </section>
    </main>
  );
}
