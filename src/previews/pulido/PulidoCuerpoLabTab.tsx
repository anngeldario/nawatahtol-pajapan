import { useMemo, useState } from 'react';
import { PulidoAudioButton } from './PulidoAudioButton';

type CuerpoFamiliaSubTab = 'cuerpo' | 'familia';

interface RostroItem {
  atlasId: number;
  nahuat: string;
  fonetica: string;
  espanol: string;
  x: number;
  y: number;
}

const ROSTRO_ITEMS: RostroItem[] = [
  { atlasId: 11, nahuat: 'Totzontegon', fonetica: 'to-tson-TE-gon', espanol: 'Nuestra cabeza', x: 50, y: 11 },
  { atlasId: 14, nahuat: 'Toixtzon', fonetica: 'to-ISH-tson', espanol: 'Nuestra ceja', x: 40, y: 36 },
  { atlasId: 16, nahuat: 'Toixtololo', fonetica: 'to-ish-to-LO-lo', espanol: 'Nuestro ojo', x: 41, y: 45 },
  { atlasId: 18, nahuat: 'Tonagas', fonetica: 'to-NA-gas', espanol: 'Nuestra oreja', x: 29, y: 50 },
  { atlasId: 20, nahuat: 'Toyak', fonetica: 'TO-yak', espanol: 'Nuestra nariz', x: 50, y: 53 },
  { atlasId: 22, nahuat: 'Toten', fonetica: 'TO-ten', espanol: 'Nuestra boca', x: 41, y: 63 },
];

interface FamiliaItem {
  id: number;
  nahuat: string;
  fonetica: string;
  espanol: string;
}

const FAMILIA_OGIXTIMEH: FamiliaItem[] = [
  { id: 141, nahuat: 'Notah', fonetica: 'NO-taj', espanol: 'Mi papá' },
  { id: 144, nahuat: 'Notahwéh', fonetica: 'no-taj-WEJ', espanol: 'Mi abuelo' },
  { id: 146, nahuat: 'Nax', fonetica: 'nash', espanol: 'Mi tío' },
  { id: 148, nahuat: 'Noogixpiltzin', fonetica: 'no-o-guish-PIL-tsin', espanol: 'Mi hijo' },
];

const FAMILIA_SOATKEH: FamiliaItem[] = [
  { id: 142, nahuat: 'Noye', fonetica: 'NO-ye', espanol: 'Mi mamá' },
  { id: 145, nahuat: 'Noyeláh', fonetica: 'no-ye-LAJ', espanol: 'Mi abuela' },
  { id: 147, nahuat: 'Nopih', fonetica: 'NO-pij', espanol: 'Mi tía' },
  { id: 149, nahuat: 'Nosoapiltzin', fonetica: 'no-so-a-PIL-tsin', espanol: 'Mi hija' },
];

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

function toVigesimal(num: number): string {
  const n = Math.max(0, Math.min(400, Math.floor(num)));
  if (n === 0) return 'Nité / Nisé';
  if (n === 400) return 'Se sonteh';
  const twenties = Math.floor(n / 20);
  const remainder = n % 20;
  if (twenties === 0) {
    const unitWord = convertUnits(remainder);
    return unitWord.charAt(0).toUpperCase() + unitWord.slice(1);
  }
  const twentyWord = TWENTIES_PREFIX[twenties];
  if (remainder === 0) return twentyWord;
  return `${twentyWord} wan ${convertUnits(remainder)}`;
}

interface ConjWordOption {
  nahuat: string;
  tipo: 'estado' | 'oficio';
  sg: string;
  pl: string;
}

const CONJ_WORDS: ConjWordOption[] = [
  { nahuat: 'Paktok', tipo: 'estado', sg: 'feliz', pl: 'felices' },
  { nahuat: 'Yolmiktok', tipo: 'estado', sg: 'triste', pl: 'tristes' },
  { nahuat: 'Tamaxtiani', tipo: 'oficio', sg: 'profesor / maestro', pl: 'profesores / maestros' },
  { nahuat: 'Taxkaloani', tipo: 'oficio', sg: 'persona que hace tortillas', pl: 'personas que hacen tortillas' },
];

