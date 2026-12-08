import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { FALLBACK_VOCABULARIO } from '../../data/fallbackData';
import { getAudioUrl } from '../../lib/supabase';
import type { VocabularioItem } from '../../types/nahuat';
import './imprenta.css';

const IMPRENTA_FONTS_HREF =
  'https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:wght@400;700&family=Bricolage+Grotesque:wght@600;700;800&family=Space+Mono:wght@400;700&display=swap';

interface LoteriaCardEntry {
  item: VocabularioItem;
  deckNumber: string;
  imageUrl: string;
}

const LOTERIA_IDS: Array<{ id: number; deckNumber: string; imageUrl: string }> = [
  { id: 6, deckNumber: '06', imageUrl: '/illustrations/loteria/chahpolin.png' },
  { id: 23, deckNumber: '23', imageUrl: '/illustrations/loteria/topoh.png' },
];

const FICHERO_IDS = [87, 230, 165, 157] as const;

function SpeakerIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="square" strokeLinejoin="miter" aria-hidden="true">
      <path d="M11 5L6 9H2v6h4l5 4V5z" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7" />
      <path d="M18.5 5.5a9 9 0 0 1 0 13" />
    </svg>
  );
}

function DeckIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="square" strokeLinejoin="miter" aria-hidden="true">
      <rect x="4" y="3" width="13" height="17" />
      <path d="M9 20h11V6" />
    </svg>
  );
}

function ResetIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="square" strokeLinejoin="miter" aria-hidden="true">
      <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
      <path d="M3 3v5h5" />
    </svg>
  );
}

function CheckMarkIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="square" strokeLinejoin="miter" aria-hidden="true">
      <path d="M5 13l4 4L19 7" />
    </svg>
  );
}

function ArrowLeftIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="square" strokeLinejoin="miter" aria-hidden="true">
      <path d="M19 12H5" />
      <path d="M11 6l-6 6 6 6" />
    </svg>
  );
}

function ArrowRightIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="square" strokeLinejoin="miter" aria-hidden="true">
      <path d="M5 12h14" />
      <path d="M13 6l6 6-6 6" />
    </svg>
  );
}

