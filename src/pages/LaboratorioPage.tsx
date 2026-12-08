import { useEffect, useMemo, useState } from 'react';
import { useProgress } from '../context/ProgressContext';
import { getVocabulario } from '../lib/supabase';
import type { VocabularioItem } from '../types/nahuat';

type LabTab = 'calculadora' | 'conjugador' | 'presentacion';
type ConjugadorMode = 'posesivos' | 'estados' | 'oficios' | 'negacion';

const UNITS: Record<number, string> = {
  1: 'se',
  2: 'ome',
  3: 'yei',
  4: 'nawi',
  5: 'makpal',
  6: 'chibasen',
  7: 'chigome',
  8: 'chikyei',
  9: 'chiknawi',
  10: 'mahtakti',
  15: 'gaxtol',
};

const TWENTIES_PREFIX: Record<number, string> = {
  1: 'Sempoal',
  2: 'Ompoal',
  3: 'Yei poal',
  4: 'Nawi poal',
  5: 'Makpal poal',
  6: 'Chibasen poal',
  7: 'Chigome poal',
  8: 'Chikyei poal',
  9: 'Chiknawi poal',
  10: 'Mahtakti poal',
  11: 'Mahtakti wan se poal',
  12: 'Mahtakti wan ome poal',
  13: 'Mahtakti wan yei poal',
  14: 'Mahtakti wan nawi poal',
  15: 'Gaxtol poal',
  16: 'Gaxtol wan se poal',
  17: 'Gaxtol wan ome poal',
  18: 'Gaxtol wan yei poal',
  19: 'Gaxtol wan nawi poal',
};

function convertUnits(n: number): string {
  if (n <= 0) return '';
  if (n <= 10 || n === 15) return UNITS[n];
  if (n < 15) return `mahtakti wan ${UNITS[n - 10]}`;
  return `gaxtol wan ${UNITS[n - 15]}`;
}

interface GroupingChip {
  label: string;
  tone: 'sonteh' | 'poal' | 'base' | 'unidad';
}

function toVigesimalPajapan(num: number): {
  nahuat: string;
  steps: string[];
  chips: GroupingChip[];
} {
  const n = Math.max(0, Math.min(400, Math.floor(num)));
  if (n === 0) {
    return {
      nahuat: 'Nité / Nisé',
      steps: ['0 = Nité / Nisé (cero / nada)'],
      chips: [{ label: '0 · Nité / Nisé', tone: 'unidad' }],
    };
  }
  if (n === 400) {
    return {
      nahuat: 'Se sonteh',
      steps: ['1 × 400 = Se sonteh (una veintena de veintenas)'],
      chips: [{ label: '1 × 400 = 400 · Se sonteh', tone: 'sonteh' }],
    };
  }

  const twenties = Math.floor(n / 20);
  const remainder = n % 20;
  const steps: string[] = [];
  const chips: GroupingChip[] = [];

  if (twenties > 0) {
    const twentyWord = TWENTIES_PREFIX[twenties];
    steps.push(`${twenties} × 20 = ${twenties * 20} (${twentyWord})`);
    chips.push({
      label: `${twenties} × 20 = ${twenties * 20} · ${twentyWord}`,
      tone: 'poal',
    });
  }

  if (remainder > 0) {
    if (remainder >= 15) {
      chips.push({ label: '15 · gaxtol', tone: 'base' });
      const extra = remainder - 15;
      if (extra > 0) {
        chips.push({ label: `${extra} · ${UNITS[extra]}`, tone: 'unidad' });
      }
    } else if (remainder >= 10) {
      chips.push({ label: '10 · mahtakti', tone: 'base' });
      const extra = remainder - 10;
      if (extra > 0) {
        chips.push({ label: `${extra} · ${UNITS[extra]}`, tone: 'unidad' });
      }
    } else {
      chips.push({ label: `${remainder} · ${UNITS[remainder]}`, tone: 'unidad' });
    }
  }

  if (twenties === 0) {
    const unitWord = convertUnits(remainder);
    const formatted = unitWord.charAt(0).toUpperCase() + unitWord.slice(1);
    steps.push(`Unidades (0–19): ${remainder} = ${formatted}`);
    return { nahuat: formatted, steps, chips };
  }

  const twentyWord = TWENTIES_PREFIX[twenties];
  if (remainder === 0) {
    return { nahuat: twentyWord, steps, chips };
  }

  const remWord = convertUnits(remainder);
  steps.push(`+ ${remainder} (${remWord}) unido con "wan"`);
  return {
    nahuat: `${twentyWord} wan ${remWord}`,
    steps,
    chips,
  };
}

interface PronounInfo {
  pronoun: string;
  label: string;
  plural: boolean;
  personIndex: 0 | 1 | 2 | 3 | 4 | 5;
  estarVerb: string;
  serVerb: string;
}

const PRONOUNS: PronounInfo[] = [
  {
    pronoun: 'Neh',
    label: 'Yo',
    plural: false,
    personIndex: 0,
    estarVerb: 'Yo estoy',
    serVerb: 'Yo soy',
  },
  {
    pronoun: 'Teh',
    label: 'Tú',
    plural: false,
    personIndex: 1,
    estarVerb: 'Tú estás',
    serVerb: 'Tú eres',
  },
  {
    pronoun: 'Yeh',
    label: 'Él / Ella',
    plural: false,
    personIndex: 2,
    estarVerb: 'Él / Ella está',
    serVerb: 'Él / Ella es',
  },
  {
    pronoun: 'Tehameh',
    label: 'Nosotros',
    plural: true,
    personIndex: 3,
    estarVerb: 'Nosotros estamos',
    serVerb: 'Nosotros somos',
  },
  {
    pronoun: 'Amehameh',
    label: 'Ustedes',
    plural: true,
    personIndex: 4,
    estarVerb: 'Ustedes están',
    serVerb: 'Ustedes son',
  },
  {
    pronoun: 'Yehameh',
    label: 'Ellos / Ellas',
    plural: true,
    personIndex: 5,
    estarVerb: 'Ellos / Ellas están',
    serVerb: 'Ellos / Ellas son',
  },
];

interface PossessiveRootEntry {
  root: string;
  espanol: string;
  genero: 'm' | 'f';
  forms: { prefix: string; stem: string }[];
}