const PRONOUNS = [
  { pronoun: 'Neh', label: 'Yo', plural: false, index: 0 as const, estar: 'Yo estoy', ser: 'Yo soy' },
  { pronoun: 'Teh', label: 'Tú', plural: false, index: 1 as const, estar: 'Tú estás', ser: 'Tú eres' },
  { pronoun: 'Yeh', label: 'Él / Ella', plural: false, index: 2 as const, estar: 'Él / Ella está', ser: 'Él / Ella es' },
  { pronoun: 'Tehameh', label: 'Nosotros', plural: true, index: 3 as const, estar: 'Nosotros estamos', ser: 'Nosotros somos' },
  { pronoun: 'Amehameh', label: 'Ustedes', plural: true, index: 4 as const, estar: 'Ustedes están', ser: 'Ustedes son' },
  { pronoun: 'Yehameh', label: 'Ellos / Ellas', plural: true, index: 5 as const, estar: 'Ellos / Ellas están', ser: 'Ellos / Ellas son' },
];

function getPersonalPrefix(index: 0 | 1 | 2 | 3 | 4 | 5, stemLower: string): string {
  if (index === 0) return 'ni';
  if (index === 1 || index === 3) return 'ti';
  if (index === 4) return /^[pbm]/i.test(stemLower) ? 'am' : 'an';
  return '';
}

const ABACUS_PRESETS = [25, 40, 325, 400];