export function ImprentaPreviewPage() {
  // Carga encapsulada de tipografías de imprenta con limpieza al desmontar
  useEffect(() => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = IMPRENTA_FONTS_HREF;
    link.dataset.previewScope = 'imprenta';
    document.head.appendChild(link);
    return () => {
      link.remove();
    };
  }, []);

  const vocabById = useMemo(() => {
    const map = new Map<number, VocabularioItem>();
    for (const item of FALLBACK_VOCABULARIO) {
      map.set(item.id, item);
    }
    return map;
  }, []);

  const loteriaCards = useMemo<LoteriaCardEntry[]>(() => {
    return LOTERIA_IDS.flatMap(({ id, deckNumber, imageUrl }) => {
      const item = vocabById.get(id);
      return item ? [{ item, deckNumber, imageUrl }] : [];
    });
  }, [vocabById]);

  const ficheroItems = useMemo<VocabularioItem[]>(() => {
    return FICHERO_IDS.flatMap((id) => {
      const item = vocabById.get(id);
      return item ? [item] : [];
    });
  }, [vocabById]);

  // Estado de la mini-mesa de Lotería
  const [deckOrder, setDeckOrder] = useState<number[]>([0, 1]);
  const [turnIndex, setTurnIndex] = useState<number>(0);
  const [calledIds, setCalledIds] = useState<number[]>(() =>
    loteriaCards[0] ? [loteriaCards[0].item.id] : [],
  );
  const [markedIds, setMarkedIds] = useState<number[]>([]);
  const [shakeCardId, setShakeCardId] = useState<number | null>(null);
  const [showSpanish, setShowSpanish] = useState<boolean>(true);
  const [hasWon, setHasWon] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<{
    text: string;
    tone: 'neutral' | 'ok' | 'warn';
  }>({
    text: 'Carta 1 cantada. Marca la carta correspondiente en tu cartón.',
    tone: 'neutral',
  });

  // Controlador de audio real vía getAudioUrl
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playingId, setPlayingId] = useState<number | null>(null);
  const [audioNotice, setAudioNotice] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  const playWordAudio = (item: VocabularioItem) => {
    setAudioNotice(null);

    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }

    if (playingId === item.id) {
      setPlayingId(null);
      return;
    }

    const url = getAudioUrl(item.audio_path);
    if (!url) {
      setPlayingId(null);
      setAudioNotice(
        `Audio no disponible en modo local para «${item.nahuat}» (${item.fonetica ?? 'sin fonética'}).`,
      );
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
      setAudioNotice(
        `No se pudo reproducir el archivo de audio para «${item.nahuat}». Usa la guía fonética: ${item.fonetica ?? ''}.`,
      );
    });

    audio.play().catch(() => {
      setPlayingId(null);
      setAudioNotice(
        `El navegador bloqueó o no encontró el audio de «${item.nahuat}». Guía fonética: ${item.fonetica ?? ''}.`,
      );
    });
  };

  const activeDeckCard = loteriaCards[deckOrder[turnIndex] ?? 0];
  const allCorrectlyMarked =
    loteriaCards.length > 0 &&
    loteriaCards.every(
      (entry) => calledIds.includes(entry.item.id) && markedIds.includes(entry.item.id),
    );

  const handleDrawNextCard = () => {
    if (loteriaCards.length === 0) return;
    const nextIndex = (turnIndex + 1) % deckOrder.length;
    const nextCard = loteriaCards[deckOrder[nextIndex]];
    if (!nextCard) return;

    setTurnIndex(nextIndex);
    setHasWon(false);
    setCalledIds((prev) => (prev.includes(nextCard.item.id) ? prev : [...prev, nextCard.item.id]));
    setStatusMessage({
      text: `Se cantó «${nextCard.item.nahuat}» (N.º ${nextCard.deckNumber}).`,
      tone: 'neutral',
    });
    playWordAudio(nextCard.item);
  };

  const handleResetHand = () => {
    const swapped = deckOrder[0] === 0 ? [1, 0] : [0, 1];
    const firstCard = loteriaCards[swapped[0]];
    setDeckOrder(swapped);
    setTurnIndex(0);
    setCalledIds(firstCard ? [firstCard.item.id] : []);
    setMarkedIds([]);
    setHasWon(false);
    setAudioNotice(null);
    setStatusMessage({
      text: firstCard
        ? `Nueva mano barajada. Primera carta: «${firstCard.item.nahuat}».`
        : 'Nueva mano lista.',
      tone: 'neutral',
    });
  };

  const handleToggleCard = (entry: LoteriaCardEntry) => {
    if (hasWon) return;

    const { id, nahuat } = entry.item;
    const isAlreadyMarked = markedIds.includes(id);

    if (isAlreadyMarked) {
      setMarkedIds((prev) => prev.filter((itemId) => itemId !== id));
      setStatusMessage({
        text: `Ficha retirada de «${nahuat}».`,
        tone: 'neutral',
      });
      return;
    }

    if (!calledIds.includes(id)) {
      setShakeCardId(id);
      window.setTimeout(() => {
        setShakeCardId((current) => (current === id ? null : current));
      }, 300);
      setStatusMessage({
        text: `«${nahuat}» aún no ha salido en el mazo. Canta la siguiente carta primero.`,
        tone: 'warn',
      });
      return;
    }

    const nextMarked = [...markedIds, id];
    setMarkedIds(nextMarked);

    if (nextMarked.length === loteriaCards.length) {
      setStatusMessage({
        text: 'Cartón completo. Presiona «¡Lotería!» para cerrar la mano.',
        tone: 'ok',
      });
    } else {
      setStatusMessage({
        text: `Ficha colocada en «${nahuat}». Canta la siguiente carta del mazo.`,
        tone: 'ok',
      });
    }
  };

  const handleClaimLoteria = () => {
    if (!allCorrectlyMarked) return;
    setHasWon(true);
    setStatusMessage({
      text: '¡Lotería verificada! Completaste las dos cartas reales del cartón.',
      tone: 'ok',
    });
  };

  return (
    <div className="preview-imprenta">
      {/* Barra superior de navegación */}
      <header className="imp-topbar">
        <div className="imp-topbar-inner">
          <div className="imp-brand-group">
            <Link to="/" className="imp-btn imp-btn-sm">
              <ArrowLeftIcon />
              <span>Volver al inicio</span>
            </Link>
            <span className="imp-edition-label">
              Náwatahtol Pajapan · Propuesta B — Imprenta
            </span>
          </div>

          <nav className="imp-nav-actions" aria-label="Comparar propuestas">
            <Link to="/preview-editorial" className="imp-btn imp-btn-sm imp-btn-primary">
              <span>Ver Propuesta A: Editorial</span>
              <ArrowRightIcon />
            </Link>
          </nav>
        </div>
      </header>

      <main className="imp-main">
        {/* Cabecera de taller / hoja de prueba */}
        <section className="imp-masthead" aria-labelledby="imprenta-titulo">
          <div>
            <p className="imp-kicker">Taller Gráfico · Juego de Mesa &amp; Fichero Léxico</p>
            <h1 id="imprenta-titulo" className="imp-title">
              Náwatahtol en tinta y cartón
            </h1>
            <p className="imp-subtitle">
              Mesa táctil de lotería impresa con piezas físicas y glosario tabular de alta claridad.
              Sin tarjetas SaaS, sin degradados ni gamificación artificial.
            </p>
          </div>
          <div className="imp-colophon" aria-hidden="true">
            <div>3 TINTAS · AA ≥ 4.5:1</div>
            <div>PAJAPAN, VERACRUZ</div>
          </div>
        </section>

        {/* ================================================================
            SECCIÓN 1 — MESA DE LOTERÍA IMPRESA
            ================================================================ */}
        <section aria-labelledby="sec-loteria-titulo">
          <div className="imp-section-head">
            <div className="imp-section-title-group">
              <span className="imp-section-num">01</span>
              <h2 id="sec-loteria-titulo" className="imp-section-title">
                Mesa de Lotería impresa
              </h2>
            </div>
            <p className="imp-section-note">
              2 cartas ilustradas reales · Mazo interactivo · Validación de turno
            </p>
          </div>

          <div className="imp-table-mat">
            <div className="imp-mat-toolbar">
              <div
                className="imp-status-strip"
                data-tone={statusMessage.tone}
                role="status"
                aria-live="polite"
              >
                <span className="imp-status-dot" aria-hidden="true" />
                <span>{statusMessage.text}</span>
              </div>

              <label className="imp-toggle-label">
                <input
                  type="checkbox"
                  checked={showSpanish}
                  onChange={(e) => setShowSpanish(e.target.checked)}
                />
                <span>Mostrar español en cartas</span>
              </label>
            </div>

            <div className="imp-game-grid">
              {/* Columna izquierda: El Cantador (mazo apilado) */}
              <div className="imp-caller-panel">
                <div className="imp-caller-meta">
                  <span>El Cantador</span>
                  <span>
                    Carta {turnIndex + 1} de {loteriaCards.length}
                  </span>
                </div>

                {activeDeckCard && (
                  <div className="imp-deck-stack">
                    <div className="imp-deck-layer-2" aria-hidden="true" />
                    <div className="imp-deck-layer-1" aria-hidden="true" />
                    <article
                      key={`${activeDeckCard.item.id}-${turnIndex}`}
                      className="imp-caller-card"
                      aria-label={`Carta cantada: ${activeDeckCard.item.nahuat}`}
                    >
                      <div className="imp-caller-card-inner">
                        <div className="imp-caller-top">
                          <span>N.º {activeDeckCard.deckNumber}</span>
                          <span>GRAFÍA {activeDeckCard.item.grafia ?? '—'}</span>
                        </div>
                        <p className="imp-caller-word">{activeDeckCard.item.nahuat}</p>
                        <p className="imp-caller-phonetic">
                          /{activeDeckCard.item.fonetica ?? ''}/
                        </p>
                        {showSpanish && (
                          <p className="imp-caller-spanish">{activeDeckCard.item.espanol}</p>
                        )}
                      </div>
                    </article>
                  </div>
                )}

                <div className="imp-caller-controls">
                  <button
                    type="button"
                    className="imp-btn imp-btn-primary"
                    onClick={handleDrawNextCard}
                  >
                    <DeckIcon />
                    <span>Cantar siguiente carta</span>
                  </button>

                  <div className="imp-caller-secondary-row">
                    <button
                      type="button"
                      className="imp-btn imp-btn-sm"
                      onClick={() => activeDeckCard && playWordAudio(activeDeckCard.item)}
                      aria-pressed={activeDeckCard ? playingId === activeDeckCard.item.id : false}
                    >
                      <SpeakerIcon />
                      <span>
                        {activeDeckCard && playingId === activeDeckCard.item.id
                          ? 'Reproduciendo…'
                          : 'Escuchar'}
                      </span>
                    </button>

                    <button
                      type="button"
                      className="imp-btn imp-btn-sm imp-btn-ghost"
                      onClick={handleResetHand}
                    >
                      <ResetIcon />
                      <span>Barajar</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Columna derecha: Cartón impreso con 2 cartas interactivas */}
              <div className="imp-board-frame">
                <div className="imp-board-header">
                  <h3 className="imp-board-title">Cartón de prueba · Lotería de Pajapan</h3>
                  <span className="imp-board-counter">
                    Fichas: {markedIds.length}/{loteriaCards.length}
                  </span>
                </div>

                <div className="imp-cards-row">
                  {loteriaCards.map((entry) => {
                    const isMarked = markedIds.includes(entry.item.id);
                    const isShaking = shakeCardId === entry.item.id;
                    return (
                      <button
                        key={entry.item.id}
                        type="button"
                        className="imp-loteria-card"
                        data-marked={isMarked}
                        data-shake={isShaking}
                        onClick={() => handleToggleCard(entry)}
                        aria-pressed={isMarked}
                        aria-label={`${entry.item.nahuat}, ${entry.item.espanol}. ${
                          isMarked ? 'Marcada con ficha' : 'Sin marcar'
                        }`}
                      >
                        <div className="imp-loteria-inner">
                          <div className="imp-loteria-head">
                            <span className="imp-loteria-num">N.º {entry.deckNumber}</span>
                            {entry.item.grafia && (
                              <span className="imp-loteria-grafia">{entry.item.grafia}</span>
                            )}
                          </div>

                          <div className="imp-loteria-art-wrap">
                            <img
                              src={entry.imageUrl}
                              alt={`Ilustración de ${entry.item.nahuat} (${entry.item.espanol})`}
                              className="imp-loteria-art"
                              loading="eager"
                            />
                          </div>

                          <div className="imp-loteria-footer">
                            <span className="imp-loteria-name">{entry.item.nahuat}</span>
                            {entry.item.fonetica && (
                              <span className="imp-loteria-phonetic">{entry.item.fonetica}</span>
                            )}
                            {showSpanish && (
                              <span className="imp-loteria-es">{entry.item.espanol}</span>
                            )}
                          </div>
                        </div>

                        {isMarked && (
                          <span className="imp-token" aria-hidden="true">
                            <CheckMarkIcon />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {hasWon ? (
                  <div className="imp-win-banner" role="alert">
                    <div>
                      <p className="imp-win-title">Mano completada · ¡Lotería!</p>
                      <p className="imp-win-sub">
                        Ambas cartas (Chahpolin y Topoh) fueron cantadas y verificadas en orden.
                      </p>
                    </div>
                    <button
                      type="button"
                      className="imp-btn imp-btn-green imp-btn-sm"
                      onClick={handleResetHand}
                    >
                      <ResetIcon />
                      <span>Jugar otra mano</span>
                    </button>
                  </div>
                ) : (
                  <div className="imp-board-actions">
                    <p className="imp-board-hint">
                      Toca una carta para colocar o retirar tu ficha en la esquina superior sin tapar
                      la ilustración.
                    </p>
                    <button
                      type="button"
                      className="imp-btn imp-btn-vermilion"
                      disabled={!allCorrectlyMarked}
                      onClick={handleClaimLoteria}
                    >
                      <span>¡Lotería!</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================
            SECCIÓN 2 — FICHERO DE CONSULTA RÁPIDA (GLOSARIO IMPRESO)
            ================================================================ */}
        <section aria-labelledby="sec-fichero-titulo">
          <div className="imp-section-head">
            <div className="imp-section-title-group">
              <span className="imp-section-num">02</span>
              <h2 id="sec-fichero-titulo" className="imp-section-title">
                Fichero de consulta rápida
              </h2>
            </div>
            <p className="imp-section-note">
              4 entradas reales · Índice tabular de alta densidad · Sin pills decorativos
            </p>
          </div>

          <div className="imp-ledger">
            <div className="imp-ledger-head" aria-hidden="true">
              <span>Lema en náhuat &amp; fonética</span>
              <span>Significado en español</span>
              <span>Registro</span>
              <span style={{ textAlign: 'right' }}>Audio</span>
            </div>

            <ul className="imp-ledger-list">
              {ficheroItems.map((item) => {
                const hasAudio = Boolean(item.audio_path);
                const isPlaying = playingId === item.id;

                return (
                  <li key={item.id} className="imp-ledger-row">
                    <div className="imp-ledger-word-col">
                      <span className="imp-ledger-nahuat">{item.nahuat}</span>
                      {item.fonetica && (
                        <span className="imp-ledger-phonetic">/{item.fonetica}/</span>
                      )}
                    </div>

                    <div>
                      <p className="imp-ledger-spanish">{item.espanol}</p>
                      {item.clase_origen && (
                        <p className="imp-ledger-origin">{item.clase_origen}</p>
                      )}
                    </div>

                    <div className="imp-ledger-tags">
                      <span className="imp-stamp">{item.categoria}</span>
                      {item.grafia && (
                        <span className="imp-stamp imp-stamp-grafia">
                          Grafía {item.grafia}
                        </span>
                      )}
                    </div>

                    <div className="imp-ledger-audio-col">
                      {hasAudio ? (
                        <button
                          type="button"
                          className={`imp-btn imp-btn-sm ${isPlaying ? 'imp-btn-green' : ''}`}
                          onClick={() => playWordAudio(item)}
                          aria-pressed={isPlaying}
                          aria-label={`Escuchar pronunciación de ${item.nahuat}`}
                        >
                          <SpeakerIcon />
                          <span>{isPlaying ? 'Sonando…' : 'Escuchar'}</span>
                        </button>
                      ) : (
                        <span className="imp-no-audio">Solo fonética</span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          {audioNotice && (
            <div className="imp-audio-notice" role="status" aria-live="polite">
              {audioNotice}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default ImprentaPreviewPage;