const POSSESSIVE_ROOTS: PossessiveRootEntry[] = [
  {
    root: 'ax',
    espanol: 'tío',
    genero: 'm',
    forms: [
      { prefix: 'n', stem: 'ax' },
      { prefix: 'm', stem: 'ax' },
      { prefix: 'iy', stem: 'ax' },
      { prefix: 't', stem: 'ax' },
      { prefix: 'amo', stem: 'ax' },
      { prefix: 'in', stem: 'ax' },
    ],
  },
  {
    root: 'iknin',
    espanol: 'hermano',
    genero: 'm',
    forms: [
      { prefix: 'no', stem: 'knin' },
      { prefix: 'mo', stem: 'knin' },
      { prefix: 'iy', stem: 'iknin' },
      { prefix: 'to', stem: 'knin' },
      { prefix: 'amo', stem: 'knin' },
      { prefix: 'in', stem: 'iknin' },
    ],
  },
  {
    root: 'tah',
    espanol: 'padre / papá',
    genero: 'm',
    forms: [
      { prefix: 'no', stem: 'tah' },
      { prefix: 'mo', stem: 'tah' },
      { prefix: 'i', stem: 'tah' },
      { prefix: 'to', stem: 'tah' },
      { prefix: 'amo', stem: 'tah' },
      { prefix: 'in', stem: 'tah' },
    ],
  },
  {
    root: 'ye',
    espanol: 'madre / mamá',
    genero: 'f',
    forms: [
      { prefix: 'no', stem: 'ye' },
      { prefix: 'mo', stem: 'ye' },
      { prefix: 'i', stem: 'ye' },
      { prefix: 'to', stem: 'ye' },
      { prefix: 'amo', stem: 'ye' },
      { prefix: 'in', stem: 'ye' },
    ],
  },
  {
    root: 'tzontegon',
    espanol: 'cabeza',
    genero: 'f',
    forms: [
      { prefix: 'no', stem: 'tzontegon' },
      { prefix: 'mo', stem: 'tzontegon' },
      { prefix: 'i', stem: 'tzontegon' },
      { prefix: 'to', stem: 'tzontegon' },
      { prefix: 'amo', stem: 'tzontegon' },
      { prefix: 'in', stem: 'tzontegon' },
    ],
  },
  {
    root: 'makpal',
    espanol: 'mano / palma',
    genero: 'f',
    forms: [
      { prefix: 'no', stem: 'makpal' },
      { prefix: 'mo', stem: 'makpal' },
      { prefix: 'i', stem: 'makpal' },
      { prefix: 'to', stem: 'makpal' },
      { prefix: 'amo', stem: 'makpal' },
      { prefix: 'in', stem: 'makpal' },
    ],
  },
  {
    root: 'kxi',
    espanol: 'pie',
    genero: 'm',
    forms: [
      { prefix: 'no', stem: 'kxi' },
      { prefix: 'mo', stem: 'kxi' },
      { prefix: 'i', stem: 'kxi' },
      { prefix: 'to', stem: 'kxi' },
      { prefix: 'amo', stem: 'kxi' },
      { prefix: 'in', stem: 'kxi' },
    ],
  },
  {
    root: 'chan',
    espanol: 'casa / hogar',
    genero: 'f',
    forms: [
      { prefix: 'no', stem: 'chan' },
      { prefix: 'mo', stem: 'chan' },
      { prefix: 'i', stem: 'chan' },
      { prefix: 'to', stem: 'chan' },
      { prefix: 'amo', stem: 'chan' },
      { prefix: 'in', stem: 'chan' },
    ],
  },
  {
    root: 'topoh',
    espanol: 'pescado',
    genero: 'm',
    forms: [
      { prefix: 'no', stem: 'topoh' },
      { prefix: 'mo', stem: 'topoh' },
      { prefix: 'i', stem: 'topoh' },
      { prefix: 'to', stem: 'topoh' },
      { prefix: 'amo', stem: 'topoh' },
      { prefix: 'in', stem: 'topoh' },
    ],
  },
  {
    root: 'gawáh',
    espanol: 'caballo',
    genero: 'm',
    forms: [
      { prefix: 'no', stem: 'gawáh' },
      { prefix: 'mo', stem: 'gawáh' },
      { prefix: 'i', stem: 'gawáh' },
      { prefix: 'to', stem: 'gawáh' },
      { prefix: 'amo', stem: 'gawáh' },
      { prefix: 'in', stem: 'gawáh' },
    ],
  },
];

const ESTADOS_ES: Record<string, { sg: string; pl: string }> = {
  Chantitok: { sg: 'viviendo / habitando', pl: 'viviendo / habitando' },
  Goxtok: { sg: 'dormido/a', pl: 'dormidos/as' },
  Isatok: { sg: 'despierto/a', pl: 'despiertos/as' },
  Miktok: { sg: 'muerto/a', pl: 'muertos/as' },
  Westok: { sg: 'acostado/a', pl: 'acostados/as' },
  Mayantok: { sg: 'hambriento/a', pl: 'hambrientos/as' },
  Atanektok: { sg: 'sediento/a', pl: 'sedientos/as' },
  Yolmiktok: { sg: 'triste', pl: 'tristes' },
  Paktok: { sg: 'feliz', pl: 'felices' },
  Chogatok: { sg: 'llorando', pl: 'llorando' },
  Besitok: { sg: 'enojado/a', pl: 'enojados/as' },
};

const OFICIOS_ES: Record<string, { sg: string; pl: string }> = {
  Tamaxtiani: { sg: 'profesor / maestro', pl: 'profesores / maestros' },
  Tegipanoani: { sg: 'trabajador/a', pl: 'trabajadores/as' },
  Tapahtiani: { sg: 'médico / curandero', pl: 'médicos / curanderos' },
  Mihtotiani: { sg: 'bailarín / bailarina', pl: 'bailarines / bailarinas' },
  Tagoani: { sg: 'comprador/a', pl: 'compradores/as' },
  Tanamagani: { sg: 'vendedor/a', pl: 'vendedores/as' },
  Tahbiloani: { sg: 'escritor/a', pl: 'escritores/as' },
  Tatogani: { sg: 'sembrador/a', pl: 'sembradores/as' },
  Motaloani: { sg: 'corredor/a', pl: 'corredores/as' },
  Taxkaloani: { sg: 'persona que hace tortillas', pl: 'personas que hacen tortillas' },
  Taxkalnamagani: { sg: 'vendedora de tortillas', pl: 'vendedoras de tortillas' },
  Topohnamagani: { sg: 'vendedor/a de pescado', pl: 'vendedores/as de pescado' },
  Tatagetzani: { sg: 'conversante', pl: 'conversantes' },
  Tamawisoani: { sg: 'observador/a', pl: 'observadores/as' },
  Tahtoani: { sg: 'hablante / discursante', pl: 'hablantes / discursantes' },
  Tatahtoltiani: { sg: 'lector/a', pl: 'lectores/as' },
};

function getPersonalPrefix(personIndex: PronounInfo['personIndex'], stemLower: string): string {
  if (personIndex === 0) return 'ni';
  if (personIndex === 1) return 'ti';
  if (personIndex === 2) return '';
  if (personIndex === 3) return 'ti';
  if (personIndex === 4) {
    return /^[pbm]/i.test(stemLower) ? 'am' : 'an';
  }
  return '';
}

function getPossessiveSpanish(entry: PossessiveRootEntry, personIndex: number): string {
  switch (personIndex) {
    case 0:
      return `Mi ${entry.espanol}`;
    case 1:
      return `Tu ${entry.espanol}`;
    case 2:
      return `Su ${entry.espanol} (de él / ella)`;
    case 3:
      return `${entry.genero === 'f' ? 'Nuestra' : 'Nuestro'} ${entry.espanol}`;
    case 4:
      return `Su ${entry.espanol} (de ustedes)`;
    default:
      return `Su ${entry.espanol} (de ellos / ellas)`;
  }
}

const QUICK_NUMBERS = [0, 1, 5, 10, 15, 20, 40, 100, 200, 325, 400];

const MAKPAL_LABELS: Record<number, string> = {
  0: '0',
  1: '5 · Makwil',
  2: '10 · Mahtakti',
  3: '15 · Kaxtol',
};

