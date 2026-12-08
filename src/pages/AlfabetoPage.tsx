import { useEffect, useMemo, useState } from 'react';
import { AudioButton, isAudioAvailable } from '../components/AudioButton';
import { useProgress } from '../context/ProgressContext';
import { FALLBACK_VOCABULARIO, GRAFIAS_PAJAPAN } from '../data/fallbackData';
import { getVocabulario } from '../lib/supabase';
import type { VocabularioItem } from '../types/nahuat';

const GLOSARIO_CATEGORIAS = [
  'Todos',
  'alfabeto',
  'saludos',
  'aula',
  'lugares',
  'estados',
  'oficios',
  'familia',
  'cuerpo',
  'colores',
  'mercado',
] as const;

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function AlfabetoPage() {
  const { markWorldVisited } = useProgress();
  const [activeGrafia, setActiveGrafia] = useState('X');
  const [words, setWords] = useState<VocabularioItem[]>(FALLBACK_VOCABULARIO);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategoria, setActiveCategoria] = useState<string>('Todos');
  const [expandedWordId, setExpandedWordId] = useState<number | null>(null);

  useEffect(() => {
    markWorldVisited('alfabeto');
  }, [markWorldVisited]);

  useEffect(() => {
    let active = true;
    getVocabulario().then((items) => {
      if (active) setWords(items);
    });
    return () => {
      active = false;
    };
  }, []);

  const currentGrafiaInfo =
    GRAFIAS_PAJAPAN.find((g) => g.grafia === activeGrafia) ?? GRAFIAS_PAJAPAN[0];
  const currentWords = useMemo(
    () =>
      words.filter(
        (w) => w.categoria === 'alfabeto' && (w.grafia ?? '').toUpperCase() === activeGrafia,
      ),
    [words, activeGrafia],
  );

  const featuredWord = useMemo(
    () => currentWords.find((w) => isAudioAvailable(w.audio_path)) ?? currentWords[0],
    [currentWords],
  );

  const glossaryWords = useMemo(() => {
    const seen = new Set<string>();
    return words.filter((item) => {
      const key = `${item.categoria.toLowerCase()}::${normalizeText(item.nahuat.trim())}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [words]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { Todos: glossaryWords.length };
    for (const item of glossaryWords) {
      const cat = item.categoria.toLowerCase();
      counts[cat] = (counts[cat] ?? 0) + 1;
    }
    return counts;
  }, [glossaryWords]);

  const filteredGlossary = useMemo(() => {
    const normalizedQuery = normalizeText(searchQuery.trim());
    return glossaryWords.filter((item) => {
      if (activeCategoria !== 'Todos' && item.categoria.toLowerCase() !== activeCategoria) {
        return false;
      }
      if (!normalizedQuery) return true;
      return (
        normalizeText(item.nahuat).includes(normalizedQuery) ||
        normalizeText(item.espanol).includes(normalizedQuery) ||
        normalizeText(item.fonetica ?? '').includes(normalizedQuery)
      );
    });
  }, [glossaryWords, activeCategoria, searchQuery]);

  const clearFilters = () => {
    setSearchQuery('');
    setActiveCategoria('Todos');
  };

  return (
    <main className="max-w-7xl mx-auto px-md md:px-xl py-lg flex flex-col gap-xl">
      <section className="rounded-2xl bg-white border border-surface-container-high border-t-4 border-t-selva shadow-card p-md md:p-lg flex flex-col md:flex-row md:items-center justify-between gap-md">
        <div className="flex flex-col gap-xs">
          <div className="flex flex-wrap items-center gap-sm">
            <span className="px-md py-xs rounded-full bg-selva-tint text-selva-text border border-selva/30 font-label text-label-sm">
              Módulo 01 · Tlahtolli
            </span>
          </div>
          <h1 className="font-display text-display-lg-mobile md:text-display-lg text-selva-text">
            Alfabeto y Glosario
          </h1>
          <p className="font-body text-body-md text-on-surface-muted max-w-prose">
            Toca cualquiera de las 19 grafías oficiales de Pajapan para escuchar su sonido y descubrir cinco palabras de uso diario.
          </p>
        </div>

        <div className="flex items-center gap-md bg-surface rounded-xl px-md py-sm border border-surface-container-high shrink-0">
          <div className="flex flex-col items-center px-sm border-r border-surface-container-high">
            <span className="font-display text-headline-lg-mobile md:text-headline-lg text-selva-text tabular-nums">
              {GRAFIAS_PAJAPAN.length}
            </span>
            <span className="font-label text-label-sm text-on-surface-muted">Grafías</span>
          </div>
          <div className="flex flex-col items-center px-sm">
            <span className="font-display text-headline-lg-mobile md:text-headline-lg text-coral-text tabular-nums">
              {glossaryWords.length}
            </span>
            <span className="font-label text-label-sm text-on-surface-muted">Palabras</span>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-md items-stretch">
        <div className="lg:col-span-5 rounded-2xl bg-white border border-surface-container-high shadow-card p-md md:p-lg flex flex-col gap-sm">
          <div className="flex items-center justify-between gap-sm">
            <h2 className="font-headline text-headline-md text-on-surface">19 grafías oficiales</h2>
            <span className="px-sm py-xs rounded-full bg-maiz-tint text-maiz-text border border-maiz/35 font-label text-label-sm">
              Toca una letra
            </span>
          </div>

          <div className="grid grid-cols-4 sm:grid-cols-5 lg:grid-cols-4 gap-xs">
            {GRAFIAS_PAJAPAN.map((item) => {
              const isActive = item.grafia === activeGrafia;
              return (
                <button
                  key={item.grafia}
                  type="button"
                  onClick={() => setActiveGrafia(item.grafia)}
                  aria-pressed={isActive}
                  className={
                    isActive
                      ? 'py-2.5 px-xs rounded-xl bg-selva-deep text-white border border-selva-deep shadow-card scale-[1.04] font-display text-body-lg transition-all duration-200 active:scale-95 cursor-pointer'
                      : 'py-2.5 px-xs rounded-xl bg-surface text-on-surface border border-surface-container-high font-display text-body-lg hover:bg-selva-tint hover:border-selva/50 hover:text-selva-text transition-all duration-200 active:scale-95 cursor-pointer'
                  }
                >
                  {item.grafia}
                </button>
              );
            })}
          </div>

          <div className="mt-auto pt-sm border-t border-surface-container-high flex flex-col gap-xs">
            <div className="flex items-center gap-xs text-selva-text">
              <span className="material-symbols-rounded text-title-lg icon-filled" aria-hidden="true">
                record_voice_over
              </span>
              <span className="font-label text-label-sm">Claves fonéticas de Pajapan</span>
            </div>
            <p className="font-body text-label-md text-on-surface-muted leading-relaxed">
              <strong className="text-on-surface">G</strong> suena suave (gato);{' '}
              <strong className="text-on-surface">H</strong> se aspira como «j» ligera;{' '}
              <strong className="text-on-surface">X</strong> equivale a «sh»;{' '}
              <strong className="text-on-surface">TZ</strong> se pronuncia junto como «ts».
            </p>
          </div>
        </div>

        <article className="lg:col-span-7 rounded-2xl bg-white border border-surface-container-high border-t-4 border-t-selva shadow-card p-md md:p-lg flex flex-col justify-between gap-sm">
          <div key={activeGrafia} className="flex flex-col justify-between gap-sm flex-1 animate-fade-up">
            <div className="flex flex-col gap-sm">
              <div className="flex items-center justify-between gap-md">
                <div className="flex items-center gap-sm">
                  <div className="w-12 h-12 rounded-xl bg-selva-deep text-white border border-selva-deep flex items-center justify-center font-display text-headline-lg shadow-sm shrink-0">
                    {currentGrafiaInfo.grafia}
                  </div>
                  <div className="flex flex-col">
                    <span className="inline-flex self-start px-sm py-0.5 rounded-full bg-selva-tint text-selva-text border border-selva/30 font-label text-label-sm">
                      Grafía activa
                    </span>
                    <h3 className="font-display text-headline-md text-on-surface">
                      {currentGrafiaInfo.nombre}
                    </h3>
                  </div>
                </div>

                <AudioButton
                  audioPath={featuredWord?.audio_path}
                  phonetic={featuredWord?.fonetica ?? currentGrafiaInfo.nombre}
                  label={
                    featuredWord
                      ? `Escuchar ${featuredWord.nahuat} (${currentGrafiaInfo.nombre})`
                      : `Escuchar sonido de ${currentGrafiaInfo.nombre}`
                  }
                  size="md"
                  variant="maiz"
                />
              </div>

              <div className="rounded-xl bg-surface border border-surface-container-high text-on-surface px-md py-sm flex items-center gap-sm">
                <span className="material-symbols-rounded text-selva-text text-title-lg icon-filled shrink-0" aria-hidden="true">
                  record_voice_over
                </span>
                <p className="font-body text-body-md text-on-surface">{currentGrafiaInfo.regla}</p>
              </div>
            </div>

            <div className="flex flex-col gap-xs">
              <span className="px-sm py-0.5 self-start rounded-full bg-selva-tint text-selva-text border border-selva/30 font-label text-label-sm">
                {currentWords.length} palabras oficiales
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-xs">
                {currentWords.map((w) => (
                  <div
                    key={w.id}
                    className="rounded-xl bg-surface border border-surface-container-high hover:border-outline-warm transition-colors text-on-surface px-sm py-xs flex items-center justify-between gap-xs"
                  >
                    <div className="flex flex-col min-w-0">
                      <div className="flex flex-wrap items-center gap-xs">
                        <span className="font-headline text-body-lg text-selva-text truncate">{w.nahuat}</span>
                        {w.fonetica && (
                          <span className="px-xs py-0.5 rounded-full bg-maiz-tint text-maiz-text border border-maiz/35 font-label text-[11px] leading-tight">
                            {w.fonetica}
                          </span>
                        )}
                      </div>
                      <span className="font-body text-label-md text-on-surface-muted truncate">{w.espanol}</span>
                    </div>
                    <AudioButton
                      audioPath={w.audio_path}
                      phonetic={w.fonetica}
                      label={`Escuchar ${w.nahuat}`}
                      size="sm"
                      variant="maiz"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </article>
      </section>

      <section className="flex flex-col gap-md">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-sm">
          <div className="flex flex-col gap-xs">
            <h2 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface">
              Glosario interactivo
            </h2>
            <p className="font-body text-body-md text-on-surface-muted max-w-prose">
              Busca cualquier palabra en náhuat, español o fonética, o filtra por categoría temática.
            </p>
          </div>
          <span className="px-md py-xs self-start rounded-full bg-selva-tint text-selva-text border border-selva/30 font-label text-label-md tabular-nums">
            {filteredGlossary.length} resultados
          </span>
        </div>

        <div className="rounded-2xl bg-white border border-surface-container-high shadow-card p-md flex flex-col gap-sm">
          <div className="relative">
            <span
              className="material-symbols-rounded text-title-lg text-on-surface-muted absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            >
              search
            </span>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar en náhuat o español..."
              aria-label="Buscar en el glosario"
              className="w-full pl-12 pr-md py-sm rounded-xl bg-surface text-on-surface border border-outline-warm focus:border-selva focus:ring-2 focus:ring-selva/20 focus:outline-none font-body text-body-md transition-colors"
            />
          </div>

          <div className="flex flex-wrap items-center gap-xs" role="group" aria-label="Filtrar por categoría">
            {GLOSARIO_CATEGORIAS.map((cat) => {
              const isSelected = activeCategoria === cat;
              const count = categoryCounts[cat] ?? 0;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategoria(cat)}
                  className={`inline-flex items-center gap-xs px-sm py-xs rounded-full border font-label text-label-sm capitalize transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-selva-deep text-white border-selva-deep'
                      : 'bg-surface text-on-surface border-surface-container-high hover:border-selva/50 hover:bg-selva-tint/60'
                  }`}
                >
                  <span>{cat}</span>
                  <span
                    className={`px-xs rounded-full text-label-sm tabular-nums ${
                      isSelected ? 'bg-white/20 text-white' : 'bg-surface-container-high text-on-surface-muted'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {filteredGlossary.length === 0 ? (
          <div className="rounded-2xl bg-white border border-surface-container-high shadow-card p-xl flex flex-col items-center text-center gap-md">
            <span className="material-symbols-rounded text-display-lg text-on-surface-muted" aria-hidden="true">
              search_off
            </span>
            <div className="flex flex-col gap-xs">
              <h3 className="font-headline text-headline-md text-on-surface">No encontramos palabras</h3>
              <p className="font-body text-body-md text-on-surface-muted">
                Intenta con otra búsqueda o limpia los filtros para ver todo el glosario.
              </p>
            </div>
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-xs px-lg py-sm rounded-xl bg-coral text-white border border-coral-deep font-title text-label-lg transition-colors hover:bg-coral-deep cursor-pointer"
            >
              <span className="material-symbols-rounded text-title-lg" aria-hidden="true">
                filter_alt_off
              </span>
              <span>Limpiar filtros</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-sm">
            {filteredGlossary.map((item) => {
              const isExpanded = expandedWordId === item.id;
              return (
                <article
                  key={item.id}
                  className="rounded-2xl bg-white border border-surface-container-high shadow-card hover:shadow-card-hover hover:border-outline-warm transition-all p-md flex flex-col justify-between gap-sm"
                >
                  <div className="flex flex-col gap-xs">
                    <div className="flex items-start justify-between gap-xs">
                      <h3 className="font-headline text-title-lg text-selva-text leading-snug">{item.nahuat}</h3>
                      <AudioButton
                        audioPath={item.audio_path}
                        phonetic={item.fonetica}
                        label={`Escuchar ${item.nahuat}`}
                        size="sm"
                        variant="maiz"
                      />
                    </div>
                    {item.fonetica && (
                      <span className="inline-flex self-start px-xs py-0.5 rounded-full bg-maiz-tint text-maiz-text border border-maiz/35 font-label text-label-sm">
                        {item.fonetica}
                      </span>
                    )}
                    <p className="font-body text-body-md text-on-surface">{item.espanol}</p>
                  </div>

                  <div className="pt-xs border-t border-surface-container-high flex flex-col gap-xs">
                    <button
                      type="button"
                      onClick={() => setExpandedWordId((prev) => (prev === item.id ? null : item.id))}
                      aria-expanded={isExpanded}
                      className="inline-flex items-center justify-between w-full text-on-surface-muted hover:text-selva-text font-label text-label-sm transition-colors cursor-pointer"
                    >
                      <span>Detalle</span>
                      <span className="material-symbols-rounded text-title-lg leading-none" aria-hidden="true">
                        {isExpanded ? 'expand_less' : 'expand_more'}
                      </span>
                    </button>

                    {isExpanded && (
                      <div className="flex flex-col gap-xs pt-xs border-t border-surface-container-high/70">
                        <div className="flex flex-wrap items-center gap-xs">
                          <span className="px-xs py-0.5 rounded-full bg-selva-tint text-selva-text border border-selva/25 font-label text-label-sm capitalize">
                            {item.categoria}
                          </span>
                          {item.grafia && (
                            <span className="px-xs py-0.5 rounded-full bg-maiz-tint text-maiz-text border border-maiz/35 font-label text-label-sm">
                              Grafía {item.grafia}
                            </span>
                          )}
                        </div>
                        <span className="font-label text-label-sm text-on-surface-muted">
                          {item.clase_origen ?? 'Curso Nivel I · AVELI'}
                        </span>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
