import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { FALLBACK_VOCABULARIO, GRAFIAS_PAJAPAN } from '../../data/fallbackData';
import { getAudioUrl } from '../../lib/supabase';
import type { VocabularioItem } from '../../types/nahuat';
import './editorial.css';

const GOOGLE_FONTS_HREF =
  'https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600&family=IBM+Plex+Mono:wght@400;500;600&family=Source+Sans+3:wght@400;500;600&display=swap';

const GLOSSARY_TARGET_IDS = [87, 230, 165, 157] as const;

interface LoteriaPlateConfig {
  id: number;
  ilustracion: string;
  mazo: string;
  tokenRotation: string;
}

const LOTERIA_PLATES_CONFIG: LoteriaPlateConfig[] = [
  {
    id: 6,
    ilustracion: '/illustrations/loteria/chahpolin.png',
    mazo: 'Fauna y naturaleza',
    tokenRotation: '-6deg',
  },
  {
    id: 23,
    ilustracion: '/illustrations/loteria/topoh.png',
    mazo: 'Laguna y mercado',
    tokenRotation: '5deg',
  },
];

const FIELD_NOTES: Record<number, string> = {
  87: 'Préstamo histórico integrado a la fonología del náhuat de Pajapan; ilustra la fricativa palatal «x» (/ʃ/).',
  230: 'Fórmula cortés de saludo matutino. La sílaba tónica recae en «YEK» y en «TSIN» dentro de la frase completa.',
  165: 'Sustantivo poseído en primera persona plural inclusiva («to-», nuestra). Forma de referencia anatómica.',
  157: 'Término aglutinante de parentesco («no-» mi + «wehka» lejano + «soa» femenino + «iknin» hermano/a).',
};

function findEntryById(id: number): VocabularioItem | undefined {
  return FALLBACK_VOCABULARIO.find((item) => item.id === id);
}

function formatCatalogNumber(id: number): string {
  return String(id).padStart(3, '0');
}

function renderPhoneticParts(fonetica: string | null) {
  if (!fonetica) return null;
  const tokens = fonetica.split(/([\s-]+)/);
  return (
    <>
      /
      {tokens.map((part, idx) => {
        const isStressed = /^[A-ZÁÉÍÓÚÑ]{2,}$/.test(part);
        if (isStressed) {
          return (
            <span key={idx} className="ed-phonetic-stress">
              {part}
            </span>
          );
        }
        return <span key={idx}>{part}</span>;
      })}
      /
    </>
  );
}

