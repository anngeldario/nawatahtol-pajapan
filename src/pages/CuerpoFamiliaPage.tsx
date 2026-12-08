import { type MouseEvent, Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AudioButton } from '../components/AudioButton';
import { useProgress } from '../context/ProgressContext';
import { FALLBACK_VOCABULARIO } from '../data/fallbackData';
import { getVocabulario } from '../lib/supabase';
import type { VocabularioItem } from '../types/nahuat';

const Cuerpo3DViewer = lazy(() =>
  import('../components/Cuerpo3DViewer').then((m) => ({ default: m.Cuerpo3DViewer })),
);

type TabKey = 'cuerpo' | 'colores' | 'familia';
type BodyZone = 'Todas' | 'Cabeza y cara' | 'Tronco' | 'Extremidades' | 'Dedos y uña (tosti)';
type AtlasPlateKey = 'general' | 'rostro' | 'mano' | 'pie';
type AtlasMode = 'explorar' | 'reto' | '3d';
type FamilyFilter = 'todos' | 'ogixtimeh' | 'soatkeh';
type AnimalKey = 'gawáh' | 'tzapapio' | 'masat' | 'pelo' | 'topoh';

const BODY_ZONES: BodyZone[] = [
  'Todas',
  'Cabeza y cara',
  'Tronco',
  'Extremidades',
  'Dedos y uña (tosti)',
];

const HEAD_WORDS = new Set([
  'Totzontegon',
  'Totzongal',
  'Toixtzon',
  'Toixtzohmió',
  'Toixtololo',
  'Tonagas',
  'Toyak',
  'Toten',
  'Toixyol',
  'Toixpan',
  'Toixtolopoyo',
  'Togante',
  'Totan',
  'Totenbetaxo',
  'Totentolopoyo',
]);

const TRUNK_WORDS = new Set([
  'Togex',
  'Toelpan',
  'Toahkol',
  'Tochichiwal',
  'Toxik',
  'Tohti',
]);

const FINGER_WORDS = new Set([
  'Weymahpil',
  'Nextilmahpil',
  'Tahkomahpil',
  'Gosmahpil',
  'Pilmahpil',
  'Tosti',
  'Tomahpilwan',
  'Tokximahpilwan',
]);

function getBodyZone(nahuat: string): Exclude<BodyZone, 'Todas'> {
  if (HEAD_WORDS.has(nahuat)) return 'Cabeza y cara';
  if (TRUNK_WORDS.has(nahuat)) return 'Tronco';
  if (FINGER_WORDS.has(nahuat)) return 'Dedos y uña (tosti)';
  return 'Extremidades';
}

interface AtlasPlateConfig {
  key: AtlasPlateKey;
  label: string;
  subtitle: string;
  image: string;
  icon: string;
}

const ATLAS_PLATES: AtlasPlateConfig[] = [
  {
    key: 'general',
    label: 'Cuerpo general',
    subtitle: 'Tronco y extremidades',
    image: '/illustrations/cuerpo-general.png',
    icon: 'accessibility_new',
  },
  {
    key: 'rostro',
    label: 'Rostro',
    subtitle: 'Cabeza y cara',
    image: '/illustrations/cuerpo-rostro.png',
    icon: 'face',
  },
  {
    key: 'mano',
    label: 'Mano',
    subtitle: 'Palma, dedos y uña',
    image: '/illustrations/cuerpo-mano.png',
    icon: 'back_hand',
  },
  {
    key: 'pie',
    label: 'Pie',
    subtitle: 'Pie y dedos del pie',
    image: '/illustrations/cuerpo-pie.png',
    icon: 'footprint',
  },
];

interface AtlasPoint {
  id: number;
  nahuat: string;
  plate: AtlasPlateKey;
  x: number;
  y: number;
}

const ATLAS_POINTS: AtlasPoint[] = [
  // general (10)
  { id: 1, nahuat: 'Togex', plate: 'general', x: 50, y: 26 },
  { id: 2, nahuat: 'Toahkol', plate: 'general', x: 44, y: 31.5 },
  { id: 3, nahuat: 'Toelpan', plate: 'general', x: 50, y: 37 },
  { id: 4, nahuat: 'Tochichiwal', plate: 'general', x: 45, y: 39 },
  { id: 5, nahuat: 'Tomatolopoyo', plate: 'general', x: 40.5, y: 42.5 },
  { id: 6, nahuat: 'Tohti', plate: 'general', x: 50, y: 46 },
  { id: 7, nahuat: 'Toxik', plate: 'general', x: 50, y: 53 },
  { id: 8, nahuat: 'Tometz', plate: 'general', x: 45, y: 66 },
  { id: 9, nahuat: 'Togospan', plate: 'general', x: 55, y: 76 },
  { id: 10, nahuat: 'Totamba', plate: 'general', x: 44, y: 84 },
  // rostro (15)
  { id: 11, nahuat: 'Totzontegon', plate: 'rostro', x: 50, y: 11 },
  { id: 12, nahuat: 'Totzongal', plate: 'rostro', x: 34, y: 22 },
  { id: 13, nahuat: 'Toixpan', plate: 'rostro', x: 50, y: 29 },
  { id: 14, nahuat: 'Toixtzon', plate: 'rostro', x: 40, y: 36 },
  { id: 15, nahuat: 'Toixtzohmió', plate: 'rostro', x: 64.5, y: 40.5 },
  { id: 16, nahuat: 'Toixtololo', plate: 'rostro', x: 41, y: 45 },
  { id: 17, nahuat: 'Toixyol', plate: 'rostro', x: 58, y: 45 },
  { id: 18, nahuat: 'Tonagas', plate: 'rostro', x: 29, y: 50 },
  { id: 19, nahuat: 'Toixtolopoyo', plate: 'rostro', x: 63, y: 52 },
  { id: 20, nahuat: 'Toyak', plate: 'rostro', x: 50, y: 53 },
  { id: 21, nahuat: 'Togante', plate: 'rostro', x: 38, y: 56 },
  { id: 22, nahuat: 'Toten', plate: 'rostro', x: 41, y: 63 },
  { id: 23, nahuat: 'Totan', plate: 'rostro', x: 50, y: 63 },
  { id: 24, nahuat: 'Totenbetaxo', plate: 'rostro', x: 55, y: 67 },
  { id: 25, nahuat: 'Totentolopoyo', plate: 'rostro', x: 50, y: 74 },
  // mano (8)
  { id: 26, nahuat: 'Tosti', plate: 'mano', x: 50, y: 18 },
  { id: 27, nahuat: 'Nextilmahpil', plate: 'mano', x: 40, y: 24 },
  { id: 28, nahuat: 'Tahkomahpil', plate: 'mano', x: 50, y: 25 },
  { id: 29, nahuat: 'Gosmahpil', plate: 'mano', x: 60, y: 26 },
  { id: 30, nahuat: 'Pilmahpil', plate: 'mano', x: 68, y: 34 },
  { id: 31, nahuat: 'Tomahpilwan', plate: 'mano', x: 55, y: 39 },
  { id: 32, nahuat: 'Weymahpil', plate: 'mano', x: 30, y: 47 },
  { id: 33, nahuat: 'Tomakpal', plate: 'mano', x: 50, y: 58 },
  // pie (2)
  { id: 34, nahuat: 'Tokxi', plate: 'pie', x: 48, y: 66 },
  { id: 35, nahuat: 'Tokximahpilwan', plate: 'pie', x: 35, y: 81 },
];

const ATLAS_POINT_BY_WORD = new Map<string, AtlasPoint>(
  ATLAS_POINTS.map((pt) => [pt.nahuat, pt]),
);

