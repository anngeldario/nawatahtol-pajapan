import { useEffect, useState } from 'react';
import { PulidoAudioButton } from './PulidoAudioButton';

type JuegoSimSubTab = 'loteria' | 'simulador';

interface LoteriaCard {
  id: number;
  numero: string;
  nahuat: string;
  espanol: string;
  fonetica: string;
  audio_path: string;
  ilustracion: string;
}

const LOTERIA_CARDS: LoteriaCard[] = [
  {
    id: 1,
    numero: '01',
    nahuat: 'Awagat',
    espanol: 'Aguacate',
    fonetica: 'a-WA-gat',
    audio_path: 'alfabeto/awagat.mp3',
    ilustracion: '/illustrations/loteria/awagat.png',
  },
  {
    id: 6,
    numero: '06',
    nahuat: 'Chahpolin',
    espanol: 'Chapulín',
    fonetica: 'chaj-PO-lin',
    audio_path: 'alfabeto/chahpolin.mp3',
    ilustracion: '/illustrations/loteria/chahpolin.png',
  },
  {
    id: 14,
    numero: '14',
    nahuat: 'Elot',
    espanol: 'Elote',
    fonetica: 'E-lot',
    audio_path: 'alfabeto/elot.mp3',
    ilustracion: '/illustrations/loteria/elot.png',
  },
  {
    id: 34,
    numero: '34',
    nahuat: 'Gahli',
    espanol: 'Casa',
    fonetica: 'GAJ-li',
    audio_path: 'alfabeto/gahli.mp3',
    ilustracion: '/illustrations/loteria/gahli.png',
  },
];

interface SimOption {
  letter: 'A' | 'B' | 'C';
  nahuat: string;
  espanol: string;
  correct: boolean;
  pista: string;
}

const SIMULADOR_OPTIONS: SimOption[] = [
  {
    letter: 'A',
    nahuat: 'Ehe, topih. Némiya nia.',
    espanol: 'Sí, tía. Ya me estoy yendo.',
    correct: true,
    pista: '¡Muy bien! Así respondemos con respeto en el camino.',
  },
  {
    letter: 'B',
    nahuat: 'Ayéh, neh niyolmiktok.',
    espanol: 'No es, yo estoy triste.',
    correct: false,
    pista: 'Ella te pregunta si ya te vas (¿Némiya tia?).',
  },
  {
    letter: 'C',
    nahuat: 'Niknegi se kiloh topoh.',
    espanol: 'Quiero un kilo de pescado.',
    correct: false,
    pista: 'Esa frase se usa para comprar en el mercado, no para responder en el camino.',
  },
];