export function LaboratorioPage() {
  const { markWorldVisited } = useProgress();
  const [activeTab, setActiveTab] = useState<LabTab>('calculadora');
  const [numberValue, setNumberValue] = useState<number>(25);
  const [inputText, setInputText] = useState<string>('25');
  const [showVeintenasTable, setShowVeintenasTable] = useState(false);

  const [vocab, setVocab] = useState<VocabularioItem[]>([]);
  const [conjMode, setConjMode] = useState<ConjugadorMode>('estados');
  const [selectedWord, setSelectedWord] = useState<string>('');
  const [selectedPossessiveRoot, setSelectedPossessiveRoot] = useState<string>('ax');

  const [presNombre, setPresNombre] = useState('Xóchitl');
  const [presEdad, setPresEdad] = useState<number>(22);
  const [presEdadText, setPresEdadText] = useState<string>('22');
  const [presLugar, setPresLugar] = useState('Pajapan');
  const [presOficio, setPresOficio] = useState('Tamaxtiani');
  const [presEstado, setPresEstado] = useState('Paktok');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    markWorldVisited('laboratorio');
    getVocabulario().then((rows) => {
      setVocab(rows);
    });
  }, [markWorldVisited]);

  const updateNumber = (next: number) => {
    const clamped = Math.max(0, Math.min(400, Math.floor(next)));
    setNumberValue(clamped);
    setInputText(String(clamped));
  };

  const vigesimalResult = useMemo(() => toVigesimalPajapan(numberValue), [numberValue]);
  const twentiesTable = useMemo(
    () =>
      Array.from({ length: 20 }, (_, i) => {
        const val = (i + 1) * 20;
        return { value: val, nahuat: toVigesimalPajapan(val).nahuat };
      }),
    [],
  );

  // Descomposición del ábaco vigesimal sincronizado
  const abacusSonteh = numberValue === 400 ? 1 : 0;
  const abacusPoal = numberValue === 400 ? 0 : Math.floor(numberValue / 20);
  const abacusRemainder = numberValue === 400 ? 0 : numberValue % 20;
  const abacusMakpal = Math.floor(abacusRemainder / 5);
  const abacusUnidades = abacusRemainder % 5;

  const abacusFormula = useMemo(() => {
    if (numberValue === 0) return '0 = 0';
    const terms: string[] = [];
    if (abacusSonteh > 0) terms.push(`(${abacusSonteh} × 400)`);
    if (abacusPoal > 0) terms.push(`(${abacusPoal} × 20)`);
    if (abacusMakpal > 0) terms.push(String(abacusMakpal * 5));
    if (abacusUnidades > 0) terms.push(String(abacusUnidades));
    return `${numberValue} = ${terms.join(' + ')}`;
  }, [numberValue, abacusSonteh, abacusPoal, abacusMakpal, abacusUnidades]);

  const setAbacusParts = (sonteh: number, poal: number, makpal: number, unidades: number) => {
    if (sonteh >= 1) {
      updateNumber(400);
      return;
    }
    const clampedPoal = Math.max(0, Math.min(19, poal));
    const clampedMakpal = Math.max(0, Math.min(3, makpal));
    const clampedUnidades = Math.max(0, Math.min(4, unidades));
    updateNumber(clampedPoal * 20 + clampedMakpal * 5 + clampedUnidades);
  };

  const estadosList = useMemo(
    () => vocab.filter((v) => v.categoria === 'estados'),
    [vocab],
  );
  const presentacionEstadosList = useMemo(
    () => estadosList.filter((v) => v.nahuat.toLowerCase() !== 'miktok'),
    [estadosList],
  );
  const oficiosList = useMemo(
    () => vocab.filter((v) => v.categoria === 'oficios'),
    [vocab],
  );

  const activeWordList = useMemo(() => {
    if (conjMode === 'oficios') return oficiosList;
    return estadosList;
  }, [conjMode, oficiosList, estadosList]);

  useEffect(() => {
    if (conjMode === 'posesivos') return;
    if (activeWordList.length > 0 && !activeWordList.some((w) => w.nahuat === selectedWord)) {
      setSelectedWord(activeWordList[0].nahuat);
    }
  }, [activeWordList, conjMode, selectedWord]);

  const currentWordObj =
    activeWordList.find((w) => w.nahuat === selectedWord) ?? activeWordList[0];

  const currentPossessiveObj =
    POSSESSIVE_ROOTS.find((r) => r.root === selectedPossessiveRoot) ?? POSSESSIVE_ROOTS[0];

  const conjugations = useMemo(() => {
    if (conjMode === 'posesivos') {
      return PRONOUNS.map((p) => {
        const form = currentPossessiveObj.forms[p.personIndex];
        return {
          ...p,
          showPronoun: false,
          negWord: '',
          prefix: form.prefix,
          stem: form.stem,
          suffix: '',
          prefixHint: `Prefijo: ${form.prefix}`,
          translation: getPossessiveSpanish(currentPossessiveObj, p.personIndex),
        };
      });
    }

    const base = currentWordObj?.nahuat ?? (conjMode === 'oficios' ? 'Tamaxtiani' : 'Paktok');
    const baseLower = base.toLowerCase();

    return PRONOUNS.map((p) => {
      const prefix = getPersonalPrefix(p.personIndex, baseLower);

      if (conjMode === 'oficios') {
        const hasNi = /ni$/i.test(baseLower);
        const stem = p.plural && hasNi ? baseLower.slice(0, -2) : baseLower;
        const suffix = p.plural && hasNi ? 'nimeh' : '';
        const esMap = OFICIOS_ES[base];
        const esNoun = esMap
          ? p.plural
            ? esMap.pl
            : esMap.sg
          : (currentWordObj?.espanol ?? base).toLowerCase();
        return {
          ...p,
          showPronoun: true,
          negWord: '',
          prefix,
          stem,
          suffix,
          prefixHint: prefix ? `Prefijo: ${prefix}` : 'Prefijo: ∅',
          translation: `${p.serVerb} ${esNoun}`,
        };
      }

      const hasTok = /tok$/i.test(baseLower);
      const stem = p.plural && hasTok ? baseLower.slice(0, -3) : baseLower;
      const suffix = p.plural && hasTok ? 'togeh' : '';
      const esMap = ESTADOS_ES[base];
      const esState = esMap
        ? p.plural
          ? esMap.pl
          : esMap.sg
        : (currentWordObj?.espanol ?? base).toLowerCase();

      if (conjMode === 'negacion') {
        const negVerb = p.estarVerb.replace(/^(\S+(?: \/ \S+)?)\s+/, '$1 nunca ');
        return {
          ...p,
          showPronoun: true,
          negWord: 'nigeman',
          prefix,
          stem,
          suffix,
          prefixHint: prefix ? `Prefijo: ${prefix}` : 'Prefijo: ∅',
          translation: `${negVerb} ${esState}`,
        };
      }

      return {
        ...p,
        showPronoun: true,
        negWord: '',
        prefix,
        stem,
        suffix,
        prefixHint: prefix ? `${prefix}-` : '∅-',
        translation: `${p.estarVerb} ${esState}`,
      };
    });
  }, [conjMode, currentPossessiveObj, currentWordObj]);

  const edadVigesimal = useMemo(
    () => toVigesimalPajapan(presEdad).nahuat.toLowerCase(),
    [presEdad],
  );

  const presOficioEs = useMemo(() => {
    const mapped = OFICIOS_ES[presOficio]?.sg;
    if (mapped) return mapped;
    const found = oficiosList.find((o) => o.nahuat === presOficio);
    return (found?.espanol ?? presOficio).toLowerCase();
  }, [oficiosList, presOficio]);

  const presEstadoEs = useMemo(() => {
    const mapped = ESTADOS_ES[presEstado]?.sg;
    if (mapped) return mapped;
    const found = presentacionEstadosList.find((e) => e.nahuat === presEstado);
    return (found?.espanol ?? presEstado).toLowerCase();
  }, [presentacionEstadosList, presEstado]);

  const presentationText = `Pia, neh notoga ${presNombre || '...'}. Nikpia ${edadVigesimal} xiwit. Neh nichanti ${presLugar || '...'}. Neh ni${presOficio.toLowerCase()} wan ni${presEstado.toLowerCase()}.`;

  const presentationSpanish = `Hola, me llamo ${presNombre || '...'}. Tengo ${presEdad} ${presEdad === 1 ? 'año' : 'años'}. Vivo en ${presLugar || '...'}. Soy ${presOficioEs} y estoy ${presEstadoEs}.`;

  const handleCopyPresentation = async () => {
    try {
      await navigator.clipboard.writeText(presentationText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignorar si el portapapeles no está disponible
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-md md:px-xl py-lg flex flex-col gap-lg">
      <section className="rounded-2xl bg-white border border-surface-container-high border-t-4 border-t-maiz shadow-card p-md md:p-lg flex flex-col gap-md">
        <div className="flex flex-wrap items-center justify-between gap-sm">
          <div className="flex flex-wrap items-center gap-sm">
            <span className="px-sm py-0.5 rounded-full bg-maiz-tint text-maiz-text border border-maiz/35 font-label text-label-sm">
              Módulo 04 · Tapoalmeh 0–400
            </span>
            <h1 className="font-display text-headline-lg md:text-display-md text-maiz-text">
              Laboratorio y Números
            </h1>
          </div>
        </div>

        <div
          className="flex flex-wrap items-center gap-sm"
          role="tablist"
          aria-label="Herramientas del Laboratorio"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'calculadora'}
            onClick={() => setActiveTab('calculadora')}
            className={`inline-flex items-center gap-xs px-md py-xs rounded-xl border font-title text-title-md transition-colors cursor-pointer ${
              activeTab === 'calculadora'
                ? 'bg-maiz-deep text-white border-maiz-deep shadow-sm'
                : 'bg-surface text-maiz-text border-surface-container-high hover:bg-maiz-tint hover:border-maiz/40'
            }`}
          >
            <span className="material-symbols-rounded icon-filled text-title-lg" aria-hidden="true">
              calculate
            </span>
            <span>Calculadora 0–400</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'conjugador'}
            onClick={() => setActiveTab('conjugador')}
            className={`inline-flex items-center gap-xs px-md py-xs rounded-xl border font-title text-title-md transition-colors cursor-pointer ${
              activeTab === 'conjugador'
                ? 'bg-selva-deep text-white border-selva-deep shadow-sm'
                : 'bg-surface text-selva-text border-surface-container-high hover:bg-selva-tint hover:border-selva/40'
            }`}
          >
            <span className="material-symbols-rounded icon-filled text-title-lg" aria-hidden="true">
              tune
            </span>
            <span>Conjugador</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'presentacion'}
            onClick={() => setActiveTab('presentacion')}
            className={`inline-flex items-center gap-xs px-md py-xs rounded-xl border font-title text-title-md transition-colors cursor-pointer ${
              activeTab === 'presentacion'
                ? 'bg-coral text-white border-coral-deep shadow-sm'
                : 'bg-surface text-coral-text border-surface-container-high hover:bg-coral-tint hover:border-coral/40'
            }`}
          >
            <span className="material-symbols-rounded icon-filled text-title-lg" aria-hidden="true">
              badge
            </span>
            <span>Mi Presentación</span>
          </button>
        </div>
      </section>

      {activeTab === 'calculadora' && (
        <section
          key={activeTab}
          className="flex flex-col gap-md animate-fade-up"
          aria-label="Calculadora Vigesimal 0-400"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-md items-stretch">
            <div className="lg:col-span-5 h-full rounded-2xl bg-white border border-surface-container-high border-t-4 border-t-maiz-deep shadow-card p-md md:p-lg flex flex-col justify-between gap-md">
              <div className="flex flex-col gap-md">
                <div className="flex flex-wrap items-center justify-between gap-sm">
                  <label
                    className="font-headline text-title-lg text-maiz-text"
                    htmlFor="vigesimal-input"
                  >
                    Ingresa un número (0–400)
                  </label>
                  <input
                    id="vigesimal-input"
                    type="text"
                    inputMode="numeric"
                    value={inputText}
                    onChange={(e) => {
                      const raw = e.target.value.replace(/[^0-9]/g, '');
                      setInputText(raw);
                      if (raw !== '') {
                        const parsed = Number.parseInt(raw, 10);
                        if (!Number.isNaN(parsed)) {
                          const clamped = Math.max(0, Math.min(400, parsed));
                          setNumberValue(clamped);
                          if (parsed > 400) {
                            setInputText('400');
                          }
                        }
                      }
                    }}
                    onBlur={() => setInputText(String(numberValue))}
                    aria-label="Número vigesimal entre 0 y 400"
                    className="w-24 rounded-xl border border-maiz-deep/60 bg-surface px-sm py-xs text-center font-display text-headline-md text-maiz-text tabular-nums focus:outline-none focus:ring-2 focus:ring-maiz-deep/25"
                  />
                </div>

                <input
                  type="range"
                  min={0}
                  max={400}
                  value={numberValue}
                  onChange={(e) => updateNumber(Number(e.target.value))}
                  aria-label="Deslizador de número vigesimal"
                  className="w-full accent-maiz-deep cursor-pointer"
                />

                <div className="flex flex-col gap-xs">
                  <span className="font-label text-label-sm text-on-surface-muted">
                    Ejemplos rápidos:
                  </span>
                  <div className="flex flex-wrap gap-xs">
                    {QUICK_NUMBERS.map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => updateNumber(n)}
                        className={`px-sm py-0.5 rounded-full border font-label text-label-sm tabular-nums transition-colors cursor-pointer ${
                          numberValue === n
                            ? 'bg-maiz-deep text-white border-maiz-deep'
                            : 'bg-surface text-maiz-text border-surface-container-high hover:bg-maiz-tint hover:border-maiz/40'
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex-1 rounded-xl bg-surface border border-surface-container-high border-l-4 border-l-maiz-deep p-md flex flex-col justify-between gap-md">
                <div className="flex flex-col gap-md">
                  <div className="flex flex-col gap-0.5">
                    <span className="font-label text-label-sm text-maiz-text">
                      En Náhuat de Pajapan:
                    </span>
                    <p
                      key={vigesimalResult.nahuat}
                      className="font-display text-headline-lg md:text-display-md text-maiz-text leading-tight animate-scale-in"
                    >
                      {vigesimalResult.nahuat}
                    </p>
                  </div>

                  <div className="flex flex-col gap-xs pt-sm border-t border-surface-container-high">
                    <span className="font-label text-label-sm text-on-surface-muted">
                      Agrupación matemática (poal + wan):
                    </span>
                    <div
                      key={numberValue}
                      className="flex flex-wrap items-center gap-xs animate-fade-up"
                    >
                      {vigesimalResult.chips.map((chip, idx) => {
                        const chipToneClasses =
                          chip.tone === 'sonteh'
                            ? 'bg-bugambilia-tint border-bugambilia/35 text-bugambilia-text'
                            : chip.tone === 'poal'
                              ? 'bg-mar-tint border-mar/35 text-mar-text'
                              : chip.tone === 'base'
                                ? 'bg-selva-tint border-selva/35 text-selva-text'
                                : 'bg-coral-tint border-coral/35 text-coral-text';
                        return (
                          <span key={chip.label} className="inline-flex items-center gap-xs">
                            {idx > 0 && (
                              <span
                                className="font-display text-title-md text-maiz-text px-0.5"
                                aria-hidden="true"
                              >
                                +
                              </span>
                            )}
                            <span
                              className={`px-sm py-0.5 rounded-lg border font-label text-label-sm ${chipToneClasses}`}
                            >
                              {chip.label}
                            </span>
                          </span>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex flex-col gap-xs pt-sm border-t border-surface-container-high">
                    <span className="font-label text-label-sm text-on-surface-muted">
                      Desglose paso a paso:
                    </span>
                    {vigesimalResult.steps.map((step) => (
                      <p key={step} className="font-body text-body-sm text-on-surface">
                        {step}
                      </p>
                    ))}
                  </div>
                </div>

                <div className="pt-sm border-t border-surface-container-high flex flex-col gap-xs">
                  <span className="font-label text-label-sm text-on-surface-muted">
                    Claves del sistema vigesimal:
                  </span>
                  <div className="flex flex-wrap gap-xs">
                    <span className="px-sm py-0.5 rounded-lg bg-white border border-surface-container-high font-label text-label-sm text-selva-text">
                      5 · makpal
                    </span>
                    <span className="px-sm py-0.5 rounded-lg bg-white border border-surface-container-high font-label text-label-sm text-selva-text">
                      10 · mahtakti
                    </span>
                    <span className="px-sm py-0.5 rounded-lg bg-white border border-surface-container-high font-label text-label-sm text-selva-text">
                      15 · gaxtol
                    </span>
                    <span className="px-sm py-0.5 rounded-lg bg-white border border-surface-container-high font-label text-label-sm text-mar-text">
                      20 · poal
                    </span>
                    <span className="px-sm py-0.5 rounded-lg bg-white border border-surface-container-high font-label text-label-sm text-maiz-text">
                      + · wan
                    </span>
                    <span className="px-sm py-0.5 rounded-lg bg-white border border-surface-container-high font-label text-label-sm text-bugambilia-text">
                      400 · sonteh
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 h-full rounded-2xl bg-white border border-surface-container-high border-t-4 border-t-mar-deep shadow-card p-md md:p-lg flex flex-col gap-md">
              <div className="flex items-center gap-sm">
                <span
                  className="material-symbols-rounded text-headline-md text-mar-text icon-filled"
                  aria-hidden="true"
                >
                  view_stream
                </span>
                <div>
                  <h2 className="font-headline text-title-lg text-mar-text">
                    Ábaco Vigesimal Interactivo
                  </h2>
                  <p className="font-body text-label-sm text-on-surface-muted">
                    Toca las cuentas sobre cada varilla o usa − / + para construir cualquier número
                  </p>
                </div>
              </div>

              {/* Encabezado numérico grande y vivo sincronizado */}
              <div className="rounded-xl bg-surface border border-surface-container-high border-l-4 border-l-mar-deep p-md flex flex-col gap-xs">
                <div className="flex flex-wrap items-center justify-between gap-sm">
                  <div className="flex flex-wrap items-baseline gap-sm">
                    <span
                      className="font-display text-display-lg text-mar-text tabular-nums leading-none"
                      aria-live="polite"
                    >
                      {numberValue}
                    </span>
                    <span className="px-sm py-0.5 rounded-lg bg-white border border-surface-container-high font-label text-label-md text-on-surface tabular-nums">
                      {abacusFormula}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => updateNumber(0)}
                    className="inline-flex items-center gap-xs px-sm py-xs rounded-xl bg-white text-mar-text border border-outline-warm font-label text-label-sm hover:bg-mar-tint transition-colors cursor-pointer"
                  >
                    <span className="material-symbols-rounded text-body-md" aria-hidden="true">
                      restart_alt
                    </span>
                    <span>Reiniciar a 0</span>
                  </button>
                </div>
                <p className="font-headline text-title-md text-maiz-text">
                  {vigesimalResult.nahuat}
                </p>
              </div>

              <div className="flex flex-col gap-xs">
                {/* Varilla 1: Sonteh x400 (0-1) */}
                <div className="rounded-xl bg-surface border border-surface-container-high border-l-4 border-l-bugambilia px-md py-sm flex flex-col gap-xs">
                  <div className="flex flex-wrap items-center justify-between gap-xs">
                    <div className="flex flex-wrap items-center gap-xs">
                      <span className="font-headline text-label-md text-bugambilia-text">
                        Sonteh · Centena vigesimal (×400)
                      </span>
                      <span className="px-sm py-0.5 rounded-full bg-bugambilia-tint text-bugambilia-text border border-bugambilia/25 font-label text-label-sm tabular-nums">
                        {abacusSonteh} × 400 = {abacusSonteh * 400}
                      </span>
                    </div>
                    <div className="flex items-center gap-xs shrink-0">
                      <button
                        type="button"
                        onClick={() => setAbacusParts(0, 0, 0, 0)}
                        disabled={abacusSonteh === 0}
                        aria-label="Restar 1 sonteh"
                        className="w-7 h-7 rounded-lg bg-white border border-bugambilia/50 text-bugambilia-text flex items-center justify-center hover:bg-bugambilia-tint disabled:opacity-40 cursor-pointer"
                      >
                        <span className="material-symbols-rounded text-title-md" aria-hidden="true">
                          remove
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setAbacusParts(1, 0, 0, 0)}
                        disabled={abacusSonteh === 1}
                        aria-label="Sumar 1 sonteh"
                        className="w-7 h-7 rounded-lg bg-bugambilia-deep border border-bugambilia-deep text-white flex items-center justify-center hover:opacity-90 disabled:opacity-40 cursor-pointer"
                      >
                        <span className="material-symbols-rounded text-title-md" aria-hidden="true">
                          add
                        </span>
                      </button>
                    </div>
                  </div>
                  <div className="relative flex items-center gap-sm py-1">
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 h-1 rounded-full bg-bugambilia/20"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        abacusSonteh === 1 ? setAbacusParts(0, 0, 0, 0) : setAbacusParts(1, 0, 0, 0)
                      }
                      aria-label="Alternar cuenta de 400 (Sonteh)"
                      aria-pressed={abacusSonteh === 1}
                      className={`relative z-10 h-7 w-14 rounded-full border-2 transition-all cursor-pointer ${
                        abacusSonteh === 1
                          ? 'bg-bugambilia-deep border-bugambilia-deep scale-105 shadow-sm'
                          : 'bg-white border-bugambilia/50 hover:bg-bugambilia-tint'
                      }`}
                    />
                  </div>
                </div>

                {/* Varilla 2: Veintenas · Poal x20 (0-19) */}
                <div className="rounded-xl bg-surface border border-surface-container-high border-l-4 border-l-mar px-md py-sm flex flex-col gap-xs">
                  <div className="flex flex-wrap items-center justify-between gap-xs">
                    <div className="flex flex-wrap items-center gap-xs">
                      <span className="font-headline text-label-md text-mar-text">
                        Veintenas · Poal (×20)
                      </span>
                      <span className="px-sm py-0.5 rounded-full bg-mar-tint text-mar-text border border-mar/25 font-label text-label-sm tabular-nums">
                        {abacusPoal} × 20 = {abacusPoal * 20}
                      </span>
                    </div>
                    <div className="flex items-center gap-xs shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          setAbacusParts(0, Math.max(0, abacusPoal - 1), abacusMakpal, abacusUnidades)
                        }
                        disabled={abacusSonteh === 0 && abacusPoal === 0}
                        aria-label="Restar 1 veintena"
                        className="w-7 h-7 rounded-lg bg-white border border-mar/50 text-mar-text flex items-center justify-center hover:bg-mar-tint disabled:opacity-40 cursor-pointer"
                      >
                        <span className="material-symbols-rounded text-title-md" aria-hidden="true">
                          remove
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setAbacusParts(
                            0,
                            abacusSonteh === 1 ? 1 : Math.min(19, abacusPoal + 1),
                            abacusSonteh === 1 ? 0 : abacusMakpal,
                            abacusSonteh === 1 ? 0 : abacusUnidades,
                          )
                        }
                        disabled={abacusSonteh === 0 && abacusPoal === 19}
                        aria-label="Sumar 1 veintena"
                        className="w-7 h-7 rounded-lg bg-mar-deep border border-mar-deep text-white flex items-center justify-center hover:opacity-90 disabled:opacity-40 cursor-pointer"
                      >
                        <span className="material-symbols-rounded text-title-md" aria-hidden="true">
                          add
                        </span>
                      </button>
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <div className="relative inline-flex items-center justify-between gap-1 min-w-full py-1">
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 h-1 rounded-full bg-mar/20"
                      />
                      {Array.from({ length: 19 }, (_, idx) => {
                        const active = idx < abacusPoal;
                        const targetCount = idx + 1 === abacusPoal ? idx : idx + 1;
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() =>
                              setAbacusParts(
                                0,
                                targetCount,
                                abacusSonteh === 1 ? 0 : abacusMakpal,
                                abacusSonteh === 1 ? 0 : abacusUnidades,
                              )
                            }
                            aria-label={`Fijar ${targetCount} veintenas (${targetCount * 20})`}
                            aria-pressed={active}
                            className={`relative z-10 w-6 h-6 shrink-0 rounded-full border-2 transition-all cursor-pointer ${
                              active
                                ? 'bg-mar-deep border-mar-deep scale-105 shadow-sm'
                                : 'bg-white border-mar/50 hover:bg-mar-tint'
                            }`}
                          />
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Varilla 3: Quincena / Decena · Makpal x5 (0-3) */}
                <div className="rounded-xl bg-surface border border-surface-container-high border-l-4 border-l-selva px-md py-sm flex flex-col gap-xs">
                  <div className="flex flex-wrap items-center justify-between gap-xs">
                    <div className="flex flex-wrap items-center gap-xs">
                      <span className="font-headline text-label-md text-selva-text">
                        Quincena / Decena · Makpal (×5)
                      </span>
                      <span className="px-sm py-0.5 rounded-full bg-selva-tint text-selva-text border border-selva/25 font-label text-label-sm tabular-nums">
                        {abacusMakpal} × 5 = {abacusMakpal * 5}
                      </span>
                      <span className="px-sm py-0.5 rounded-full bg-white text-selva-text border border-selva/30 font-label text-label-sm">
                        {MAKPAL_LABELS[abacusMakpal]}
                      </span>
                    </div>
                    <div className="flex items-center gap-xs shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          setAbacusParts(0, abacusPoal, Math.max(0, abacusMakpal - 1), abacusUnidades)
                        }
                        disabled={abacusSonteh === 0 && abacusMakpal === 0}
                        aria-label="Restar 5 unidades"
                        className="w-7 h-7 rounded-lg bg-white border border-selva/50 text-selva-text flex items-center justify-center hover:bg-selva-tint disabled:opacity-40 cursor-pointer"
                      >
                        <span className="material-symbols-rounded text-title-md" aria-hidden="true">
                          remove
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setAbacusParts(
                            0,
                            abacusSonteh === 1 ? 0 : abacusPoal,
                            abacusSonteh === 1 ? 1 : Math.min(3, abacusMakpal + 1),
                            abacusSonteh === 1 ? 0 : abacusUnidades,
                          )
                        }
                        disabled={abacusSonteh === 0 && abacusMakpal === 3}
                        aria-label="Sumar 5 unidades"
                        className="w-7 h-7 rounded-lg bg-selva-deep border border-selva-deep text-white flex items-center justify-center hover:opacity-90 disabled:opacity-40 cursor-pointer"
                      >
                        <span className="material-symbols-rounded text-title-md" aria-hidden="true">
                          add
                        </span>
                      </button>
                    </div>
                  </div>
                  <div className="relative flex items-center gap-sm py-1">
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 h-1 rounded-full bg-selva/20"
                    />
                    {Array.from({ length: 3 }, (_, idx) => {
                      const active = idx < abacusMakpal;
                      const targetCount = idx + 1 === abacusMakpal ? idx : idx + 1;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() =>
                            setAbacusParts(
                              0,
                              abacusSonteh === 1 ? 0 : abacusPoal,
                              targetCount,
                              abacusSonteh === 1 ? 0 : abacusUnidades,
                            )
                          }
                          aria-label={`Fijar ${targetCount} grupos de cinco (${targetCount * 5})`}
                          aria-pressed={active}
                          className={`relative z-10 h-7 w-12 rounded-full border-2 transition-all cursor-pointer ${
                            active
                              ? 'bg-selva-deep border-selva-deep scale-105 shadow-sm'
                              : 'bg-white border-selva/50 hover:bg-selva-tint'
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>

                {/* Varilla 4: Unidades x1 (0-4) */}
                <div className="rounded-xl bg-surface border border-surface-container-high border-l-4 border-l-coral px-md py-sm flex flex-col gap-xs">
                  <div className="flex flex-wrap items-center justify-between gap-xs">
                    <div className="flex flex-wrap items-center gap-xs">
                      <span className="font-headline text-label-md text-coral-text">
                        Unidades (×1)
                      </span>
                      <span className="px-sm py-0.5 rounded-full bg-coral-tint text-coral-text border border-coral/25 font-label text-label-sm tabular-nums">
                        {abacusUnidades} × 1 = {abacusUnidades}
                      </span>
                    </div>
                    <div className="flex items-center gap-xs shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          setAbacusParts(
                            0,
                            abacusPoal,
                            abacusMakpal,
                            Math.max(0, abacusUnidades - 1),
                          )
                        }
                        disabled={abacusSonteh === 0 && abacusUnidades === 0}
                        aria-label="Restar 1 unidad"
                        className="w-7 h-7 rounded-lg bg-white border border-coral/50 text-coral-text flex items-center justify-center hover:bg-coral-tint disabled:opacity-40 cursor-pointer"
                      >
                        <span className="material-symbols-rounded text-title-md" aria-hidden="true">
                          remove
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setAbacusParts(
                            0,
                            abacusSonteh === 1 ? 0 : abacusPoal,
                            abacusSonteh === 1 ? 0 : abacusMakpal,
                            abacusSonteh === 1 ? 1 : Math.min(4, abacusUnidades + 1),
                          )
                        }
                        disabled={abacusSonteh === 0 && abacusUnidades === 4}
                        aria-label="Sumar 1 unidad"
                        className="w-7 h-7 rounded-lg bg-coral border border-coral-deep text-white flex items-center justify-center hover:bg-coral-deep disabled:opacity-40 cursor-pointer"
                      >
                        <span className="material-symbols-rounded text-title-md" aria-hidden="true">
                          add
                        </span>
                      </button>
                    </div>
                  </div>
                  <div className="relative flex items-center gap-sm py-1">
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 h-1 rounded-full bg-coral/20"
                    />
                    {Array.from({ length: 4 }, (_, idx) => {
                      const active = idx < abacusUnidades;
                      const targetCount = idx + 1 === abacusUnidades ? idx : idx + 1;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() =>
                            setAbacusParts(
                              0,
                              abacusSonteh === 1 ? 0 : abacusPoal,
                              abacusSonteh === 1 ? 0 : abacusMakpal,
                              targetCount,
                            )
                          }
                          aria-label={`Fijar ${targetCount} unidades`}
                          aria-pressed={active}
                          className={`relative z-10 w-7 h-7 rounded-full border-2 transition-all cursor-pointer ${
                            active
                              ? 'bg-coral border-coral-deep scale-105 shadow-sm'
                              : 'bg-white border-coral/50 hover:bg-coral-tint'
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Tabla de referencia 20–400 colapsable (cerrada por defecto) */}
          <div className="rounded-2xl bg-white border border-surface-container-high shadow-card overflow-hidden">
            <button
              type="button"
              aria-expanded={showVeintenasTable}
              aria-controls="tabla-veintenas-panel"
              onClick={() => setShowVeintenasTable((prev) => !prev)}
              className="w-full px-md md:px-lg py-md flex items-center justify-between gap-sm text-left hover:bg-surface transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-sm">
                <span
                  className="material-symbols-rounded text-title-lg text-maiz-text"
                  aria-hidden="true"
                >
                  table_chart
                </span>
                <span className="font-headline text-title-lg text-maiz-text">
                  Ver tabla de referencia 20–400
                </span>
              </div>
              <span
                className="material-symbols-rounded text-headline-md text-maiz-text"
                aria-hidden="true"
              >
                {showVeintenasTable ? 'expand_less' : 'expand_more'}
              </span>
            </button>

            {showVeintenasTable && (
              <div
                id="tabla-veintenas-panel"
                className="px-md md:px-lg pb-md md:pb-lg pt-sm border-t border-surface-container-high"
              >
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-sm">
                  {twentiesTable.map((row) => (
                    <button
                      key={row.value}
                      type="button"
                      onClick={() => updateNumber(row.value)}
                      className={`rounded-xl border p-sm text-left flex items-center justify-between gap-xs transition-colors cursor-pointer ${
                        numberValue === row.value
                          ? 'bg-maiz-deep text-white border-maiz-deep shadow-sm'
                          : 'bg-surface text-on-surface border-surface-container-high hover:bg-maiz-tint hover:border-maiz/40'
                      }`}
                    >
                      <span className="font-display text-title-md shrink-0 tabular-nums">
                        {row.value}
                      </span>
                      <span className="font-body text-label-sm text-right leading-snug">
                        {row.nahuat}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {activeTab === 'conjugador' && (
        <section
          key={activeTab}
          className="flex flex-col gap-md animate-fade-up"
          aria-label="Conjugador de 6 personas"
        >
          <div className="rounded-2xl bg-white border border-surface-container-high border-t-4 border-t-selva shadow-card p-md md:p-lg flex flex-col gap-md">
            <div className="flex flex-wrap items-end justify-between gap-md">
              <div className="flex flex-wrap gap-xs" role="group" aria-label="Modos de conjugación">
                {(
                  [
                    { id: 'posesivos', label: 'Posesivos' },
                    { id: 'estados', label: 'Estados (tok / togeh)' },
                    { id: 'oficios', label: 'Oficios (ni / nimeh)' },
                    { id: 'negacion', label: 'Negación (nigeman)' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setConjMode(m.id)}
                    className={`px-md py-xs rounded-full border font-label text-label-sm transition-colors cursor-pointer ${
                      conjMode === m.id
                        ? 'bg-selva-deep text-white border-selva-deep shadow-sm'
                        : 'bg-surface text-selva-text border-surface-container-high hover:bg-selva-tint hover:border-selva/40'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              {conjMode === 'posesivos' ? (
                <div className="flex flex-col gap-0.5 w-full sm:w-72">
                  <label className="font-label text-label-sm text-selva-text" htmlFor="conj-pos-root">
                    Selecciona una raíz verificada:
                  </label>
                  <select
                    id="conj-pos-root"
                    value={currentPossessiveObj.root}
                    onChange={(e) => setSelectedPossessiveRoot(e.target.value)}
                    className="rounded-xl border border-outline-warm bg-surface px-md py-xs font-body text-body-md text-on-surface focus:outline-none focus:border-selva focus:ring-2 focus:ring-selva/20"
                  >
                    {POSSESSIVE_ROOTS.map((entry) => (
                      <option key={entry.root} value={entry.root}>
                        {entry.root} ({entry.espanol})
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="flex flex-col gap-0.5 w-full sm:w-72">
                  <label className="font-label text-label-sm text-selva-text" htmlFor="conj-word">
                    Selecciona una palabra del vocabulario:
                  </label>
                  <select
                    id="conj-word"
                    value={currentWordObj?.nahuat ?? ''}
                    onChange={(e) => setSelectedWord(e.target.value)}
                    className="rounded-xl border border-outline-warm bg-surface px-md py-xs font-body text-body-md text-on-surface focus:outline-none focus:border-selva focus:ring-2 focus:ring-selva/20"
                  >
                    {activeWordList.map((w) => (
                      <option key={w.id} value={w.nahuat}>
                        {w.nahuat} ({w.espanol})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-sm text-label-sm font-label">
              <span className="inline-flex items-center gap-xs px-sm py-0.5 rounded-full bg-coral-tint border border-coral/30 text-coral-text">
                <span>Prefijo personal / posesivo</span>
              </span>
              {conjMode !== 'posesivos' && (
                <span className="inline-flex items-center gap-xs px-sm py-0.5 rounded-full bg-mar-tint border border-mar/30 text-mar-text">
                  <span>Sufijo plural (togeh / nimeh)</span>
                </span>
              )}
              {conjMode !== 'posesivos' && (
                <span className="font-body text-on-surface-muted">
                  Nota: con Amehameh se usa am antes de p, b, m y an en el resto.
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-sm">
              {conjugations.map((c) => (
                <article
                  key={c.pronoun}
                  className="rounded-xl bg-surface border border-surface-container-high hover:border-outline-warm transition-colors p-md flex flex-col gap-xs"
                >
                  <div className="flex items-center justify-between gap-xs">
                    <span className="font-label text-label-sm text-selva-text">
                      {c.pronoun} ({c.label})
                    </span>
                    <span className="px-sm py-0.5 rounded-full bg-coral-tint text-coral-text border border-coral/25 font-label text-label-sm">
                      {c.prefixHint}
                    </span>
                  </div>
                  <p className="font-headline text-title-lg text-on-surface break-words">
                    {c.showPronoun && <span>{c.pronoun} </span>}
                    {c.negWord && <span className="text-bugambilia-text">{c.negWord} </span>}
                    {c.prefix && (
                      <span className="text-coral-text underline decoration-2 underline-offset-4">
                        {c.prefix}
                      </span>
                    )}
                    <span>{c.stem}</span>
                    {c.suffix && (
                      <span className="text-mar-text underline decoration-2 underline-offset-4">
                        {c.suffix}
                      </span>
                    )}
                  </p>
                  <p className="font-body text-body-sm text-on-surface-muted">{c.translation}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {activeTab === 'presentacion' && (
        <section
          key={activeTab}
          className="grid grid-cols-1 lg:grid-cols-12 gap-md items-stretch animate-fade-up"
          aria-label="Mi Presentación"
        >
          <div className="lg:col-span-6 rounded-2xl bg-white border border-surface-container-high border-t-4 border-t-coral shadow-card p-md md:p-lg flex flex-col gap-sm">
            <h2 className="font-headline text-title-lg text-coral-text">
              Completa tus datos
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-sm">
              <div className="sm:col-span-2 flex flex-col gap-0.5">
                <label className="font-label text-label-sm text-on-surface" htmlFor="pres-nombre">
                  Nombre
                </label>
                <input
                  id="pres-nombre"
                  type="text"
                  value={presNombre}
                  onChange={(e) => setPresNombre(e.target.value)}
                  className="rounded-xl border border-outline-warm bg-surface px-md py-xs font-body text-body-md text-on-surface focus:outline-none focus:border-coral focus:ring-2 focus:ring-coral/20"
                />
              </div>

              <div className="flex flex-col gap-0.5">
                <label className="font-label text-label-sm text-on-surface" htmlFor="pres-edad">
                  Edad (1–120)
                </label>
                <input
                  id="pres-edad"
                  type="text"
                  inputMode="numeric"
                  value={presEdadText}
                  onChange={(e) => {
                    const raw = e.target.value.replace(/[^0-9]/g, '');
                    setPresEdadText(raw);
                    if (raw !== '') {
                      const parsed = Number.parseInt(raw, 10);
                      if (!Number.isNaN(parsed) && parsed >= 1) {
                        const clamped = Math.min(120, parsed);
                        setPresEdad(clamped);
                        if (parsed > 120) {
                          setPresEdadText('120');
                        }
                      }
                    }
                  }}
                  onBlur={() => {
                    const parsed = Number.parseInt(presEdadText, 10);
                    const safeAge = Number.isNaN(parsed)
                      ? presEdad
                      : Math.max(1, Math.min(120, parsed));
                    setPresEdad(safeAge);
                    setPresEdadText(String(safeAge));
                  }}
                  className="rounded-xl border border-outline-warm bg-surface px-md py-xs font-body text-body-md text-on-surface tabular-nums focus:outline-none focus:border-coral focus:ring-2 focus:ring-coral/20"
                />
              </div>
            </div>

            <p className="font-label text-label-sm text-on-surface-muted">
              Edad en náhuat: <span className="text-coral-text">{edadVigesimal}</span>
            </p>

            <div className="flex flex-col gap-0.5">
              <label className="font-label text-label-sm text-on-surface" htmlFor="pres-lugar">
                Lugar donde vives
              </label>
              <input
                id="pres-lugar"
                type="text"
                value={presLugar}
                onChange={(e) => setPresLugar(e.target.value)}
                className="rounded-xl border border-outline-warm bg-surface px-md py-xs font-body text-body-md text-on-surface focus:outline-none focus:border-coral focus:ring-2 focus:ring-coral/20"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-sm">
              <div className="flex flex-col gap-0.5">
                <label className="font-label text-label-sm text-on-surface" htmlFor="pres-oficio">
                  Ocupación
                </label>
                <select
                  id="pres-oficio"
                  value={presOficio}
                  onChange={(e) => setPresOficio(e.target.value)}
                  className="rounded-xl border border-outline-warm bg-surface px-md py-xs font-body text-body-md text-on-surface focus:outline-none focus:border-coral focus:ring-2 focus:ring-coral/20"
                >
                  {oficiosList.map((o) => (
                    <option key={o.id} value={o.nahuat}>
                      {o.nahuat} ({o.espanol})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-0.5">
                <label className="font-label text-label-sm text-on-surface" htmlFor="pres-estado">
                  Estado / Rasgo físico
                </label>
                <select
                  id="pres-estado"
                  value={presEstado}
                  onChange={(e) => setPresEstado(e.target.value)}
                  className="rounded-xl border border-outline-warm bg-surface px-md py-xs font-body text-body-md text-on-surface focus:outline-none focus:border-coral focus:ring-2 focus:ring-coral/20"
                >
                  {presentacionEstadosList.map((est) => (
                    <option key={est.id} value={est.nahuat}>
                      {est.nahuat} ({est.espanol})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 rounded-2xl bg-white border border-surface-container-high border-t-4 border-t-coral shadow-card p-md md:p-lg flex flex-col justify-between gap-md">
            <div className="flex flex-col gap-sm">
              <div className="flex items-center justify-between gap-sm">
                <h2 className="font-headline text-title-lg text-coral-text">
                  Mi Presentación en Náhuat
                </h2>
                <span className="px-sm py-0.5 rounded-full bg-coral-tint text-coral-text border border-coral/30 font-label text-label-sm">
                  Tarjeta en Tiempo Real
                </span>
              </div>
              <p className="font-display text-title-lg md:text-headline-md text-on-surface bg-surface rounded-xl border border-surface-container-high p-md leading-relaxed">
                {presentationText}
              </p>

              <div className="rounded-xl bg-surface-warm border border-surface-container-high p-md flex flex-col gap-0.5">
                <span className="font-label text-label-sm text-coral-text">
                  Traducción al español
                </span>
                <p className="font-body text-body-md text-on-surface-muted leading-relaxed">
                  {presentationSpanish}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleCopyPresentation}
              className="self-start inline-flex items-center gap-sm px-md py-xs rounded-xl bg-coral text-white border border-coral-deep hover:bg-coral-deep transition-colors font-title text-title-md cursor-pointer"
            >
              <span className="material-symbols-rounded icon-filled text-title-lg" aria-hidden="true">
                {copied ? 'check' : 'content_copy'}
              </span>
              <span>{copied ? '¡Copiado!' : 'Copiar presentación'}</span>
            </button>
          </div>
        </section>
      )}
    </main>
  );
}