const COLOR_SWATCHES: Record<string, { hex: string; border: string }> = {
  Chiltik: { hex: '#DC2626', border: '#991B1B' },
  Tahtaltik: { hex: '#78350F', border: '#451A03' },
  Xoxoktik: { hex: '#16A34A', border: '#14532D' },
  Axoxoktik: { hex: '#2563EB', border: '#1E3A8A' },
  Noxtik: { hex: '#7E22CE', border: '#581C87' },
  Pistik: { hex: '#1E1B18', border: '#000000' },
  Tenextik: { hex: '#6B7280', border: '#374151' },
  Aposa: { hex: '#EC4899', border: '#9D174D' },
  Achiltik: { hex: '#EA580C', border: '#9A3412' },
  Agostik: { hex: '#FDE047', border: '#CA8A04' },
  Atenextik: { hex: '#D1D5DB', border: '#6B7280' },
  Istak: { hex: '#FFFFFF', border: '#9CA3AF' },
  Gostik: { hex: '#F4B41A', border: '#B87E00' },
};

const COMBINER_ANIMALS: { nahuat: AnimalKey; espanol: string }[] = [
  { nahuat: 'gawáh', espanol: 'caballo' },
  { nahuat: 'tzapapio', espanol: 'pato' },
  { nahuat: 'masat', espanol: 'venado' },
  { nahuat: 'pelo', espanol: 'perro' },
  { nahuat: 'topoh', espanol: 'pescado' },
];

const MALE_FAMILY_WORDS = new Set([
  'Noknin',
  'Notah',
  'Notahwéh',
  'Nax',
  'Noogixpiltzin',
  'Nomon',
  'Notex',
  'Nowewehtzin',
  'Nowehkaiknin',
  'Nowehkatzó',
  'Nomontah',
  'Nochogo',
  'Noixwio',
]);