export function PulidoJuegosSimTab() {
  const [subTab, setSubTab] = useState<JuegoSimSubTab>('loteria');

  // Estado Lotería
  const [cantadorIdx, setCantadorIdx] = useState(0);
  const [autoPlay, setAutoPlay] = useState(false);
  const [markedIds, setMarkedIds] = useState<number[]>([1]);
  const [loteriaStatus, setLoteriaStatus] = useState<'idle' | 'win' | 'incomplete'>('idle');

  // Estado Simulador
  const [showTranslation, setShowTranslation] = useState(false);
  const [selectedOption, setSelectedOption] = useState<SimOption | null>(null);

  useEffect(() => {
    if (!autoPlay) return;
    const id = window.setInterval(() => {
      setCantadorIdx((prev) => (prev + 1) % LOTERIA_CARDS.length);
    }, 5000);
    return () => window.clearInterval(id);
  }, [autoPlay]);

  const currentCard = LOTERIA_CARDS[cantadorIdx];

  const toggleMark = (id: number) => {
    setLoteriaStatus('idle');
    setMarkedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleResetLoteria = () => {
    setAutoPlay(false);
    setCantadorIdx(0);
    setMarkedIds([]);
    setLoteriaStatus('idle');
  };

  const handleGritarLoteria = () => {
    if (markedIds.length === LOTERIA_CARDS.length) {
      setLoteriaStatus('win');
      setAutoPlay(false);
    } else {
      setLoteriaStatus('incomplete');
    }
  };

  return (
    <div className="space-y-xl">
      {/* ENCABEZADO ABIERTO SOBRE CREMA #FAF7F2 */}
      <header className="space-y-xs">
        <p className="font-label text-label-md text-coral-text">
          Práctica lúdica y conversación real
        </p>
        <h1 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface">
          Juegos y Simulador
        </h1>
        <p className="font-body text-body-lg text-on-surface-muted max-w-2xl">
          Cartas artesanales con aire para la ilustración y diálogos cotidianos donde escuchar va primero.
        </p>
      </header>

      {/* SELECTOR LIMPIO DE SUBRAYADO ENTRE LOTERÍA Y SIMULADOR */}
      <div className="flex items-center gap-lg border-b border-outline-warm/60" role="tablist" aria-label="Elegir actividad">
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'loteria'}
          onClick={() => setSubTab('loteria')}
          className={`pb-sm font-headline text-title-lg border-b-2 -mb-[1px] transition-colors ${
            subTab === 'loteria'
              ? 'border-coral text-coral-text'
              : 'border-transparent text-on-surface-muted hover:text-on-surface'
          }`}
        >
          Lotería en Náhuat
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'simulador'}
          onClick={() => setSubTab('simulador')}
          className={`pb-sm font-headline text-title-lg border-b-2 -mb-[1px] transition-colors ${
            subTab === 'simulador'
              ? 'border-laguna text-laguna-text'
              : 'border-transparent text-on-surface-muted hover:text-on-surface'
          }`}
        >
          Simulador · En el camino
        </button>
      </div>

      {subTab === 'loteria' ? (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-xl items-start">
          {/* CANTADOR CON UN SOLO MARCO ARTESANAL CÁLIDO */}
          <div className="lg:col-span-5 space-y-md">
            <div className="rounded-2xl bg-[#FFFBF2] border border-coral/35 shadow-card p-lg flex flex-col items-center text-center gap-md relative">
              <span className="self-start font-label text-label-sm text-coral-text tabular-nums">
                #{currentCard.numero}
              </span>

              <img
                src={currentCard.ilustracion}
                alt={`Ilustración de lotería: ${currentCard.nahuat} (${currentCard.espanol})`}
                className="w-44 h-44 sm:w-48 sm:h-48 object-contain"
              />

              <div className="space-y-xs">
                <h2 className="font-display text-headline-lg text-on-surface">
                  {currentCard.nahuat}
                </h2>
                <p className="font-body text-body-md text-maiz-text">
                  /{currentCard.fonetica}/
                </p>
                <p className="font-body text-body-lg text-on-surface-muted">
                  {currentCard.espanol}
                </p>
              </div>

              <PulidoAudioButton
                audioPath={currentCard.audio_path}
                phonetic={currentCard.fonetica}
                label={currentCard.nahuat}
                size="md"
                buttonText="Escuchar carta"
              />
            </div>

            {/* Jerarquía clara de controles: Siguiente > Auto > Nueva */}
            <div className="flex flex-wrap items-center gap-sm">
              <button
                type="button"
                onClick={() => setCantadorIdx((prev) => (prev + 1) % LOTERIA_CARDS.length)}
                className="flex-1 min-w-[130px] px-lg py-sm rounded-xl bg-coral text-white font-label text-label-lg hover:bg-coral-deep transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-coral/35"
              >
                Siguiente →
              </button>

              <button
                type="button"
                onClick={() => setAutoPlay((prev) => !prev)}
                className={`px-md py-sm rounded-xl font-label text-label-md border transition-colors ${
                  autoPlay
                    ? 'bg-maiz-deep text-white border-maiz-deep'
                    : 'bg-selva-tint text-selva-text border-selva/35 hover:bg-selva/15'
                }`}
              >
                {autoPlay ? 'Pausar auto' : 'Auto (5s)'}
              </button>

              <button
                type="button"
                onClick={handleResetLoteria}
                className="px-sm py-sm rounded-xl font-label text-label-md text-on-surface-muted hover:text-on-surface hover:bg-surface-warm transition-colors"
              >
                Nueva
              </button>
            </div>
          </div>

          {/* MINI-TABLERO INTERACTIVO 2×2 */}
          <div className="lg:col-span-7 space-y-md">
            <div className="flex flex-wrap items-baseline justify-between gap-sm">
              <div>
                <h3 className="font-headline text-title-lg text-on-surface">
                  Tu tabla de lotería
                </h3>
                <p className="font-body text-body-md text-on-surface-muted">
                  Toca cada carta para colocar tu ficha ({markedIds.length} de {LOTERIA_CARDS.length} marcadas).
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMarkedIds([]);
                  setLoteriaStatus('idle');
                }}
                className="font-label text-label-sm text-on-surface-muted hover:text-coral transition-colors"
              >
                Limpiar fichas
              </button>
            </div>

            <div className="grid grid-cols-2 gap-md">
              {LOTERIA_CARDS.map((card) => {
                const isMarked = markedIds.includes(card.id);
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => toggleMark(card.id)}
                    aria-pressed={isMarked}
                    className={`relative rounded-2xl bg-[#FFFBF2] border p-md flex flex-col items-center text-center gap-sm transition-all duration-card-lift focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-coral/35 ${
                      isMarked
                        ? 'border-coral shadow-card'
                        : 'border-outline-warm/70 hover:border-coral/50 hover:shadow-card'
                    }`}
                  >
                    <span className="self-start font-label text-label-sm text-on-surface-muted tabular-nums">
                      #{card.numero}
                    </span>

                    <img
                      src={card.ilustracion}
                      alt={card.nahuat}
                      className="w-24 h-24 sm:w-28 sm:h-28 object-contain"
                    />

                    <div>
                      <p className="font-headline text-title-lg text-on-surface">
                        {card.nahuat}
                      </p>
                      <p className="font-body text-body-md text-on-surface-muted">
                        {card.espanol}
                      </p>
                    </div>

                    {/* Ficha artesanal terracota */}
                    {isMarked && (
                      <span
                        aria-hidden="true"
                        className="absolute top-md right-md w-9 h-9 rounded-full bg-coral text-white border-2 border-[#FFFBF2] shadow-card flex items-center justify-center"
                      >
                        <span className="material-symbols-rounded text-[20px]">check</span>
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* CTA único sólido del tablero */}
            <div className="flex flex-wrap items-center justify-between gap-md pt-xs">
              <button
                type="button"
                onClick={handleGritarLoteria}
                className="px-xl py-sm rounded-xl bg-maiz-deep text-white font-label text-label-lg hover:bg-maiz-text transition-colors shadow-card focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-maiz/40"
              >
                ¡Gritar Lotería!
              </button>

              {loteriaStatus === 'win' && (
                <p role="status" className="font-headline text-label-lg text-selva-text">
                  ¡Kuali! Completaste las 4 cartas del tablero.
                </p>
              )}
              {loteriaStatus === 'incomplete' && (
                <p role="status" className="font-body text-body-md text-coral-text">
                  Te faltan {LOTERIA_CARDS.length - markedIds.length} cartas por marcar antes de cantar Lotería.
                </p>
              )}
            </div>
          </div>
        </section>
      ) : (
        /* SIMULADOR ("En el camino") */
        <section className="space-y-lg max-w-4xl">
          {/* Cabecera unificada de escena */}
          <div className="rounded-2xl bg-white border border-surface-container-high overflow-hidden flex flex-col md:flex-row">
            <div className="md:w-64 h-44 md:h-auto shrink-0 bg-surface-warm overflow-hidden">
              <img
                src="/illustrations/escena-camino.png"
                alt="Vereda soleada en Pajapan donde dos vecinas se saludan por la mañana"
                className="w-full h-full object-cover"
              />
            </div>

            <div className="p-lg flex-1 flex flex-col justify-between gap-md">
              <div className="space-y-xs">
                <div className="flex items-center justify-between gap-sm">
                  <span className="font-label text-label-sm text-laguna-text">
                    Escena 01 · En el camino
                  </span>
                  <span className="font-label text-label-sm text-on-surface-muted tabular-nums">
                    Turno 1 de 4
                  </span>
                </div>
                <p className="font-body text-body-md text-on-surface-muted">
                  En Pajapan, saludar con respeto al cruzarse en la vereda fortalece el lazo comunitario desde el amanecer.
                </p>
              </div>

              <div className="w-full h-1.5 rounded-full bg-surface-container overflow-hidden" aria-hidden="true">
                <div className="w-1/4 h-full rounded-full bg-laguna" />
              </div>
            </div>
          </div>

          {/* Bloque de diálogo: Escuchar protagonista, Ver traducción discreto */}
          <div className="rounded-2xl bg-laguna-deep text-white p-lg md:p-xl space-y-md">
            <div className="flex flex-wrap items-center justify-between gap-md">
              <span className="font-label text-label-md text-laguna-tint">
                Vecina
              </span>
              <div className="flex items-center gap-sm">
                <PulidoAudioButton
                  audioPath="simulador/camino_1.mp3"
                  phonetic="PI-a TA-go. NE-mi-ya TI-a?"
                  label="Pia tago. ¿Némiya tia?"
                  size="md"
                  buttonText="Escuchar"
                />
                <button
                  type="button"
                  onClick={() => setShowTranslation((prev) => !prev)}
                  className="px-md py-sm rounded-xl bg-white/10 border border-white/25 text-white/90 font-label text-label-sm hover:bg-white/20 transition-colors"
                >
                  {showTranslation ? 'Ocultar traducción' : 'Ver traducción'}
                </button>
              </div>
            </div>

            <div className="space-y-xs">
              <p className="font-display text-headline-lg-mobile md:text-headline-lg text-white">
                «Pia tago. ¿Némiya tia?»
              </p>
              <p className="font-body text-body-md text-white/80">
                [PI-a TA-go. NE-mi-ya TI-a?]
              </p>
            </div>

            {showTranslation && (
              <p className="border-t border-white/15 pt-sm font-body text-body-md text-laguna-tint">
                «Hola muchacha. ¿Ya te estás yendo?»
              </p>
            )}
          </div>

          {/* 3 opciones reales interactivas */}
          <div className="space-y-sm">
            <p className="font-label text-label-md text-on-surface-muted">
              ¿Cómo respondes?
            </p>
            <div className="space-y-sm">
              {SIMULADOR_OPTIONS.map((opt) => {
                const isSelected = selectedOption?.letter === opt.letter;
                const stateStyle = isSelected
                  ? opt.correct
                    ? 'border-selva bg-selva-tint/70'
                    : 'border-coral bg-coral-tint/70'
                  : 'border-outline-warm/70 bg-[#FFFBF2] hover:border-laguna/55 hover:bg-white';

                return (
                  <button
                    key={opt.letter}
                    type="button"
                    onClick={() => setSelectedOption(opt)}
                    className={`w-full text-left rounded-2xl border px-lg py-md flex items-start gap-md transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-laguna/30 ${stateStyle}`}
                  >
                    <span className="w-7 h-7 rounded-lg bg-surface-warm text-on-surface font-label text-label-sm flex items-center justify-center shrink-0 mt-0.5">
                      {opt.letter}
                    </span>
                    <div className="min-w-0 space-y-0.5">
                      <p className="font-headline text-title-lg text-on-surface">
                        {opt.nahuat}
                      </p>
                      <p className="font-body text-body-md text-on-surface-muted">
                        {opt.espanol}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {selectedOption && (
              <div
                role="status"
                className={`rounded-2xl px-lg py-md border ${
                  selectedOption.correct
                    ? 'bg-selva-tint border-selva/30 text-selva-text'
                    : 'bg-coral-tint border-coral/30 text-coral-text'
                }`}
              >
                <p className="font-body text-body-md font-semibold">
                  {selectedOption.pista}
                </p>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
