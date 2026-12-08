import { useMemo, useState } from 'react';
import { FALLBACK_VOCABULARIO, GRAFIAS_PAJAPAN } from '../../data/fallbackData';
import type { VocabularioItem } from '../../types/nahuat';
import { PulidoAudioButton, hasVerifiedPulidoAudio } from './PulidoAudioButton';

const FEATURED_WORD_IDS = [87, 76, 34, 36, 6, 89, 77, 99];

export function PulidoAlfabetoTab() {
  const [selectedGrafia, setSelectedGrafia] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  const featuredWords = useMemo(() => {
    const byId = new Map<number, VocabularioItem>(
      FALLBACK_VOCABULARIO.map((item) => [item.id, item]),
    );
    return FEATURED_WORD_IDS
      .map((id) => byId.get(id))
      .filter((item): item is VocabularioItem => Boolean(item));
  }, []);

  const activeGrafiaInfo = useMemo(
    () => GRAFIAS_PAJAPAN.find((g) => g.grafia === selectedGrafia) ?? null,
    [selectedGrafia],
  );

  const visibleWords = useMemo(() => {
    const q = search.trim().toLowerCase();

    if (!selectedGrafia && !q) {
      return featuredWords;
    }

    return FALLBACK_VOCABULARIO.filter((item) => {
      if (selectedGrafia && (item.grafia ?? '').toUpperCase() !== selectedGrafia) {
        return false;
      }
      if (q) {
        const inNahuat = item.nahuat.toLowerCase().includes(q);
        const inEspanol = item.espanol.toLowerCase().includes(q);
        const inFonetica = (item.fonetica ?? '').toLowerCase().includes(q);
        return inNahuat || inEspanol || inFonetica;
      }
      return true;
    }).slice(0, 16);
  }, [featuredWords, search, selectedGrafia]);

  return (
    <div className="space-y-xl">
      {/* ENCABEZADO ABIERTO DIRECTO SOBRE CREMA #FAF7F2 */}
      <header className="space-y-xs">
        <p className="font-label text-label-md text-selva-text">
          19 grafías · 241 palabras
        </p>
        <h1 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface">
          Alfabeto y Glosario
        </h1>
        <p className="font-body text-body-lg text-on-surface-muted max-w-2xl">
          Explora las grafías del náhuat de Pajapan y escucha palabras reales en un cuaderno léxico ligero.
        </p>
      </header>

      {/* SELECTOR CÁLIDO DE GRAFÍAS + BUSCADOR LIGERO */}
      <section className="space-y-md">
        <div className="flex flex-wrap items-center gap-xs" role="group" aria-label="Filtrar por grafía">
          <button
            type="button"
            onClick={() => setSelectedGrafia(null)}
            className={`px-md py-xs rounded-xl font-label text-label-md transition-colors duration-tactile-press focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-selva/40 ${
              selectedGrafia === null
                ? 'bg-selva text-white'
                : 'bg-white text-on-surface-muted border border-surface-container-high hover:border-selva/40 hover:text-selva-text'
            }`}
          >
            Destacadas (8)
          </button>

          {GRAFIAS_PAJAPAN.map((g) => {
            const isActive = selectedGrafia === g.grafia;
            return (
              <button
                key={g.grafia}
                type="button"
                onClick={() => setSelectedGrafia(isActive ? null : g.grafia)}
                aria-pressed={isActive}
                className={`min-w-[42px] px-sm py-xs rounded-xl font-headline text-label-lg transition-colors duration-tactile-press focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-selva/40 ${
                  isActive
                    ? 'bg-selva-deep text-white'
                    : 'bg-white text-on-surface border border-surface-container-high hover:bg-selva-tint hover:text-selva-text hover:border-selva/35'
                }`}
              >
                {g.grafia}
              </button>
            );
          })}
        </div>

        {/* Regla fonética abierta cuando hay grafía activa (sin border-t-4 ni pill "Grafía activa") */}
        {activeGrafiaInfo && (
          <div className="flex items-center gap-md py-md px-lg rounded-2xl bg-selva-tint/70 border border-selva/20">
            <div className="w-12 h-12 rounded-xl bg-selva-deep text-white font-display text-headline-md flex items-center justify-center shrink-0">
              {activeGrafiaInfo.grafia}
            </div>
            <div className="min-w-0">
              <p className="font-headline text-title-lg text-selva-text">
                {activeGrafiaInfo.nombre}
              </p>
              <p className="font-body text-body-md text-on-surface-muted">
                {activeGrafiaInfo.regla}
              </p>
            </div>
          </div>
        )}

        {/* Buscador ligero sobre crema */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-md pt-xs">
          <div className="relative flex-1 max-w-md">
            <span
              className="material-symbols-rounded text-[20px] text-on-surface-muted absolute left-md top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            >
              search
            </span>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar en náhuat o español (ej. Xapon, casa, milpa)..."
              aria-label="Buscar palabra en el glosario"
              className="w-full pl-11 pr-md py-sm rounded-xl bg-white border border-outline-warm/70 font-body text-body-md text-on-surface placeholder:text-on-surface-muted/80 focus:outline-none focus:border-selva focus:ring-4 focus:ring-selva/15"
            />
          </div>

          <div className="flex items-center gap-md font-label text-label-sm text-on-surface-muted">
            <span className="inline-flex items-center gap-xs">
              <span className="w-2.5 h-2.5 rounded-full bg-maiz-deep" aria-hidden="true" />
              <span>Audio real</span>
            </span>
            <span className="inline-flex items-center gap-xs">
              <span className="w-2.5 h-2.5 rounded-full bg-maiz-tint border border-maiz/50" aria-hidden="true" />
              <span>Guía fonética</span>
            </span>
            <span className="tabular-nums text-on-surface">
              {visibleWords.length} {visibleWords.length === 1 ? 'palabra' : 'palabras'}
            </span>
          </div>
        </div>
      </section>

      {/* CUADERNO LÉXICO CÁLIDO DE 2 COLUMNAS CON DIVISORES SUAVES */}
      <section className="rounded-2xl bg-white border border-surface-container-high overflow-hidden">
        {visibleWords.length === 0 ? (
          <div className="p-xl text-center space-y-sm">
            <p className="font-headline text-title-lg text-on-surface">
              Sin coincidencias para esa búsqueda
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedGrafia(null);
                setSearch('');
              }}
              className="font-label text-label-md text-selva hover:underline"
            >
              Mostrar las 8 palabras destacadas
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 md:divide-x divide-outline-warm/30">
            {visibleWords.map((item) => {
              const hasAudio = hasVerifiedPulidoAudio(item.audio_path);
              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-md px-lg py-md border-b border-outline-warm/25 hover:bg-surface-warm/50 transition-colors"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-baseline gap-x-sm gap-y-0.5">
                      <span className="font-headline text-title-lg text-selva-text">
                        {item.nahuat}
                      </span>
                      {item.fonetica && (
                        <span className="font-body text-body-md text-maiz-text">
                          /{item.fonetica}/
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-sm text-body-md text-on-surface">
                      <span>{item.espanol}</span>
                      <span className="text-on-surface-muted/60" aria-hidden="true">·</span>
                      <span className="font-label text-label-sm text-on-surface-muted">
                        {item.grafia ? `${item.categoria} · ${item.grafia}` : item.categoria}
                        {!hasAudio ? ' · solo guía' : ''}
                      </span>
                    </div>
                  </div>

                  <PulidoAudioButton
                    audioPath={item.audio_path}
                    phonetic={item.fonetica}
                    label={item.nahuat}
                    size="sm"
                  />
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