function IconArrowLeft() {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M10.5 3.5L6 8L10.5 12.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconArrowRight() {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M5.5 3.5L10 8L5.5 12.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconSpeaker() {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M2.5 6.2H5.2L8.7 3.3V12.7L5.2 9.8H2.5V6.2Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path
        d="M11 5.6C11.9 6.3 12.4 7.1 12.4 8C12.4 8.9 11.9 9.7 11 10.4"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

function IconChevron({ open }: { open: boolean }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      style={{
        transform: open ? 'rotate(180deg)' : 'rotate(0deg)',
        transition: 'transform 140ms ease',
      }}
    >
      <path
        d="M4 6L8 10L12 6"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ClaySeedToken({ rotation }: { rotation: string }) {
  return (
    <div
      className="ed-token"
      style={{ '--ed-token-rot': rotation } as CSSProperties}
      aria-hidden="true"
    >
      <svg viewBox="0 0 60 60" width="54" height="54" fill="none">
        {/* Disco de barro cocido con reborde artesanal */}
        <circle cx="30" cy="30" r="26" fill="#8F3424" stroke="#1C1915" strokeWidth="2" />
        <circle
          cx="30"
          cy="30"
          r="20.5"
          fill="none"
          stroke="#F6F1E7"
          strokeWidth="1.25"
          strokeDasharray="3 2.5"
        />
        {/* Motivo interior de grano / semilla */}
        <path
          d="M30 16C36.5 21 38.5 28.5 34.5 36.5C32.5 40.5 30 43.5 30 43.5C30 43.5 27.5 40.5 25.5 36.5C21.5 28.5 23.5 21 30 16Z"
          fill="#F6F1E7"
          stroke="#1C1915"
          strokeWidth="1.4"
        />
        <path d="M30 20V41" stroke="#8F3424" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    </div>
  );
}

export function EditorialPreviewPage() {
  const [expandedId, setExpandedId] = useState<number | null>(87);
  const [playingId, setPlayingId] = useState<number | null>(null);
  const [audioNotice, setAudioNotice] = useState<{ id: number; message: string } | null>(null);

  // Estado interactivo de la mesa de Lotería
  const [calledIndex, setCalledIndex] = useState<number>(0);
  const [markedIds, setMarkedIds] = useState<Record<number, boolean>>({});
  const [lastActionNote, setLastActionNote] = useState<string>(
    'Lámina inicial en voz: Chahpolin. Coloca la ficha tocando la lámina o su botón.',
  );

  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Carga encapsulada de tipografías editoriales con limpieza al desmontar
  useEffect(() => {
    const existing = document.querySelector<HTMLLinkElement>('link[data-editorial-fonts="true"]');
    if (existing) return;

    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = GOOGLE_FONTS_HREF;
    link.setAttribute('data-editorial-fonts', 'true');
    document.head.appendChild(link);

    return () => {
      link.remove();
    };
  }, []);

  // Limpieza del reproductor de audio al desmontar
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  const glossaryEntries = useMemo<VocabularioItem[]>(() => {
    return GLOSSARY_TARGET_IDS.map((id) => findEntryById(id)).filter(
      (item): item is VocabularioItem => Boolean(item),
    );
  }, []);

  const loteriaPlates = useMemo(() => {
    return LOTERIA_PLATES_CONFIG.map((cfg) => {
      const item = findEntryById(cfg.id);
      if (!item) return null;
      return { ...cfg, item };
    }).filter((entry): entry is LoteriaPlateConfig & { item: VocabularioItem } => Boolean(entry));
  }, []);

  const grafiaMap = useMemo(() => {
    const map = new Map<string, { nombre: string; regla: string }>();
    for (const g of GRAFIAS_PAJAPAN) {
      map.set(g.grafia.toUpperCase(), { nombre: g.nombre, regla: g.regla });
    }
    return map;
  }, []);

  const stopCurrentAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    setPlayingId(null);
  }, []);

  const handlePlayAudio = useCallback(
    (item: VocabularioItem) => {
      if (!item.audio_path) return;

      if (playingId === item.id) {
        stopCurrentAudio();
        return;
      }

      stopCurrentAudio();
      setAudioNotice(null);

      const url = getAudioUrl(item.audio_path);
      if (!url) {
        setAudioNotice({
          id: item.id,
          message: `Audio remoto no configurado en este entorno (${item.audio_path}). Sigue la guía /${item.fonetica ?? ''}/.`,
        });
        return;
      }

      const audio = new Audio(url);
      audioRef.current = audio;
      setPlayingId(item.id);

      audio.addEventListener('ended', () => {
        setPlayingId((current) => (current === item.id ? null : current));
      });

      audio.addEventListener('error', () => {
        setPlayingId((current) => (current === item.id ? null : current));
        setAudioNotice({
          id: item.id,
          message: `No se pudo reproducir ${item.audio_path}. Usa la guía fonética /${item.fonetica ?? ''}/.`,
        });
      });

      audio.play().catch(() => {
        setPlayingId((current) => (current === item.id ? null : current));
        setAudioNotice({
          id: item.id,
          message: `Reproducción bloqueada o sin conexión (${item.audio_path}).`,
        });
      });
    },
    [playingId, stopCurrentAudio],
  );

  const activeCalledPlate = loteriaPlates[calledIndex] ?? loteriaPlates[0];

  const handleCallNextPlate = () => {
    if (loteriaPlates.length === 0) return;
    const nextIdx = (calledIndex + 1) % loteriaPlates.length;
    setCalledIndex(nextIdx);
    const nextPlate = loteriaPlates[nextIdx];
    setLastActionNote(
      `Cantador: «${nextPlate.item.nahuat}» (${nextPlate.item.espanol}) · /${nextPlate.item.fonetica ?? ''}/`,
    );
    handlePlayAudio(nextPlate.item);
  };

  const handleToggleMark = (item: VocabularioItem) => {
    setMarkedIds((prev) => {
      const nextMarked = !prev[item.id];
      const updated = { ...prev, [item.id]: nextMarked };
      const count = Object.values(updated).filter(Boolean).length;
      if (nextMarked && count === loteriaPlates.length) {
        setLastActionNote('Ambas láminas asentadas con ficha de barro — ¡Lotería completa!');
      } else if (nextMarked) {
        setLastActionNote(`Ficha colocada sobre ${item.nahuat} (${item.espanol}).`);
      } else {
        setLastActionNote(`Ficha retirada de ${item.nahuat}.`);
      }
      return updated;
    });
  };

  const markedCount = loteriaPlates.filter((p) => markedIds[p.item.id]).length;
  const allMarked = loteriaPlates.length > 0 && markedCount === loteriaPlates.length;

  const handleClearTokens = () => {
    setMarkedIds({});
    setLastActionNote('Fichas retiradas de la mesa. Lista para volver a cantar.');
  };

  return (
    <div className="preview-editorial">
      {/* Barra superior mínima integrada a la estética editorial */}
      <nav className="ed-topbar" aria-label="Navegación de propuesta editorial">
        <div className="ed-topbar-inner">
          <Link to="/" className="ed-nav-link">
            <IconArrowLeft />
            <span>Volver al sitio</span>
          </Link>

          <span className="ed-colophon">Nawatahtol · Pajapan — Propuesta A</span>

          <Link to="/preview-imprenta" className="ed-nav-link ed-nav-link--secondary">
            <span>Ver Propuesta B · Imprenta</span>
            <IconArrowRight />
          </Link>
        </div>
      </nav>

      <main className="ed-container">
        {/* Portada compacta de cuaderno de campo */}
        <header className="ed-header">
          <p className="ed-kicker">Propuesta A · Editorial y guía de campo · Pajapan, Veracruz</p>
          <h1 className="ed-title">Cuaderno etnolingüístico y láminas de lotería</h1>
          <p className="ed-lead">
            Dos registros visuales en una sola publicación: consulta léxica abierta sobre papel con
            filetes finos, y mesa táctil diferenciada para cantar y asentar láminas ilustradas.
          </p>
        </header>

        {/* ================================================================
            SECCIÓN 1 — GLOSARIO DE CAMPO (4 entradas reales)
           ================================================================ */}
        <section className="ed-section" aria-labelledby="ed-sec-glosario">
          <div className="ed-section-head">
            <h2 id="ed-sec-glosario" className="ed-section-title">
              <span className="ed-section-num">I.</span>
              Glosario de campo
            </h2>
            <span className="ed-section-meta">
              {glossaryEntries.length} entradas reales · Índice léxico
            </span>
          </div>

          <div className="ed-glossary-legend" aria-hidden="true">
            <span>Cat. / Grafía</span>
            <span>Lema en náhuat y fonética</span>
            <span>Glosa en español</span>
            <span style={{ textAlign: 'right' }}>Audio y ficha</span>
          </div>

          <ol className="ed-glossary-list">
            {glossaryEntries.map((item) => {
              const isOpen = expandedId === item.id;
              const isPlaying = playingId === item.id;
              const hasAudio = Boolean(item.audio_path);
              const grafiaInfo = item.grafia
                ? grafiaMap.get(item.grafia.toUpperCase())
                : undefined;
              const noticeForRow = audioNotice?.id === item.id ? audioNotice.message : null;

              return (
                <li
                  key={item.id}
                  className={`ed-entry${isOpen ? ' ed-entry--open' : ''}`}
                >
                  <div className="ed-entry-row">
                    {/* Columna de catálogo y grafía */}
                    <div className="ed-entry-index">
                      <span className="ed-entry-id">N.º {formatCatalogNumber(item.id)}</span>
                      {item.grafia ? (
                        <span className="ed-entry-grafia" title={`Grafía ${item.grafia}`}>
                          Grafía {item.grafia}
                        </span>
                      ) : (
                        <span className="ed-entry-cat">{item.categoria}</span>
                      )}
                    </div>

                    {/* Columna de lema protagonista en serif + fonética en mono */}
                    <div className="ed-entry-lemma-col">
                      <h3 className="ed-lemma">{item.nahuat}</h3>
                      {item.fonetica && (
                        <p
                          className={`ed-phonetic${noticeForRow ? ' ed-phonetic--pulse' : ''}`}
                          aria-label={`Pronunciación: ${item.fonetica}`}
                        >
                          {renderPhoneticParts(item.fonetica)}
                        </p>
                      )}
                    </div>

                    {/* Columna de glosa en español */}
                    <div className="ed-entry-gloss-col">
                      <p className="ed-gloss">{item.espanol}</p>
                      {item.clase_origen && (
                        <p className="ed-origin">{item.clase_origen}</p>
                      )}
                    </div>

                    {/* Acciones sobrias */}
                    <div className="ed-entry-actions">
                      {hasAudio ? (
                        <button
                          type="button"
                          className={`ed-btn ed-btn--audio${isPlaying ? ' ed-btn--audio-active' : ''}`}
                          onClick={() => handlePlayAudio(item)}
                          aria-pressed={isPlaying}
                          aria-label={
                            isPlaying
                              ? `Detener audio de ${item.nahuat}`
                              : `Escuchar pronunciación de ${item.nahuat}`
                          }
                        >
                          {isPlaying ? (
                            <span className="ed-wave" aria-hidden="true">
                              <span />
                              <span />
                              <span />
                            </span>
                          ) : (
                            <IconSpeaker />
                          )}
                          <span>{isPlaying ? 'Sonando' : 'Escuchar'}</span>
                        </button>
                      ) : (
                        <span
                          className="ed-no-audio"
                          title="Esta entrada aún no cuenta con grabación de audio; consulta la guía fonética."
                        >
                          Solo fonética
                        </span>
                      )}

                      <button
                        type="button"
                        className="ed-btn ed-btn--subtle"
                        onClick={() => setExpandedId(isOpen ? null : item.id)}
                        aria-expanded={isOpen}
                        aria-controls={`ed-inspector-${item.id}`}
                      >
                        <span>{isOpen ? 'Cerrar' : 'Ficha'}</span>
                        <IconChevron open={isOpen} />
                      </button>
                    </div>
                  </div>

                  {/* Inspector editorial desplegable */}
                  {isOpen && (
                    <div id={`ed-inspector-${item.id}`} className="ed-inspector">
                      <div>
                        <p className="ed-inspector-label">Nota etnolingüística</p>
                        <p className="ed-inspector-text">
                          {FIELD_NOTES[item.id] ??
                            `Entrada registrada en el acervo de ${item.clase_origen ?? item.categoria}.`}
                        </p>
                      </div>

                      <div>
                        <p className="ed-inspector-label">
                          {grafiaInfo
                            ? `Regla de grafía «${item.grafia}»`
                            : 'Lectura de acentuación'}
                        </p>
                        <p className="ed-inspector-text">
                          {grafiaInfo
                            ? grafiaInfo.regla
                            : 'Las sílabas marcadas en tinta barro indican mayor intensidad al pronunciar en voz alta.'}
                        </p>
                      </div>

                      <div>
                        <p className="ed-inspector-label">Registro de archivo</p>
                        <p className="ed-inspector-text">
                          Categoría: <strong>{item.categoria}</strong>
                          <br />
                          Audio:{' '}
                          <span style={{ fontFamily: 'var(--ed-font-mono)', fontSize: '0.8rem' }}>
                            {item.audio_path ?? 'sin archivo de voz'}
                          </span>
                        </p>
                      </div>

                      {noticeForRow && <p className="ed-audio-feedback">{noticeForRow}</p>}
                    </div>
                  )}

                  {!isOpen && noticeForRow && (
                    <div className="ed-inspector" style={{ paddingTop: '0.55rem', paddingBottom: '0.55rem' }}>
                      <p className="ed-audio-feedback" style={{ borderTop: 'none', paddingTop: 0 }}>
                        {noticeForRow}
                      </p>
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        </section>

        {/* ================================================================
            SECCIÓN 2 — DOS CARTAS INTERACTIVAS DE LOTERÍA (Láminas de catálogo)
           ================================================================ */}
        <section className="ed-section" aria-labelledby="ed-sec-loteria">
          <div className="ed-section-head">
            <h2 id="ed-sec-loteria" className="ed-section-title">
              <span className="ed-section-num">II.</span>
              Láminas interactivas de lotería
            </h2>
            <span className="ed-section-meta">
              Mesa de juego · {markedCount} de {loteriaPlates.length} fichas asentadas
            </span>
          </div>

          <div className="ed-loteria-table">
            {/* Barra de cantador con jerarquía clara */}
            <div className="ed-loteria-bar">
              <div className="ed-caller-readout">
                <span className="ed-caller-eyebrow">Cantador en turno</span>
                {activeCalledPlate && (
                  <p className="ed-caller-phrase">
                    {activeCalledPlate.item.nahuat}
                    <span>/{activeCalledPlate.item.fonetica}/</span>
                  </p>
                )}
              </div>

              <div className="ed-loteria-controls">
                <button
                  type="button"
                  className="ed-btn ed-btn--primary"
                  onClick={handleCallNextPlate}
                >
                  Cantar siguiente lámina
                </button>

                {activeCalledPlate && (
                  <button
                    type="button"
                    className="ed-btn"
                    onClick={() => handlePlayAudio(activeCalledPlate.item)}
                  >
                    <IconSpeaker />
                    <span>
                      {playingId === activeCalledPlate.item.id ? 'Detener voz' : 'Escuchar cantador'}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  className="ed-btn"
                  onClick={handleClearTokens}
                  disabled={markedCount === 0}
                >
                  Limpiar fichas
                </button>
              </div>
            </div>

            {/* Dos láminas reales de catálogo */}
            <div className="ed-plates-grid">
              {loteriaPlates.map(({ item, ilustracion, mazo, tokenRotation }, idx) => {
                const isCalled = idx === calledIndex;
                const isMarked = Boolean(markedIds[item.id]);
                const isPlaying = playingId === item.id;
                const noticeForPlate = audioNotice?.id === item.id ? audioNotice.message : null;

                return (
                  <article
                    key={item.id}
                    className={`ed-plate${isMarked ? ' ed-plate--marked' : isCalled ? ' ed-plate--called' : ''}`}
                    aria-label={`Lámina ${item.nahuat}, ${item.espanol}`}
                  >
                    <div className="ed-plate-inner">
                      <div className="ed-plate-top">
                        <span className="ed-plate-num">
                          LÁM. {String(item.id).padStart(2, '0')} · {item.grafia}
                        </span>
                        {isMarked ? (
                          <span className="ed-plate-status ed-plate-status--marked">Marcada</span>
                        ) : isCalled ? (
                          <span className="ed-plate-status ed-plate-status--called">Cantada</span>
                        ) : (
                          <span className="ed-plate-status ed-plate-status--idle">{mazo}</span>
                        )}
                      </div>

                      {/* Escenario táctil de la ilustración */}
                      <button
                        type="button"
                        className="ed-plate-stage"
                        onClick={() => handleToggleMark(item)}
                        aria-pressed={isMarked}
                        aria-label={
                          isMarked
                            ? `Retirar ficha de ${item.nahuat}`
                            : `Colocar ficha de barro sobre ${item.nahuat}`
                        }
                      >
                        <img
                          src={ilustracion}
                          alt={`Ilustración de ${item.nahuat} (${item.espanol})`}
                          className="ed-plate-img"
                          loading="eager"
                        />
                        {isMarked && <ClaySeedToken rotation={tokenRotation} />}
                      </button>

                      {/* Pie tipográfico de la lámina */}
                      <div className="ed-plate-caption">
                        <h3 className="ed-plate-nahuat">{item.nahuat}</h3>
                        {item.fonetica && (
                          <p className="ed-plate-phonetic">{renderPhoneticParts(item.fonetica)}</p>
                        )}
                        <p className="ed-plate-espanol">{item.espanol}</p>
                      </div>

                      {/* Acciones de lámina: ficha + audio independiente */}
                      <div className="ed-plate-footer">
                        <button
                          type="button"
                          className={`ed-btn${isMarked ? '' : ' ed-btn--primary'}`}
                          onClick={() => handleToggleMark(item)}
                          aria-pressed={isMarked}
                        >
                          {isMarked ? 'Retirar ficha' : 'Colocar ficha'}
                        </button>

                        <button
                          type="button"
                          className={`ed-btn ed-btn--audio${isPlaying ? ' ed-btn--audio-active' : ''}`}
                          onClick={() => handlePlayAudio(item)}
                          aria-pressed={isPlaying}
                          aria-label={`Escuchar ${item.nahuat}`}
                        >
                          {isPlaying ? (
                            <span className="ed-wave" aria-hidden="true">
                              <span />
                              <span />
                              <span />
                            </span>
                          ) : (
                            <IconSpeaker />
                          )}
                          <span>{isPlaying ? 'Sonando' : 'Escuchar'}</span>
                        </button>
                      </div>

                      {noticeForPlate && (
                        <p
                          className="ed-audio-feedback"
                          style={{ marginTop: '0.65rem', fontSize: '0.73rem' }}
                        >
                          {noticeForPlate}
                        </p>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Nota de estado de la mesa */}
            <div
              className={`ed-table-note${allMarked ? ' ed-table-note--complete' : ''}`}
              role="status"
              aria-live="polite"
            >
              <span>
                <strong>Estado de mesa:</strong> {lastActionNote}
              </span>
              <span style={{ fontFamily: 'var(--ed-font-mono)', fontSize: '0.74rem' }}>
                {markedCount}/{loteriaPlates.length} fichas
              </span>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

export default EditorialPreviewPage;