function AnimalSilhouette({
  animal,
  fill,
  stroke = '#1E1B18',
  className = 'w-full h-full',
}: {
  animal: AnimalKey;
  fill: string;
  stroke?: string;
  className?: string;
}) {
  const eyeFill = fill.toLowerCase() === '#1e1b18' ? '#F8FAFC' : '#1E1B18';

  if (animal === 'gawáh') {
    return (
      <svg viewBox="0 0 180 120" className={className} role="img" aria-label="Silueta de caballo">
        <path
          d="M36 74 C22 72 16 86 22 96 C26 90 32 86 38 82 Z"
          fill={fill}
          stroke={stroke}
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        <path
          d="M42 66 C48 54 78 52 104 54 L120 30 L126 18 L134 26 L152 34 C156 37 156 44 150 47 L134 50 L124 68 L128 104 L118 104 L112 78 L72 78 L66 104 L56 104 L58 76 L46 104 L38 104 L42 66 Z"
          fill={fill}
          stroke={stroke}
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        <circle cx="136" cy="34" r="3" fill={eyeFill} />
      </svg>
    );
  }

  if (animal === 'tzapapio') {
    return (
      <svg viewBox="0 0 180 120" className={className} role="img" aria-label="Silueta de pato">
        <path
          d="M78 90 L74 106 L64 106 M102 90 L106 106 L118 106"
          stroke={stroke}
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        <path
          d="M34 62 C38 78 58 92 90 92 C118 92 132 76 126 56 C122 44 128 34 126 26 C122 18 108 18 104 28 C100 38 104 48 94 54 C74 58 52 54 34 62 Z"
          fill={fill}
          stroke={stroke}
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        <path
          d="M126 28 L148 32 C152 34 150 40 144 40 L124 38 Z"
          fill={fill}
          stroke={stroke}
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        <circle cx="117" cy="29" r="3" fill={eyeFill} />
      </svg>
    );
  }

  if (animal === 'masat') {
    return (
      <svg viewBox="0 0 180 120" className={className} role="img" aria-label="Silueta de venado">
        <path
          d="M124 26 L120 12 M122 18 L113 15 M130 25 L138 11 M134 18 L143 16"
          stroke={stroke}
          strokeWidth="3.5"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M44 66 C52 54 84 52 108 54 L120 30 L132 24 L152 34 C155 37 154 43 148 45 L132 47 L122 66 L126 106 L118 106 L112 76 L72 76 L66 106 L58 106 L60 76 L48 106 L40 106 L46 72 L34 66 Z"
          fill={fill}
          stroke={stroke}
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        <circle cx="136" cy="34" r="3" fill={eyeFill} />
      </svg>
    );
  }

  if (animal === 'pelo') {
    return (
      <svg viewBox="0 0 180 120" className={className} role="img" aria-label="Silueta de perro">
        <path
          d="M44 68 C32 62 24 52 28 44 C34 46 38 56 48 62 Z"
          fill={fill}
          stroke={stroke}
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        <path
          d="M46 66 C56 58 84 58 108 58 L120 38 C124 30 138 30 144 38 L156 44 C160 47 158 55 150 56 L134 58 L126 76 L128 104 L118 104 L114 82 L72 82 L66 104 L56 104 L58 80 L48 104 L38 104 L46 66 Z"
          fill={fill}
          stroke={stroke}
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        <path
          d="M122 38 C116 44 114 54 120 56 C125 56 128 48 128 42 Z"
          fill={fill}
          stroke={stroke}
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <circle cx="138" cy="43" r="3" fill={eyeFill} />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 180 120" className={className} role="img" aria-label="Silueta de pescado">
      <path
        d="M52 60 L24 36 L32 60 L24 84 Z"
        fill={fill}
        stroke={stroke}
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <path
        d="M84 34 C94 22 110 24 116 36 Z"
        fill={fill}
        stroke={stroke}
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <path
        d="M46 60 C64 32 120 30 152 60 C120 90 64 88 46 60 Z"
        fill={fill}
        stroke={stroke}
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <path
        d="M122 44 C114 54 114 66 122 76"
        stroke={stroke}
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
      />
      <circle cx="134" cy="54" r="3.5" fill={eyeFill} />
    </svg>
  );
}

export function CuerpoFamiliaPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = (searchParams.get('tab') as TabKey) || 'cuerpo';
  const [activeTab, setActiveTab] = useState<TabKey>(
    ['cuerpo', 'colores', 'familia'].includes(initialTab) ? initialTab : 'cuerpo',
  );
  const [allVocab, setAllVocab] = useState<VocabularioItem[]>(FALLBACK_VOCABULARIO);
  const [selectedZone, setSelectedZone] = useState<BodyZone>('Todas');
  const [activePlate, setActivePlate] = useState<AtlasPlateKey>('rostro');
  const [selectedAnatomyWord, setSelectedAnatomyWord] = useState<string>('Totzontegon');
  const [tilt, setTilt] = useState<{ rx: number; ry: number }>({ rx: 0, ry: 0 });

  const [atlasMode, setAtlasMode] = useState<AtlasMode>('explorar');
  const [challengeTarget, setChallengeTarget] = useState<string>('Totzontegon');
  const [showSpanishHint, setShowSpanishHint] = useState<boolean>(false);
  const [challengeScore, setChallengeScore] = useState<number>(0);
  const [challengeStreak, setChallengeStreak] = useState<number>(0);
  const [challengeFeedback, setChallengeFeedback] = useState<{
    type: 'correct' | 'wrong';
    message: string;
    clickedWord: string;
  } | null>(null);

  const [selectedColor, setSelectedColor] = useState<string>('Chiltik');
  const [selectedAnimal, setSelectedAnimal] = useState<AnimalKey>('gawáh');
  const [familyFilter, setFamilyFilter] = useState<FamilyFilter>('todos');
  const { markWorldVisited } = useProgress();

  useEffect(() => {
    markWorldVisited('cuerpo');
    if (activeTab === 'familia') {
      markWorldVisited('familia');
    }
  }, [activeTab, markWorldVisited]);

  useEffect(() => {
    const paramTab = searchParams.get('tab') as TabKey | null;
    if (paramTab && ['cuerpo', 'colores', 'familia'].includes(paramTab)) {
      setActiveTab(paramTab);
    }
  }, [searchParams]);

  useEffect(() => {
    let active = true;
    getVocabulario().then((rows) => {
      if (active) setAllVocab(rows);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleSelectTab = (tab: TabKey) => {
    setActiveTab(tab);
    setSearchParams(tab === 'cuerpo' ? {} : { tab });
  };

  const cuerpoItems = useMemo(
    () => allVocab.filter((item) => item.categoria === 'cuerpo'),
    [allVocab],
  );

  const cuerpoByWord = useMemo(
    () => new Map<string, VocabularioItem>(cuerpoItems.map((item) => [item.nahuat, item])),
    [cuerpoItems],
  );

  const filteredCuerpoItems = useMemo(() => {
    if (selectedZone === 'Todas') return cuerpoItems;
    return cuerpoItems.filter((item) => getBodyZone(item.nahuat) === selectedZone);
  }, [cuerpoItems, selectedZone]);

  const activePlateConfig = useMemo(
    () => ATLAS_PLATES.find((p) => p.key === activePlate) ?? ATLAS_PLATES[0],
    [activePlate],
  );

  const activePlatePoints = useMemo(
    () => ATLAS_POINTS.filter((pt) => pt.plate === activePlate),
    [activePlate],
  );

  const activeAnatomyItem = useMemo(
    () => cuerpoByWord.get(selectedAnatomyWord) ?? cuerpoItems[0],
    [cuerpoByWord, cuerpoItems, selectedAnatomyWord],
  );

  const challengeTargetItem = useMemo(
    () => cuerpoByWord.get(challengeTarget) ?? cuerpoItems[0],
    [cuerpoByWord, cuerpoItems, challengeTarget],
  );

  const pickNextChallenge = useCallback(
    (avoidWord?: string) => {
      const pool = ATLAS_POINTS.filter((pt) =>
        cuerpoItems.length > 0 ? cuerpoByWord.has(pt.nahuat) : true,
      );
      const candidates = pool.filter((pt) => pt.nahuat !== avoidWord);
      const list = candidates.length > 0 ? candidates : pool;
      if (list.length === 0) return;
      const chosen = list[Math.floor(Math.random() * list.length)];
      setChallengeTarget(chosen.nahuat);
      setActivePlate(chosen.plate);
      setShowSpanishHint(false);
      setChallengeFeedback(null);
    },
    [cuerpoByWord, cuerpoItems.length],
  );

  const handleToggleAtlasMode = (mode: AtlasMode) => {
    setAtlasMode(mode);
    setChallengeFeedback(null);
    setShowSpanishHint(false);
    if (mode === 'reto') {
      pickNextChallenge();
    }
  };

  const handleSelectPlate = (plate: AtlasPlateKey) => {
    setActivePlate(plate);
    if (atlasMode === 'explorar') {
      const firstPoint = ATLAS_POINTS.find((pt) => pt.plate === plate);
      if (firstPoint) {
        setSelectedAnatomyWord(firstPoint.nahuat);
      }
    }
  };

  const handleSelectWordFrom3D = useCallback((nahuat: string) => {
    setSelectedAnatomyWord(nahuat);
    const pt = ATLAS_POINT_BY_WORD.get(nahuat);
    if (pt) {
      setActivePlate(pt.plate);
    }
  }, []);

  const handleAtlasMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const ry = (px - 0.5) * 9;
    const rx = (0.5 - py) * 9;
    setTilt({ rx, ry });
  };

  const handleAtlasMouseLeave = () => {
    setTilt({ rx: 0, ry: 0 });
  };

  const handleSelectWordFromCard = (nahuat: string) => {
    setSelectedAnatomyWord(nahuat);
    const pt = ATLAS_POINT_BY_WORD.get(nahuat);
    if (pt) {
      setActivePlate(pt.plate);
    }
    if (atlasMode === 'reto') {
      setAtlasMode('explorar');
      setChallengeFeedback(null);
    }
  };

  const handlePinClick = (pt: AtlasPoint) => {
    if (atlasMode === 'reto') {
      if (challengeFeedback?.type === 'correct') return;
      const clickedItem = cuerpoByWord.get(pt.nahuat);
      if (pt.nahuat === challengeTarget) {
        setChallengeScore((s) => s + 1);
        setChallengeStreak((s) => s + 1);
        setSelectedAnatomyWord(pt.nahuat);
        setChallengeFeedback({
          type: 'correct',
          clickedWord: pt.nahuat,
          message: `¡Correcto! ${pt.nahuat}${clickedItem ? ` (${clickedItem.espanol})` : ''}.`,
        });
      } else {
        setChallengeStreak(0);
        setChallengeFeedback({
          type: 'wrong',
          clickedWord: pt.nahuat,
          message: `Ese punto es ${pt.nahuat}${clickedItem ? ` (${clickedItem.espanol})` : ''}. Intenta de nuevo.`,
        });
      }
      return;
    }

    setSelectedAnatomyWord(pt.nahuat);
    const zone = getBodyZone(pt.nahuat);
    if (selectedZone !== 'Todas' && selectedZone !== zone) {
      setSelectedZone(zone);
    }
  };

  const coloresItems = useMemo(
    () =>
      allVocab.filter(
        (item) =>
          item.categoria === 'colores' ||
          (item.categoria === 'alfabeto' && (item.nahuat === 'Istak' || item.nahuat === 'Gostik')),
      ),
    [allVocab],
  );

  const familiaItems = useMemo(
    () =>
      allVocab.filter(
        (item) =>
          item.categoria === 'familia' ||
          (item.categoria === 'alfabeto' && item.nahuat === 'Noknin'),
      ),
    [allVocab],
  );

  const ogixtimehItems = useMemo(
    () => familiaItems.filter((item) => MALE_FAMILY_WORDS.has(item.nahuat)),
    [familiaItems],
  );

  const soatkehItems = useMemo(
    () => familiaItems.filter((item) => !MALE_FAMILY_WORDS.has(item.nahuat)),
    [familiaItems],
  );

  const filteredFamiliaItems = useMemo(() => {
    if (familyFilter === 'ogixtimeh') return ogixtimehItems;
    if (familyFilter === 'soatkeh') return soatkehItems;
    return familiaItems;
  }, [familiaItems, familyFilter, ogixtimehItems, soatkehItems]);

  const activePlateIndex = useMemo(
    () => activePlatePoints.findIndex((pt) => pt.nahuat === selectedAnatomyWord),
    [activePlatePoints, selectedAnatomyWord],
  );

  const handleStepPlatePoint = (delta: number) => {
    if (activePlatePoints.length === 0) return;
    const currentIdx = activePlateIndex >= 0 ? activePlateIndex : 0;
    const nextIdx = (currentIdx + delta + activePlatePoints.length) % activePlatePoints.length;
    setSelectedAnatomyWord(activePlatePoints[nextIdx].nahuat);
  };

  const activeColorObj =
    coloresItems.find((c) => c.nahuat === selectedColor) ?? coloresItems[0];
  const activeAnimalObj =
    COMBINER_ANIMALS.find((a) => a.nahuat === selectedAnimal) ?? COMBINER_ANIMALS[0];
  const activeSwatch = COLOR_SWATCHES[activeColorObj?.nahuat ?? 'Chiltik'] ?? {
    hex: '#DC2626',
    border: '#991B1B',
  };

  const colorLower = (activeColorObj?.nahuat ?? 'chiltik').toLowerCase();
  const colorSpanishLower = (activeColorObj?.espanol ?? 'rojo').toLowerCase();

  return (
    <main className="max-w-7xl mx-auto px-md md:px-xl py-xl flex flex-col gap-2xl">
      <section className="rounded-2xl bg-white border border-surface-container-high border-t-4 border-t-mar shadow-card p-lg md:p-xl flex flex-col gap-lg">
        <div className="flex flex-col gap-xs">
          <span className="self-start px-md py-xs rounded-full bg-mar-tint text-mar-text border border-mar/30 font-label text-label-sm">
            Módulos 02 y 03 · Totagayoyo, Tatilwilmeh y Tokninwan
          </span>
          <h1 className="font-display text-display-lg-mobile md:text-display-lg text-mar-text">
            Cuerpo, Colores y Familia
          </h1>
        </div>

        <div
          className="flex flex-wrap items-center gap-sm"
          role="tablist"
          aria-label="Secciones de Cuerpo, Colores y Familia"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'cuerpo'}
            onClick={() => handleSelectTab('cuerpo')}
            className={`inline-flex items-center gap-sm px-lg py-sm rounded-xl border font-title text-title-lg transition-colors cursor-pointer ${
              activeTab === 'cuerpo'
                ? 'bg-mar-deep text-white border-mar-deep shadow-sm'
                : 'bg-surface text-mar-text border-surface-container-high hover:bg-mar-tint hover:border-mar/40'
            }`}
          >
            <span className="material-symbols-rounded icon-filled" aria-hidden="true">
              accessibility_new
            </span>
            <span>Cuerpo Humano (Totagayoyo)</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'colores'}
            onClick={() => handleSelectTab('colores')}
            className={`inline-flex items-center gap-sm px-lg py-sm rounded-xl border font-title text-title-lg transition-colors cursor-pointer ${
              activeTab === 'colores'
                ? 'bg-mar-deep text-white border-mar-deep shadow-sm'
                : 'bg-surface text-mar-text border-surface-container-high hover:bg-mar-tint hover:border-mar/40'
            }`}
          >
            <span className="material-symbols-rounded icon-filled" aria-hidden="true">
              palette
            </span>
            <span>Colores (Tatilwilmeh)</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'familia'}
            onClick={() => handleSelectTab('familia')}
            className={`inline-flex items-center gap-sm px-lg py-sm rounded-xl border font-title text-title-lg transition-colors cursor-pointer ${
              activeTab === 'familia'
                ? 'bg-bugambilia-deep text-white border-bugambilia-deep shadow-sm'
                : 'bg-surface text-bugambilia-text border-surface-container-high hover:bg-bugambilia-tint hover:border-bugambilia/40'
            }`}
          >
            <span className="material-symbols-rounded icon-filled" aria-hidden="true">
              family_restroom
            </span>
            <span>Mi Familia (Tokninwan)</span>
          </button>
        </div>
      </section>

      <div key={activeTab} className="animate-fade-up">
        {activeTab === 'cuerpo' && (
          <section className="flex flex-col gap-xl" aria-label="Cuerpo Humano - Totagayoyo">
            <div className="rounded-2xl bg-white border border-surface-container-high shadow-card p-lg flex flex-col gap-md">
              <div className="flex flex-wrap items-center justify-between gap-sm">
                <div className="flex flex-col gap-xs">
                  <h2 className="font-headline text-headline-md text-mar-text">
                    {atlasMode === '3d' ? 'Modelo Interactivo 3D (360°)' : 'Atlas Ilustrado 2.5D'}
                  </h2>
                  <p className="font-body text-label-md text-on-surface-muted">
                    {atlasMode === '3d'
                      ? '9 zonas anatómicas para rotar, acercar y escuchar'
                      : '35 partes del cuerpo en 4 láminas interactivas'}
                  </p>
                </div>

                <div
                  className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-surface p-1 border border-surface-container-high"
                  role="group"
                  aria-label="Modo del atlas"
                >
                  <button
                    type="button"
                    onClick={() => handleToggleAtlasMode('explorar')}
                    aria-pressed={atlasMode === 'explorar'}
                    className={`inline-flex items-center gap-xs px-sm py-xs rounded-lg font-label text-label-sm transition-colors cursor-pointer ${
                      atlasMode === 'explorar'
                        ? 'bg-mar-deep text-white'
                        : 'text-mar-text hover:bg-white'
                    }`}
                  >
                    <span className="material-symbols-rounded text-body-md" aria-hidden="true">
                      explore
                    </span>
                    <span>Explorar atlas</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleAtlasMode('reto')}
                    aria-pressed={atlasMode === 'reto'}
                    className={`inline-flex items-center gap-xs px-sm py-xs rounded-lg font-label text-label-sm transition-colors cursor-pointer ${
                      atlasMode === 'reto'
                        ? 'bg-coral text-white'
                        : 'text-mar-text hover:bg-white'
                    }`}
                  >
                    <span className="material-symbols-rounded text-body-md" aria-hidden="true">
                      quiz
                    </span>
                    <span>Reto: ¿Dónde está...?</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleAtlasMode('3d')}
                    aria-pressed={atlasMode === '3d'}
                    className={`inline-flex items-center gap-xs px-sm py-xs rounded-lg font-label text-label-sm transition-colors cursor-pointer ${
                      atlasMode === '3d'
                        ? 'bg-selva-deep text-white'
                        : 'text-mar-text hover:bg-white'
                    }`}
                  >
                    <span className="material-symbols-rounded text-body-md" aria-hidden="true">
                      view_in_ar
                    </span>
                    <span>Explorar en 3D (360°)</span>
                  </button>
                </div>
              </div>

              {atlasMode === '3d' ? (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-lg items-start">
                  <div className="lg:col-span-8">
                    <Suspense
                      fallback={
                        <div className="h-[420px] rounded-xl bg-surface border border-surface-container-high flex flex-col items-center justify-center gap-sm p-lg text-center">
                          <span
                            className="material-symbols-rounded text-display-lg text-mar-deep animate-spin"
                            aria-hidden="true"
                          >
                            progress_activity
                          </span>
                          <p className="font-headline text-title-lg text-mar-text">
                            Cargando modelo 3D interactivo...
                          </p>
                          <p className="font-body text-label-md text-on-surface-muted">
                            Preparando escena veracruzana en 360°
                          </p>
                        </div>
                      }
                    >
                      <Cuerpo3DViewer
                        cuerpoItems={cuerpoItems}
                        selectedWord={selectedAnatomyWord}
                        onSelectWord={handleSelectWordFrom3D}
                      />
                    </Suspense>
                  </div>

                  {activeAnatomyItem && (
                    <div
                      key={activeAnatomyItem.id}
                      className="lg:col-span-4 animate-scale-in rounded-xl bg-surface border border-surface-container-high border-l-4 border-l-mar p-lg flex flex-col gap-md"
                    >
                      <div className="flex items-start justify-between gap-sm">
                        <div className="flex flex-col gap-xs min-w-0">
                          <span className="font-label text-label-sm text-mar-text">
                            Punto seleccionado
                          </span>
                          <h3 className="font-headline text-headline-md text-mar-text break-words">
                            {activeAnatomyItem.nahuat}
                          </h3>
                          {activeAnatomyItem.fonetica && (
                            <span className="self-start px-sm py-xs rounded-full bg-maiz-tint text-maiz-text border border-maiz/35 font-label text-label-sm">
                              {activeAnatomyItem.fonetica}
                            </span>
                          )}
                          <p className="font-body text-body-md text-on-surface-muted">
                            {activeAnatomyItem.espanol}
                          </p>
                        </div>
                        <AudioButton
                          audioPath={activeAnatomyItem.audio_path}
                          phonetic={activeAnatomyItem.fonetica}
                          label={`Escuchar ${activeAnatomyItem.nahuat}`}
                          size="md"
                          variant="maiz"
                        />
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <div
                    className="grid grid-cols-2 sm:grid-cols-4 gap-xs"
                    role="tablist"
                    aria-label="Láminas del atlas anatómico"
                  >
                    {ATLAS_PLATES.map((plate) => {
                      const isActive = activePlate === plate.key;
                      return (
                        <button
                          key={plate.key}
                          type="button"
                          role="tab"
                          aria-selected={isActive}
                          onClick={() => handleSelectPlate(plate.key)}
                          className={`inline-flex items-center justify-center gap-xs px-sm py-sm rounded-xl border font-label text-label-sm transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-mar-deep text-white border-mar-deep shadow-sm'
                              : 'bg-surface text-mar-text border-surface-container-high hover:bg-mar-tint hover:border-mar/40'
                          }`}
                        >
                          <span className="material-symbols-rounded text-title-lg" aria-hidden="true">
                            {plate.icon}
                          </span>
                          <span>{plate.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-lg items-start">
                    <div
                      key={activePlate}
                      onMouseMove={handleAtlasMouseMove}
                      onMouseLeave={handleAtlasMouseLeave}
                      style={{
                        transform: `perspective(900px) rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg)`,
                      }}
                      className="lg:col-span-7 animate-fade-up relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-[#FFFBF2] border border-surface-container-high transition-transform duration-200 ease-out will-change-transform"
                    >
                      <img
                        src={activePlateConfig.image}
                        alt={`Lámina anatómica: ${activePlateConfig.label}`}
                        className="w-full h-full object-cover select-none"
                        draggable={false}
                      />

                      {activePlatePoints.map((pt) => {
                        const item = cuerpoByWord.get(pt.nahuat);
                        const isSelected = atlasMode === 'explorar' && selectedAnatomyWord === pt.nahuat;
                        const isChallengeCorrect =
                          atlasMode === 'reto' &&
                          challengeFeedback?.type === 'correct' &&
                          challengeFeedback.clickedWord === pt.nahuat;
                        const isChallengeWrong =
                          atlasMode === 'reto' &&
                          challengeFeedback?.type === 'wrong' &&
                          challengeFeedback.clickedWord === pt.nahuat;

                        let pinClasses =
                          'bg-maiz text-maiz-text border-mar-text hover:scale-110 z-10';
                        if (isSelected) {
                          pinClasses =
                            'bg-coral-deep text-white border-white scale-125 ring-4 ring-coral/50 z-20';
                        } else if (isChallengeCorrect) {
                          pinClasses =
                            'bg-selva-deep text-white border-white scale-125 ring-4 ring-selva/50 z-20';
                        } else if (isChallengeWrong) {
                          pinClasses =
                            'bg-coral-deep text-white border-white scale-110 ring-4 ring-coral/40 z-20';
                        }

                        return (
                          <button
                            key={pt.id}
                            type="button"
                            onClick={() => handlePinClick(pt)}
                            style={{ left: `${pt.x}%`, top: `${pt.y}%` }}
                            aria-label={
                              atlasMode === 'reto'
                                ? `Punto anatómico ${pt.id}`
                                : `${pt.nahuat}${item ? ` - ${item.espanol}` : ''}`
                            }
                            aria-pressed={isSelected}
                            title={
                              atlasMode === 'reto'
                                ? `Punto ${pt.id}`
                                : `${pt.nahuat}${item ? ` (${item.espanol})` : ''}`
                            }
                            className={`absolute -translate-x-1/2 -translate-y-1/2 w-6 h-6 text-[10px] sm:w-8 sm:h-8 sm:text-xs rounded-full border-2 font-label font-bold flex items-center justify-center shadow-md transition-all duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mar ${pinClasses}`}
                          >
                            {isSelected && (
                              <span
                                className="absolute inset-0 rounded-full bg-coral/45 motion-safe:animate-ping pointer-events-none"
                                aria-hidden="true"
                              />
                            )}
                            <span className="relative z-10">{pt.id}</span>
                          </button>
                        );
                      })}

                      {activePlate === 'general' && atlasMode === 'explorar' && (
                        <div className="absolute right-2 top-2 bottom-2 flex flex-col justify-between pointer-events-none">
                          {(
                            [
                              { key: 'rostro', label: 'Rostro', icon: 'face' },
                              { key: 'mano', label: 'Mano', icon: 'back_hand' },
                              { key: 'pie', label: 'Pie', icon: 'footprint' },
                            ] as const
                          ).map((shortcut) => (
                            <button
                              key={shortcut.key}
                              type="button"
                              onClick={() => handleSelectPlate(shortcut.key)}
                              className="pointer-events-auto inline-flex items-center gap-xs px-sm py-xs rounded-full bg-white/95 text-mar-text border border-mar/40 font-label text-label-sm shadow-sm hover:bg-mar-tint transition-colors cursor-pointer"
                            >
                              <span className="material-symbols-rounded text-body-md" aria-hidden="true">
                                {shortcut.icon}
                              </span>
                              <span>{shortcut.label}</span>
                              <span className="material-symbols-rounded text-body-md" aria-hidden="true">
                                zoom_in
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="lg:col-span-5 flex flex-col gap-md">
                      {atlasMode === 'explorar' && activeAnatomyItem && (
                        <>
                          <div
                            key={activeAnatomyItem.id}
                            className="animate-scale-in rounded-xl bg-surface border border-surface-container-high border-l-4 border-l-mar p-lg flex flex-col gap-md"
                          >
                            <div className="flex items-start justify-between gap-md">
                              <div className="flex flex-col gap-xs min-w-0">
                                <div className="flex flex-wrap items-center gap-xs">
                                  <span className="font-label text-label-sm text-mar-text">
                                    Punto seleccionado
                                  </span>
                                  {ATLAS_POINT_BY_WORD.get(activeAnatomyItem.nahuat) && (
                                    <span className="px-sm py-0.5 rounded-full bg-mar-tint text-mar-text border border-mar/25 font-label text-label-sm">
                                      #{ATLAS_POINT_BY_WORD.get(activeAnatomyItem.nahuat)?.id} ·{' '}
                                      {
                                        ATLAS_PLATES.find(
                                          (p) =>
                                            p.key ===
                                            ATLAS_POINT_BY_WORD.get(activeAnatomyItem.nahuat)?.plate,
                                        )?.label
                                      }
                                    </span>
                                  )}
                                </div>
                                <h3 className="font-headline text-headline-md text-mar-text break-words">
                                  {activeAnatomyItem.nahuat}
                                </h3>
                                {activeAnatomyItem.fonetica && (
                                  <span className="self-start px-sm py-xs rounded-full bg-maiz-tint text-maiz-text border border-maiz/35 font-label text-label-sm">
                                    {activeAnatomyItem.fonetica}
                                  </span>
                                )}
                                <p className="font-body text-body-md text-on-surface-muted">
                                  {activeAnatomyItem.espanol}
                                </p>
                              </div>
                              <div className="shrink-0">
                                <AudioButton
                                  audioPath={activeAnatomyItem.audio_path}
                                  phonetic={activeAnatomyItem.fonetica}
                                  label={`Escuchar ${activeAnatomyItem.nahuat}`}
                                  size="md"
                                  variant="maiz"
                                />
                              </div>
                            </div>

                            <div className="flex items-center justify-between gap-sm pt-sm border-t border-surface-container-high">
                              <span className="px-sm py-xs rounded-full bg-white text-mar-text border border-surface-container-high font-label text-label-sm">
                                {getBodyZone(activeAnatomyItem.nahuat)}
                              </span>
                              <div className="flex items-center gap-xs">
                                <button
                                  type="button"
                                  onClick={() => handleStepPlatePoint(-1)}
                                  className="inline-flex items-center gap-1 px-sm py-xs rounded-lg bg-white border border-surface-container-high text-mar-text font-label text-label-sm hover:bg-mar-tint transition-colors cursor-pointer"
                                  aria-label="Punto anterior en esta lámina"
                                >
                                  <span className="material-symbols-rounded text-body-md" aria-hidden="true">
                                    chevron_left
                                  </span>
                                  <span>Anterior</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleStepPlatePoint(1)}
                                  className="inline-flex items-center gap-1 px-sm py-xs rounded-lg bg-white border border-surface-container-high text-mar-text font-label text-label-sm hover:bg-mar-tint transition-colors cursor-pointer"
                                  aria-label="Siguiente punto en esta lámina"
                                >
                                  <span>Siguiente</span>
                                  <span className="material-symbols-rounded text-body-md" aria-hidden="true">
                                    chevron_right
                                  </span>
                                </button>
                              </div>
                            </div>
                          </div>

                          <div className="rounded-xl bg-surface/60 border border-surface-container-high p-md flex flex-col gap-sm">
                            <div className="flex items-center justify-between gap-sm">
                              <span className="font-label text-label-sm text-mar-text">
                                Puntos en {activePlateConfig.label}
                              </span>
                              <span className="font-label text-label-sm text-on-surface-muted">
                                {activePlatePoints.length} partes
                              </span>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {activePlatePoints.map((pt) => {
                                const isCurrent = selectedAnatomyWord === pt.nahuat;
                                return (
                                  <button
                                    key={pt.id}
                                    type="button"
                                    onClick={() => handlePinClick(pt)}
                                    className={`inline-flex items-center gap-1 px-sm py-1 rounded-full border font-label text-label-sm transition-colors cursor-pointer ${
                                      isCurrent
                                        ? 'bg-coral-deep text-white border-coral-deep shadow-sm animate-chip-pop'
                                        : 'bg-white text-mar-text border-surface-container-high hover:bg-mar-tint hover:border-mar/40'
                                    }`}
                                  >
                                    <span className="font-bold">#{pt.id}</span>
                                    <span>{pt.nahuat}</span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </>
                      )}

                      {atlasMode === 'reto' && challengeTargetItem && (
                        <div className="animate-scale-in rounded-xl bg-surface border border-coral/35 border-l-4 border-l-coral p-md flex flex-col gap-md">
                          <div className="flex flex-wrap items-center justify-between gap-sm">
                            <span className="inline-flex items-center gap-xs px-sm py-xs rounded-full bg-coral text-white font-label text-label-sm">
                              <span className="material-symbols-rounded text-body-md" aria-hidden="true">
                                my_location
                              </span>
                              <span>Reto activo · {activePlateConfig.label}</span>
                            </span>
                            <div className="flex items-center gap-xs">
                              <span className="inline-flex items-center gap-xs px-sm py-xs rounded-full bg-white border border-coral/30 text-coral-text font-label text-label-sm">
                                <span className="material-symbols-rounded text-body-md icon-filled" aria-hidden="true">
                                  check_circle
                                </span>
                                <span>Aciertos: {challengeScore}</span>
                              </span>
                              <span className="inline-flex items-center gap-xs px-sm py-xs rounded-full bg-maiz-tint text-maiz-text border border-maiz/35 font-label text-label-sm">
                                <span className="material-symbols-rounded text-body-md icon-filled" aria-hidden="true">
                                  local_fire_department
                                </span>
                                <span>Racha: {challengeStreak}</span>
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-md">
                            <div className="flex flex-col gap-xs">
                              <span className="font-label text-label-sm text-coral-text">
                                ¿Dónde está...?
                              </span>
                              <h3 className="font-display text-headline-md text-on-surface">
                                {challengeTargetItem.nahuat}
                              </h3>
                              {showSpanishHint && (
                                <p className="font-body text-body-md text-coral-text">
                                  Pista: {challengeTargetItem.espanol}
                                </p>
                              )}
                            </div>
                            <AudioButton
                              audioPath={challengeTargetItem.audio_path}
                              phonetic={challengeTargetItem.fonetica}
                              label={`Escuchar ${challengeTargetItem.nahuat}`}
                              size="md"
                              variant="coral"
                            />
                          </div>

                          <div className="flex flex-wrap items-center gap-sm">
                            <button
                              type="button"
                              onClick={() => setShowSpanishHint((prev) => !prev)}
                              className="inline-flex items-center gap-xs px-sm py-xs rounded-xl bg-white border border-outline-warm text-coral-text font-label text-label-sm hover:bg-coral-tint transition-colors cursor-pointer"
                            >
                              <span className="material-symbols-rounded text-body-md" aria-hidden="true">
                                lightbulb
                              </span>
                              <span>{showSpanishHint ? 'Ocultar pista' : 'Ver pista en español'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => pickNextChallenge(challengeTarget)}
                              className="inline-flex items-center gap-xs px-sm py-xs rounded-xl bg-white border border-outline-warm text-mar-text font-label text-label-sm hover:bg-mar-tint transition-colors cursor-pointer"
                            >
                              <span className="material-symbols-rounded text-body-md" aria-hidden="true">
                                shuffle
                              </span>
                              <span>Siguiente parte</span>
                            </button>
                          </div>

                          {challengeFeedback && (
                            <div
                              role="status"
                              aria-live="polite"
                              className={`animate-scale-in rounded-xl px-md py-sm border flex flex-wrap items-center justify-between gap-sm ${
                                challengeFeedback.type === 'correct'
                                  ? 'bg-selva-tint border-selva/50 text-selva-text'
                                  : 'bg-coral-tint border-coral/50 text-coral-text'
                              }`}
                            >
                              <span className="font-label text-label-md">
                                {challengeFeedback.message}
                              </span>
                              {challengeFeedback.type === 'correct' && (
                                <button
                                  type="button"
                                  onClick={() => pickNextChallenge(challengeTarget)}
                                  className="inline-flex items-center gap-xs px-md py-xs rounded-xl bg-selva-deep text-white font-label text-label-sm hover:bg-selva-text transition-colors cursor-pointer"
                                >
                                  <span>Continuar</span>
                                  <span className="material-symbols-rounded text-body-md" aria-hidden="true">
                                    arrow_forward
                                  </span>
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="flex flex-col gap-md">
              <div className="flex flex-wrap items-center justify-between gap-sm">
                <div
                  className="flex flex-wrap items-center gap-xs"
                  role="group"
                  aria-label="Filtrar partes del cuerpo por zona"
                >
                  {BODY_ZONES.map((zone) => (
                    <button
                      key={zone}
                      type="button"
                      onClick={() => setSelectedZone(zone)}
                      className={`px-md py-xs rounded-full border font-label text-label-sm transition-colors cursor-pointer ${
                        selectedZone === zone
                          ? 'bg-mar-deep text-white border-mar-deep shadow-sm'
                          : 'bg-white text-mar-text border-surface-container-high hover:bg-mar-tint hover:border-mar/40'
                      }`}
                    >
                      {zone}
                    </button>
                  ))}
                </div>
                <span className="font-label text-label-sm text-on-surface-muted">
                  Mostrando {filteredCuerpoItems.length} de {cuerpoItems.length} partes
                </span>
              </div>

              <div
                key={selectedZone}
                className="animate-fade-up grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-sm"
              >
                {filteredCuerpoItems.map((item) => {
                  const pt = ATLAS_POINT_BY_WORD.get(item.nahuat);
                  const isSelected = selectedAnatomyWord === item.nahuat;
                  return (
                    <article
                      key={item.id}
                      onClick={() => handleSelectWordFromCard(item.nahuat)}
                      className={`rounded-xl border shadow-card hover:shadow-card-hover p-md flex items-center justify-between gap-sm cursor-pointer transition-all ${
                        isSelected
                          ? 'bg-mar-tint/40 border-mar ring-1 ring-mar'
                          : 'bg-white border-surface-container-high hover:border-outline-warm'
                      }`}
                    >
                      <div className="flex flex-col gap-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-1">
                          {pt && (
                            <span className="px-2 py-0.5 rounded-full bg-mar-deep text-white font-label text-label-sm">
                              #{pt.id}
                            </span>
                          )}
                          <span className="px-2 py-0.5 rounded-full bg-surface text-mar-text border border-surface-container-high font-label text-label-sm truncate">
                            {getBodyZone(item.nahuat)}
                          </span>
                        </div>
                        <h3 className="font-headline text-title-lg text-mar-text break-words leading-snug">
                          {item.nahuat}
                        </h3>
                        {item.fonetica && (
                          <span className="self-start px-2 py-0.5 rounded-full bg-maiz-tint text-maiz-text border border-maiz/35 font-label text-label-sm">
                            {item.fonetica}
                          </span>
                        )}
                        <p className="font-body text-body-md text-on-surface-muted leading-snug">
                          {item.espanol}
                        </p>
                      </div>
                      <div onClick={(e) => e.stopPropagation()} className="shrink-0">
                        <AudioButton
                          audioPath={item.audio_path}
                          phonetic={item.fonetica}
                          label={`Escuchar ${item.nahuat}`}
                          size="sm"
                          variant="maiz"
                        />
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {activeTab === 'colores' && (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-lg items-start" aria-label="Colores - Tatilwilmeh">
            <div className="lg:col-span-7 rounded-2xl bg-white border border-surface-container-high shadow-card p-lg flex flex-col gap-md">
              <div className="flex flex-wrap items-center justify-between gap-sm">
                <div className="flex flex-col gap-xs">
                  <h2 className="font-headline text-headline-md text-mar-text">
                    Los {coloresItems.length} colores en Náhuat
                  </h2>
                  <p className="font-body text-label-md text-on-surface-muted">
                    Toca un color para combinarlo con un animal o escucha su pronunciación
                  </p>
                </div>
                <span className="px-md py-xs rounded-full bg-mar-tint text-mar-text border border-mar/25 font-label text-label-sm">
                  Tatilwilmeh
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-sm">
                {coloresItems.map((item) => {
                  const swatch = COLOR_SWATCHES[item.nahuat] ?? {
                    hex: '#1C7ED6',
                    border: '#004881',
                  };
                  const isSelected = selectedColor === item.nahuat;
                  return (
                    <article
                      key={item.id}
                      onClick={() => setSelectedColor(item.nahuat)}
                      className={`rounded-xl border p-md flex items-center justify-between gap-sm cursor-pointer transition-all ${
                        isSelected
                          ? 'bg-mar-tint/40 border-mar-deep ring-1 ring-mar shadow-card'
                          : 'bg-surface/60 border-surface-container-high hover:bg-white hover:border-outline-warm'
                      }`}
                    >
                      <div className="flex items-center gap-sm min-w-0">
                        <span
                          className="w-10 h-10 rounded-xl border shrink-0 shadow-sm"
                          style={{ backgroundColor: swatch.hex, borderColor: swatch.border }}
                          aria-hidden="true"
                        />
                        <div className="flex flex-col gap-0.5 min-w-0">
                          <h3 className="font-headline text-title-lg text-mar-text leading-tight truncate">
                            {item.nahuat}
                          </h3>
                          <div className="flex flex-wrap items-center gap-1">
                            {item.fonetica && (
                              <span className="px-2 py-0.5 rounded-full bg-maiz-tint text-maiz-text border border-maiz/35 font-label text-label-sm">
                                {item.fonetica}
                              </span>
                            )}
                            <span className="font-body text-body-md text-on-surface-muted truncate">
                              {item.espanol}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div onClick={(e) => e.stopPropagation()} className="shrink-0">
                        <AudioButton
                          audioPath={item.audio_path}
                          phonetic={item.fonetica}
                          label={`Escuchar ${item.nahuat}`}
                          size="sm"
                          variant="maiz"
                        />
                      </div>
                    </article>
                  );
                })}

                <div className="rounded-xl bg-maiz-tint/45 border border-maiz/35 p-md flex items-center gap-sm">
                  <span
                    className="material-symbols-rounded text-headline-md text-maiz-text icon-filled shrink-0"
                    aria-hidden="true"
                  >
                    auto_awesome
                  </span>
                  <p className="font-body text-label-md text-maiz-text leading-snug">
                    En Pajapan los colores pueden unirse al sustantivo con <strong>yah</strong> o en
                    forma compuesta.
                  </p>
                </div>
              </div>
            </div>

            <section className="lg:col-span-5 lg:sticky lg:top-6 rounded-2xl bg-white border border-surface-container-high border-t-4 border-t-maiz shadow-card p-lg flex flex-col gap-md">
              <div className="flex flex-col gap-xs">
                <span className="self-start px-md py-xs rounded-full bg-maiz-tint text-maiz-text border border-maiz/35 font-label text-label-sm">
                  Combinador Interactivo
                </span>
                <h2 className="font-headline text-headline-md text-on-surface">
                  Color + Animal
                </h2>
              </div>

              <div className="flex flex-col gap-xs">
                <div className="flex items-center justify-between gap-sm">
                  <span className="font-label text-label-sm text-on-surface">
                    1. Color activo: <strong className="text-mar-text">{activeColorObj?.nahuat}</strong>
                  </span>
                  <span className="font-body text-label-sm text-on-surface-muted capitalize">
                    {colorSpanishLower}
                  </span>
                </div>
                <div
                  className="flex flex-wrap items-center gap-2"
                  role="radiogroup"
                  aria-label="Seleccionar color rápido"
                >
                  {coloresItems.map((c) => {
                    const swatch = COLOR_SWATCHES[c.nahuat] ?? {
                      hex: '#1C7ED6',
                      border: '#004881',
                    };
                    const isSelected = selectedColor === c.nahuat;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        aria-label={`${c.nahuat} (${c.espanol})`}
                        title={`${c.nahuat} (${c.espanol})`}
                        onClick={() => setSelectedColor(c.nahuat)}
                        className={`w-7 h-7 rounded-full border-2 transition-transform cursor-pointer ${
                          isSelected
                            ? 'scale-125 ring-2 ring-offset-2 ring-mar-deep'
                            : 'hover:scale-110'
                        }`}
                        style={{ backgroundColor: swatch.hex, borderColor: swatch.border }}
                      />
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col gap-xs">
                <span className="font-label text-label-sm text-on-surface">
                  2. Elige un animal (5)
                </span>
                <div
                  className="grid grid-cols-5 gap-xs"
                  role="radiogroup"
                  aria-label="Seleccionar animal"
                >
                  {COMBINER_ANIMALS.map((animal) => {
                    const isSelected = selectedAnimal === animal.nahuat;
                    return (
                      <button
                        key={animal.nahuat}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        onClick={() => setSelectedAnimal(animal.nahuat)}
                        className={`rounded-xl border px-1 py-sm flex flex-col items-center gap-1 transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-mar-deep text-white border-mar-deep shadow-sm'
                            : 'bg-surface text-mar-text border-surface-container-high hover:bg-mar-tint/50 hover:border-mar/40'
                        }`}
                      >
                        <div className="w-11 h-8">
                          <AnimalSilhouette
                            animal={animal.nahuat}
                            fill={isSelected ? '#F4B41A' : '#EAF1FF'}
                            stroke={isSelected ? '#FFFFFF' : '#00315B'}
                          />
                        </div>
                        <span className="font-headline text-[11px] leading-tight truncate max-w-full">
                          {animal.nahuat}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div
                key={`${activeAnimalObj.nahuat}-${activeColorObj?.nahuat ?? ''}`}
                className="animate-scale-in rounded-xl bg-surface border border-surface-container-high p-md flex flex-col items-center justify-center gap-xs"
              >
                <div className="w-full max-w-[200px] aspect-[3/2] rounded-xl bg-[#FFFBF2] border border-surface-container-high p-sm flex items-center justify-center">
                  <AnimalSilhouette
                    animal={activeAnimalObj.nahuat}
                    fill={activeSwatch.hex}
                    stroke="#1E1B18"
                  />
                </div>
                <p className="font-label text-label-md text-on-surface capitalize">
                  {activeAnimalObj.espanol} {colorSpanishLower}
                </p>
              </div>

              <div className="flex flex-col gap-sm">
                <div className="rounded-xl bg-surface border border-surface-container-high border-l-4 border-l-mar p-md flex flex-col gap-xs">
                  <span className="font-label text-label-sm text-mar-text">
                    Estructura 1 (con &ldquo;yah&rdquo;)
                  </span>
                  <p className="font-headline text-title-lg text-mar-text">
                    Neh nikpia se {activeAnimalObj.nahuat} yah {colorLower}
                  </p>
                  <p className="font-body text-body-md text-on-surface-muted">
                    Yo tengo un {activeAnimalObj.espanol} {colorSpanishLower}
                  </p>
                </div>

                <div className="rounded-xl bg-surface border border-surface-container-high border-l-4 border-l-selva p-md flex flex-col gap-xs">
                  <span className="font-label text-label-sm text-selva-text">
                    Estructura 2 (compuesta)
                  </span>
                  <p className="font-headline text-title-lg text-selva-text">
                    Neh nikpia se {colorLower}
                    {activeAnimalObj.nahuat}
                  </p>
                  <p className="font-body text-body-md text-on-surface-muted">
                    Yo tengo un {activeAnimalObj.espanol} {colorSpanishLower}
                  </p>
                </div>
              </div>
            </section>
          </section>
        )}

        {activeTab === 'familia' && (
          <section className="flex flex-col gap-lg" aria-label="Mi Familia - Tokninwan">
            <div className="rounded-2xl bg-white border border-surface-container-high border-t-4 border-t-bugambilia shadow-card p-lg flex flex-wrap items-center justify-between gap-md">
              <div className="flex flex-col gap-xs">
                <h2 className="font-headline text-headline-md text-bugambilia-text">
                  Tokninwan · Mi Familia ({familiaItems.length})
                </h2>
                <p className="font-body text-label-md text-on-surface-muted">
                  Parentescos de Pajapan organizados por varones (Ogixtimeh) y mujeres (Soatkeh)
                </p>
              </div>

              <div
                className="inline-flex flex-wrap items-center gap-xs rounded-xl bg-surface p-1 border border-surface-container-high"
                role="group"
                aria-label="Filtrar términos de familia"
              >
                <button
                  type="button"
                  onClick={() => setFamilyFilter('todos')}
                  aria-pressed={familyFilter === 'todos'}
                  className={`px-md py-xs rounded-lg font-label text-label-sm transition-colors cursor-pointer ${
                    familyFilter === 'todos'
                      ? 'bg-bugambilia-deep text-white shadow-sm'
                      : 'text-bugambilia-text hover:bg-white'
                  }`}
                >
                  Todos ({familiaItems.length})
                </button>
                <button
                  type="button"
                  onClick={() => setFamilyFilter('ogixtimeh')}
                  aria-pressed={familyFilter === 'ogixtimeh'}
                  className={`inline-flex items-center gap-1 px-md py-xs rounded-lg font-label text-label-sm transition-colors cursor-pointer ${
                    familyFilter === 'ogixtimeh'
                      ? 'bg-mar-deep text-white shadow-sm'
                      : 'text-mar-text hover:bg-white'
                  }`}
                >
                  <span className="material-symbols-rounded text-body-md icon-filled" aria-hidden="true">
                    man
                  </span>
                  <span>Ogixtimeh ({ogixtimehItems.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFamilyFilter('soatkeh')}
                  aria-pressed={familyFilter === 'soatkeh'}
                  className={`inline-flex items-center gap-1 px-md py-xs rounded-lg font-label text-label-sm transition-colors cursor-pointer ${
                    familyFilter === 'soatkeh'
                      ? 'bg-bugambilia-deep text-white shadow-sm'
                      : 'text-bugambilia-text hover:bg-white'
                  }`}
                >
                  <span className="material-symbols-rounded text-body-md icon-filled" aria-hidden="true">
                    woman
                  </span>
                  <span>Soatkeh ({soatkehItems.length})</span>
                </button>
              </div>
            </div>

            <div
              key={familyFilter}
              className="animate-fade-up grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-sm"
            >
              {filteredFamiliaItems.map((item) => {
                const isMale = MALE_FAMILY_WORDS.has(item.nahuat);
                return (
                  <article
                    key={item.id}
                    className={`rounded-xl bg-white border border-surface-container-high border-t-2 ${
                      isMale ? 'border-t-mar' : 'border-t-bugambilia'
                    } shadow-card hover:shadow-card-hover hover:border-outline-warm transition-all p-md flex items-center justify-between gap-sm`}
                  >
                    <div className="flex flex-col gap-1 min-w-0">
                      <span
                        className={`self-start inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-label text-[11px] border ${
                          isMale
                            ? 'bg-mar-tint text-mar-text border-mar/25'
                            : 'bg-bugambilia-tint text-bugambilia-text border-bugambilia/25'
                        }`}
                      >
                        <span className="material-symbols-rounded text-[14px] icon-filled" aria-hidden="true">
                          {isMale ? 'man' : 'woman'}
                        </span>
                        <span>{isMale ? 'Ogixtimeh' : 'Soatkeh'}</span>
                      </span>
                      <h3
                        className={`font-headline text-title-lg leading-snug break-words ${
                          isMale ? 'text-mar-text' : 'text-bugambilia-text'
                        }`}
                      >
                        {item.nahuat}
                      </h3>
                      {item.fonetica && (
                        <span className="self-start px-2 py-0.5 rounded-full bg-maiz-tint text-maiz-text border border-maiz/35 font-label text-label-sm">
                          {item.fonetica}
                        </span>
                      )}
                      <p className="font-body text-body-md text-on-surface-muted leading-snug">
                        {item.espanol}
                      </p>
                    </div>
                    <div className="shrink-0">
                      <AudioButton
                        audioPath={item.audio_path}
                        phonetic={item.fonetica}
                        label={`Escuchar ${item.nahuat}`}
                        size="sm"
                        variant="maiz"
                      />
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