export function PulidoCuerpoLabTab() {
  const [subTab, setSubTab] = useState<CuerpoFamiliaSubTab>('cuerpo');
  const [selectedAtlasId, setSelectedAtlasId] = useState<number>(11);
  const [numberValue, setNumberValue] = useState<number>(25);
  const [selectedWordKey, setSelectedWordKey] = useState<string>('Paktok');

  const updateNumber = (next: number) => {
    setNumberValue(Math.max(0, Math.min(400, Math.floor(next))));
  };

  const abacusSonteh = numberValue === 400 ? 1 : 0;
  const abacusPoal = numberValue === 400 ? 0 : Math.floor(numberValue / 20);
  const abacusRemainder = numberValue === 400 ? 0 : numberValue % 20;
  const abacusMakpal = Math.floor(abacusRemainder / 5);
  const abacusUnidades = abacusRemainder % 5;

  const setAbacusParts = (sonteh: number, poal: number, makpal: number, unidades: number) => {
    if (sonteh >= 1) {
      updateNumber(400);
      return;
    }
    const p = Math.max(0, Math.min(19, poal));
    const m = Math.max(0, Math.min(3, makpal));
    const u = Math.max(0, Math.min(4, unidades));
    updateNumber(p * 20 + m * 5 + u);
  };

  const abacusFormula = useMemo(() => {
    if (numberValue === 0) return '0 = 0';
    const terms: string[] = [];
    if (abacusSonteh > 0) terms.push(`(${abacusSonteh} × 400)`);
    if (abacusPoal > 0) terms.push(`(${abacusPoal} × 20)`);
    if (abacusMakpal > 0) terms.push(String(abacusMakpal * 5));
    if (abacusUnidades > 0) terms.push(String(abacusUnidades));
    return `${numberValue} = ${terms.join(' + ')}`;
  }, [numberValue, abacusSonteh, abacusPoal, abacusMakpal, abacusUnidades]);

  const vigesimalText = useMemo(() => toVigesimal(numberValue), [numberValue]);

  const activeConjWord = CONJ_WORDS.find((w) => w.nahuat === selectedWordKey) ?? CONJ_WORDS[0];

  const conjugationRows = useMemo(() => {
    const baseLower = activeConjWord.nahuat.toLowerCase();
    return PRONOUNS.map((p) => {
      const prefix = getPersonalPrefix(p.index, baseLower);
      if (activeConjWord.tipo === 'oficio') {
        const hasNi = /ni$/i.test(baseLower);
        const stem = p.plural && hasNi ? baseLower.slice(0, -2) : baseLower;
        const suffix = p.plural && hasNi ? 'nimeh' : '';
        return {
          ...p,
          prefix,
          stem,
          suffix,
          translation: `${p.ser} ${p.plural ? activeConjWord.pl : activeConjWord.sg}`,
        };
      }
      const hasTok = /tok$/i.test(baseLower);
      const stem = p.plural && hasTok ? baseLower.slice(0, -3) : baseLower;
      const suffix = p.plural && hasTok ? 'togeh' : '';
      return {
        ...p,
        prefix,
        stem,
        suffix,
        translation: `${p.estar} ${p.plural ? activeConjWord.pl : activeConjWord.sg}`,
      };
    });
  }, [activeConjWord]);

  const activeRostro = ROSTRO_ITEMS.find((item) => item.atlasId === selectedAtlasId) ?? ROSTRO_ITEMS[0];

  return (
    <div className="space-y-2xl">
      {/* ENCABEZADO ABIERTO DIRECTO SOBRE CREMA #FAF7F2 */}
      <header className="space-y-xs">
        <p className="font-label text-label-md text-mar-text">
          Atlas ilustrado · Familia · Sistema vigesimal
        </p>
        <h1 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface">
          Cuerpo y Laboratorio
        </h1>
        <p className="font-body text-body-lg text-on-surface-muted max-w-2xl">
          Listas ligeras con divisores cálidos y herramientas lingüísticas en una sola superficie sin cajas anidadas.
        </p>
      </header>

      {/* BLOQUE 1: CUERPO Y FAMILIA */}
      <section className="space-y-lg">
        <div className="flex items-center gap-lg border-b border-outline-warm/60" role="tablist" aria-label="Cuerpo y Familia">
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'cuerpo'}
            onClick={() => setSubTab('cuerpo')}
            className={`pb-sm font-headline text-title-lg border-b-2 -mb-[1px] transition-colors ${
              subTab === 'cuerpo'
                ? 'border-mar text-mar-text'
                : 'border-transparent text-on-surface-muted hover:text-on-surface'
            }`}
          >
            Cuerpo · Rostro
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'familia'}
            onClick={() => setSubTab('familia')}
            className={`pb-sm font-headline text-title-lg border-b-2 -mb-[1px] transition-colors ${
              subTab === 'familia'
                ? 'border-bugambilia text-bugambilia-text'
                : 'border-transparent text-on-surface-muted hover:text-on-surface'
            }`}
          >
            Familia · Tokninwan
          </button>
        </div>

        {subTab === 'cuerpo' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-xl items-start">
            {/* Lámina interactiva sin cajas anidadas */}
            <div className="lg:col-span-5 rounded-2xl bg-[#FFFBF2] border border-surface-container-high p-md flex flex-col gap-md">
              <div className="relative w-full aspect-square max-w-[360px] mx-auto overflow-hidden rounded-xl bg-surface">
                <img
                  src="/illustrations/cuerpo-rostro.png"
                  alt="Ilustración del rostro humano con puntos anatómicos en náhuat de Pajapan"
                  className="w-full h-full object-contain"
                />
                {ROSTRO_ITEMS.map((pt) => {
                  const isActive = pt.atlasId === selectedAtlasId;
                  return (
                    <button
                      key={pt.atlasId}
                      type="button"
                      onClick={() => setSelectedAtlasId(pt.atlasId)}
                      style={{ left: `${pt.x}%`, top: `${pt.y}%` }}
                      aria-label={`Seleccionar ${pt.nahuat}: ${pt.espanol}`}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full font-label text-label-sm tabular-nums flex items-center justify-center transition-transform focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mar/40 ${
                        isActive
                          ? 'bg-coral text-white scale-110 ring-4 ring-coral/25 z-10'
                          : 'bg-mar-deep/90 text-white hover:scale-105'
                      }`}
                    >
                      {pt.atlasId}
                    </button>
                  );
                })}
              </div>

              <div className="border-t border-outline-warm/40 pt-sm flex items-center justify-between gap-sm">
                <div>
                  <p className="font-headline text-title-lg text-mar-text">
                    #{activeRostro.atlasId} · {activeRostro.nahuat}
                  </p>
                  <p className="font-body text-body-md text-on-surface-muted">
                    {activeRostro.espanol} · <span className="text-maiz-text">/{activeRostro.fonetica}/</span>
                  </p>
                </div>
                <PulidoAudioButton
                  phonetic={activeRostro.fonetica}
                  label={activeRostro.nahuat}
                  size="sm"
                />
              </div>
            </div>

            {/* Lista divide-y ligera (sin 3 pills por fila) */}
            <div className="lg:col-span-7 rounded-2xl bg-white border border-surface-container-high divide-y divide-outline-warm/30 overflow-hidden">
              {ROSTRO_ITEMS.map((item) => {
                const isActive = item.atlasId === selectedAtlasId;
                return (
                  <div
                    key={item.atlasId}
                    onClick={() => setSelectedAtlasId(item.atlasId)}
                    className={`flex items-center justify-between gap-md px-lg py-md cursor-pointer transition-colors ${
                      isActive ? 'bg-mar-tint/60' : 'hover:bg-surface-warm/50'
                    }`}
                  >
                    <div className="flex items-baseline gap-md min-w-0">
                      <span className={`font-label text-label-sm tabular-nums w-8 shrink-0 ${isActive ? 'text-coral' : 'text-on-surface-muted'}`}>
                        #{item.atlasId}
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-baseline gap-x-sm">
                          <span className="font-headline text-title-lg text-mar-text">
                            {item.nahuat}
                          </span>
                          <span className="font-body text-body-md text-maiz-text">
                            /{item.fonetica}/
                          </span>
                        </div>
                        <p className="font-body text-body-md text-on-surface">
                          {item.espanol}
                        </p>
                      </div>
                    </div>

                    <div onClick={(e) => e.stopPropagation()}>
                      <PulidoAudioButton
                        phonetic={item.fonetica}
                        label={item.nahuat}
                        size="sm"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          /* FAMILIA · TOKNINWAN en 2 columnas limpias con divisores suaves */
          <div className="grid grid-cols-1 md:grid-cols-2 gap-xl">
            <div className="space-y-sm">
              <div className="flex items-baseline justify-between border-b border-mar/25 pb-xs">
                <h2 className="font-headline text-headline-md text-mar-text">
                  Ogixtimeh
                </h2>
                <span className="font-label text-label-sm text-on-surface-muted">
                  Rama masculina
                </span>
              </div>
              <div className="rounded-2xl bg-white border border-surface-container-high divide-y divide-outline-warm/30 overflow-hidden">
                {FAMILIA_OGIXTIMEH.map((item) => (
                  <div key={item.id} className="flex items-center justify-between gap-md px-lg py-md hover:bg-surface-warm/40 transition-colors">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-baseline gap-x-sm">
                        <span className="font-headline text-title-lg text-mar-text">{item.nahuat}</span>
                        <span className="font-body text-body-md text-maiz-text">/{item.fonetica}/</span>
                      </div>
                      <p className="font-body text-body-md text-on-surface">{item.espanol}</p>
                    </div>
                    <PulidoAudioButton phonetic={item.fonetica} label={item.nahuat} size="sm" />
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-sm">
              <div className="flex items-baseline justify-between border-b border-bugambilia/25 pb-xs">
                <h2 className="font-headline text-headline-md text-bugambilia-text">
                  Soatkeh
                </h2>
                <span className="font-label text-label-sm text-on-surface-muted">
                  Rama femenina
                </span>
              </div>
              <div className="rounded-2xl bg-white border border-surface-container-high divide-y divide-outline-warm/30 overflow-hidden">
                {FAMILIA_SOATKEH.map((item) => (
                  <div key={item.id} className="flex items-center justify-between gap-md px-lg py-md hover:bg-surface-warm/40 transition-colors">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-baseline gap-x-sm">
                        <span className="font-headline text-title-lg text-bugambilia-text">{item.nahuat}</span>
                        <span className="font-body text-body-md text-maiz-text">/{item.fonetica}/</span>
                      </div>
                      <p className="font-body text-body-md text-on-surface">{item.espanol}</p>
                    </div>
                    <PulidoAudioButton phonetic={item.fonetica} label={item.nahuat} size="sm" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* BLOQUE 2: LABORATORIO (Ábaco unificado + Conjugador tabular) */}
      <section className="space-y-xl pt-md border-t border-outline-warm/50">
        <div className="space-y-xs">
          <p className="font-label text-label-md text-maiz-text">
            Laboratorio lingüístico · Tapoalmeh 0–400 y Morfología
          </p>
          <h2 className="font-display text-headline-lg-mobile md:text-headline-lg text-on-surface">
            Ábaco vigesimal y Conjugador
          </h2>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-xl items-start">
          {/* ÁBACO VIGESIMAL UNIFICADO EN UN SOLO BLOQUE */}
          <div className="xl:col-span-6 rounded-2xl bg-white border border-surface-container-high overflow-hidden">
            {/* Cabecera viva sin duplicación */}
            <div className="bg-[#FFFBF2] px-lg py-lg border-b border-outline-warm/40 space-y-md">
              <div className="flex flex-wrap items-baseline justify-between gap-md">
                <div>
                  <span className="font-label text-label-sm text-on-surface-muted block">
                    Lectura en náhuat de Pajapan
                  </span>
                  <p className="font-display text-headline-lg-mobile md:text-headline-lg text-selva-text">
                    {vigesimalText}
                  </p>
                  <p className="font-body text-body-md text-on-surface-muted tabular-nums">
                    {abacusFormula}
                  </p>
                </div>
                <span className="font-display text-display-lg text-maiz-deep tabular-nums">
                  {numberValue}
                </span>
              </div>

              {/* Presets limpios */}
              <div className="flex flex-wrap items-center gap-xs">
                <span className="font-label text-label-sm text-on-surface-muted mr-xs">
                  Ejemplos:
                </span>
                {ABACUS_PRESETS.map((preset) => {
                  const isActive = numberValue === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => updateNumber(preset)}
                      className={`px-sm py-xs rounded-lg font-label text-label-sm tabular-nums transition-colors ${
                        isActive
                          ? 'bg-maiz-deep text-white'
                          : 'bg-white text-on-surface border border-outline-warm/60 hover:bg-maiz-tint hover:text-maiz-text'
                      }`}
                    >
                      {preset}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => updateNumber(0)}
                  className="ml-auto font-label text-label-sm text-on-surface-muted hover:text-coral transition-colors"
                >
                  Reiniciar
                </button>
              </div>
            </div>

            {/* 4 varillas separadas por divide-y (sin border-l-4) */}
            <div className="divide-y divide-outline-warm/30">
              {[
                {
                  label: 'Sonteh',
                  multiplier: '×400',
                  value: abacusSonteh,
                  max: 1,
                  color: '#7C2238',
                  onMinus: () => setAbacusParts(0, abacusPoal, abacusMakpal, abacusUnidades),
                  onPlus: () => setAbacusParts(1, 0, 0, 0),
                },
                {
                  label: 'Poal (veintenas)',
                  multiplier: '×20',
                  value: abacusPoal,
                  max: 19,
                  color: '#165B4B',
                  onMinus: () => setAbacusParts(0, abacusPoal - 1, abacusMakpal, abacusUnidades),
                  onPlus: () => setAbacusParts(0, abacusPoal + 1, abacusMakpal, abacusUnidades),
                },
                {
                  label: 'Makpal (manos de 5)',
                  multiplier: '×5',
                  value: abacusMakpal,
                  max: 3,
                  color: '#C48B28',
                  onMinus: () => setAbacusParts(0, abacusPoal, abacusMakpal - 1, abacusUnidades),
                  onPlus: () => setAbacusParts(0, abacusPoal, abacusMakpal + 1, abacusUnidades),
                },
                {
                  label: 'Unidades',
                  multiplier: '×1',
                  value: abacusUnidades,
                  max: 4,
                  color: '#B84A32',
                  onMinus: () => setAbacusParts(0, abacusPoal, abacusMakpal, abacusUnidades - 1),
                  onPlus: () => setAbacusParts(0, abacusPoal, abacusMakpal, abacusUnidades + 1),
                },
              ].map((rod) => (
                <div key={rod.label} className="px-lg py-md flex items-center justify-between gap-md">
                  <div className="min-w-0 flex-1 space-y-xs">
                    <div className="flex items-baseline gap-sm">
                      <span className="font-headline text-label-lg text-on-surface">
                        {rod.label}
                      </span>
                      <span className="font-label text-label-sm tabular-nums" style={{ color: rod.color }}>
                        {rod.multiplier}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5" aria-hidden="true">
                      {Array.from({ length: Math.min(rod.max, 10) }).map((_, i) => {
                        const activeCount = rod.max > 10 ? Math.ceil((rod.value / rod.max) * 10) : rod.value;
                        const filled = i < activeCount;
                        return (
                          <span
                            key={i}
                            className="w-3.5 h-3.5 rounded-full transition-colors"
                            style={{
                              backgroundColor: filled ? rod.color : '#E5DED3',
                            }}
                          />
                        );
                      })}
                      {rod.max > 10 && (
                        <span className="font-label text-label-sm text-on-surface-muted tabular-nums ml-xs">
                          {rod.value}/{rod.max}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="inline-flex items-center gap-xs shrink-0">
                    <button
                      type="button"
                      onClick={rod.onMinus}
                      disabled={rod.value <= 0}
                      aria-label={`Restar en ${rod.label}`}
                      className="w-8 h-8 rounded-lg border border-outline-warm/70 text-on-surface font-label text-title-lg flex items-center justify-center hover:bg-surface-warm disabled:opacity-35"
                    >
                      −
                    </button>
                    <span className="w-8 text-center font-headline text-label-lg tabular-nums">
                      {rod.value}
                    </span>
                    <button
                      type="button"
                      onClick={rod.onPlus}
                      disabled={rod.value >= rod.max}
                      aria-label={`Sumar en ${rod.label}`}
                      className="w-8 h-8 rounded-lg border border-outline-warm/70 text-on-surface font-label text-title-lg flex items-center justify-center hover:bg-surface-warm disabled:opacity-35"
                    >
                      +
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* CONJUGADOR TABULAR DE 6 PERSONAS */}
          <div className="xl:col-span-6 rounded-2xl bg-white border border-surface-container-high overflow-hidden">
            <div className="bg-[#FFFBF2] px-lg py-md border-b border-outline-warm/40 space-y-sm">
              <div className="flex flex-wrap items-center justify-between gap-sm">
                <h3 className="font-headline text-title-lg text-selva-text">
                  Conjugador de 6 personas
                </h3>
                <div className="flex items-center gap-md font-label text-label-sm">
                  <span className="text-coral">■ Prefijo personal</span>
                  <span className="text-selva">■ Sufijo plural</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-xs" role="group" aria-label="Seleccionar palabra a conjugar">
                {CONJ_WORDS.map((word) => {
                  const isActive = word.nahuat === activeConjWord.nahuat;
                  return (
                    <button
                      key={word.nahuat}
                      type="button"
                      onClick={() => setSelectedWordKey(word.nahuat)}
                      className={`px-md py-xs rounded-xl font-label text-label-sm transition-colors ${
                        isActive
                          ? 'bg-selva text-white'
                          : 'bg-white text-on-surface border border-outline-warm/60 hover:bg-selva-tint hover:text-selva-text'
                      }`}
                    >
                      {word.nahuat}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-outline-warm/40 bg-surface/60">
                    <th className="py-sm px-lg font-label text-label-sm text-on-surface-muted">Persona</th>
                    <th className="py-sm px-md font-label text-label-sm text-on-surface-muted">Náhuat</th>
                    <th className="py-sm px-lg font-label text-label-sm text-on-surface-muted">Español</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-warm/25">
                  {conjugationRows.map((row) => (
                    <tr key={row.pronoun} className="hover:bg-surface-warm/40 transition-colors">
                      <td className="py-sm px-lg whitespace-nowrap">
                        <span className="font-headline text-label-lg text-on-surface">{row.pronoun}</span>
                        <span className="block font-label text-label-sm text-on-surface-muted">{row.label}</span>
                      </td>
                      <td className="py-sm px-md font-headline text-title-lg whitespace-nowrap">
                        <span className="text-on-surface-muted font-normal mr-1.5">{row.pronoun}</span>
                        {row.prefix && (
                          <span className="text-coral underline decoration-coral/40 underline-offset-4">
                            {row.prefix}
                          </span>
                        )}
                        <span className="text-on-surface">{row.stem}</span>
                        {row.suffix && (
                          <span className="text-selva underline decoration-selva/40 underline-offset-4">
                            {row.suffix}
                          </span>
                        )}
                      </td>
                      <td className="py-sm px-lg font-body text-body-md text-on-surface-muted">
                        {row.translation}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
