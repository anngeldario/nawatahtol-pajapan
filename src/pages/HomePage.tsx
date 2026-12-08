import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AudioButton } from '../components/AudioButton';
import { useProgress } from '../context/ProgressContext';
import { MUNDOS_CONFIG } from '../data/fallbackData';
import { getVocabulario } from '../lib/supabase';
import type { MundoId, MundoTheme } from '../types/nahuat';

const CARD_THEME: Record<
  MundoTheme,
  {
    accentBar: string;
    badge: string;
    tag: string;
    title: string;
    ring: string;
  }
> = {
  selva: {
    accentBar: 'bg-selva',
    badge: 'bg-selva-tint text-selva-text border border-selva/25',
    tag: 'bg-selva-tint text-selva-text border border-selva/20',
    title: 'text-selva-text',
    ring: 'focus-visible:ring-selva/40',
  },
  mar: {
    accentBar: 'bg-mar',
    badge: 'bg-mar-tint text-mar-text border border-mar/25',
    tag: 'bg-mar-tint text-mar-text border border-mar/20',
    title: 'text-mar-text',
    ring: 'focus-visible:ring-mar/40',
  },
  bugambilia: {
    accentBar: 'bg-bugambilia',
    badge: 'bg-bugambilia-tint text-bugambilia-text border border-bugambilia/25',
    tag: 'bg-bugambilia-tint text-bugambilia-text border border-bugambilia/20',
    title: 'text-bugambilia-text',
    ring: 'focus-visible:ring-bugambilia/40',
  },
  maiz: {
    accentBar: 'bg-maiz',
    badge: 'bg-maiz-tint text-maiz-text border border-maiz/35',
    tag: 'bg-maiz-tint text-maiz-text border border-maiz/35',
    title: 'text-maiz-text',
    ring: 'focus-visible:ring-maiz/40',
  },
  coral: {
    accentBar: 'bg-coral',
    badge: 'bg-coral-tint text-coral-text border border-coral/25',
    tag: 'bg-coral-tint text-coral-text border border-coral/20',
    title: 'text-coral-text',
    ring: 'focus-visible:ring-coral/40',
  },
  laguna: {
    accentBar: 'bg-laguna',
    badge: 'bg-laguna-tint text-laguna-text border border-laguna/25',
    tag: 'bg-laguna-tint text-laguna-text border border-laguna/20',
    title: 'text-laguna-text',
    ring: 'focus-visible:ring-laguna/40',
  },
};

const MUNDO_ILLUSTRATIONS: Record<MundoId, { src: string; alt: string }> = {
  alfabeto: {
    src: '/illustrations/mundo-alfabeto.png',
    alt: 'Libro ilustrado abierto con hojas tropicales de Veracruz y un pajarito',
  },
  cuerpo: {
    src: '/illustrations/mundo-cuerpo.png',
    alt: 'Paleta de madera con pigmentos vibrantes, pincel y olas estilizadas del Golfo',
  },
  familia: {
    src: '/illustrations/mundo-familia.png',
    alt: 'Árbol frondoso con flores bugambilia protegiendo una casita veracruzana',
  },
  laboratorio: {
    src: '/illustrations/mundo-numeros.png',
    alt: 'Ábaco artesanal de madera con cuentas de colores junto a mazorcas de maíz',
  },
  juegos: {
    src: '/illustrations/mundo-juegos.png',
    alt: 'Tres cartas festivas de lotería en abanico con sol, pez y venado junto a fichas de colores',
  },
  simulador: {
    src: '/illustrations/mundo-simulador.png',
    alt: 'Puesto soleado de mercado tradicional veracruzano con frutas, barro, palmeras y laguna',
  },
};

interface SaludoHeroItem {
  numero: string;
  nahuat: string;
  fonetica: string;
  espanol: string;
  audio_path: string;
}

const SALUDOS_HERO_DEFAULT: SaludoHeroItem[] = [
  {
    numero: '01',
    nahuat: 'Pia tax',
    fonetica: 'PI-a tash',
    espanol: 'Hola tío',
    audio_path: 'saludos/pia_tax.mp3',
  },
  {
    numero: '02',
    nahuat: 'Ma yekti moyoatzingo',
    fonetica: 'ma YEK-ti mo-yo-a-TSIN-go',
    espanol: 'Que sea buena tu mañana',
    audio_path: 'saludos/ma_yekti.mp3',
  },
  {
    numero: '03',
    nahuat: 'Nígahsan nonok. Xigalagi, ximotali',
    fonetica: 'NI-gaj-san NO-nok · shi-ga-LA-gui, shi-mo-TA-li',
    espanol: 'Aquí nomás estoy. Pásale, siéntate',
    audio_path: 'saludos/xigalagi_ximotali.mp3',
  },
];

export function HomePage() {
  const { isWorldCompleted, markWorldVisited } = useProgress();
  const [saludosHero, setSaludosHero] = useState<SaludoHeroItem[]>(SALUDOS_HERO_DEFAULT);
  const [activeSaludoIdx, setActiveSaludoIdx] = useState(0);

  useEffect(() => {
    let active = true;
    getVocabulario({ categoria: 'saludos' }).then((items) => {
      if (!active || items.length === 0) return;
      setSaludosHero((prev) =>
        prev.map((def) => {
          if (def.numero === '03') return def;
          const match = items.find((item) => item.audio_path === def.audio_path);
          if (!match) return def;
          return {
            ...def,
            nahuat: match.nahuat,
            fonetica: match.fonetica ?? def.fonetica,
            espanol: match.espanol,
            audio_path: match.audio_path ?? def.audio_path,
          };
        }),
      );
    });
    return () => {
      active = false;
    };
  }, []);

  const currentSaludo = saludosHero[activeSaludoIdx] ?? SALUDOS_HERO_DEFAULT[0];

  return (
    <main className="relative overflow-hidden">
      {/* HERO EDITORIAL DE DOS COLUMNAS */}
      <section className="relative max-w-7xl mx-auto px-md md:px-xl pt-lg pb-xl">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-md items-center">
          {/* Columna izquierda */}
          <div className="lg:col-span-7 flex flex-col items-start gap-md">
            <span className="inline-flex items-center gap-xs px-md py-xs rounded-full bg-bugambilia-tint text-bugambilia-text border border-bugambilia/25 font-label text-label-md">
              <span className="material-symbols-rounded text-title-lg icon-filled" aria-hidden="true">
                local_florist
              </span>
              <span>Náhuat de Pajapan · Para todas las edades</span>
            </span>

            <h1 className="font-display text-display-lg-mobile md:text-[42px] md:leading-[48px] text-on-surface text-balance">
              Aprende, juega y habla el náhuat de Pajapan
            </h1>

            <p className="font-body text-body-lg text-on-surface-muted max-w-prose text-pretty">
              Un taller ilustrado para descubrir letras, sonidos, números y conversaciones cotidianas del sur de Veracruz, pensado para niñas, niños, jóvenes y adultos.
            </p>

            {/* Acciones principales */}
            <div className="flex flex-wrap items-center gap-sm pt-xs">
              <a
                href="#mundos"
                className="inline-flex items-center justify-center gap-sm px-lg py-sm rounded-xl bg-coral text-white border border-coral-deep shadow-card hover:bg-coral-deep hover:shadow-card-hover font-title text-label-lg transition-all duration-tactile-press focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-coral/35"
              >
                <span className="material-symbols-rounded icon-filled" aria-hidden="true">
                  explore
                </span>
                <span>Empezar a explorar</span>
              </a>

              <Link
                to="/juegos"
                className="inline-flex items-center justify-center gap-sm px-lg py-sm rounded-xl bg-maiz-deep text-white border border-maiz-deep shadow-card hover:bg-maiz-text hover:shadow-card-hover font-title text-label-lg transition-all duration-tactile-press focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-maiz/40"
              >
                <span className="material-symbols-rounded icon-filled" aria-hidden="true">
                  style
                </span>
                <span>Jugar Lotería</span>
              </Link>
            </div>
          </div>

          {/* Columna derecha: Tarjeta interactiva "¡Pia! Saluda en Pajapan" */}
          <div className="lg:col-span-5">
            <article className="rounded-2xl bg-white text-on-surface border border-surface-container-high shadow-card overflow-hidden flex flex-col">
              <div className="h-1 w-full bg-selva" aria-hidden="true" />

              <div className="p-md flex flex-col gap-sm">
                <div className="flex flex-wrap items-center justify-between gap-sm">
                  <span className="inline-flex items-center gap-xs px-sm py-xs rounded-full bg-selva-tint text-selva-text border border-selva/20 font-label text-label-sm">
                    <span className="material-symbols-rounded text-label-lg icon-filled" aria-hidden="true">
                      waving_hand
                    </span>
                    <span>¡Pia! Saluda en Pajapan</span>
                  </span>
                  <div className="flex items-center gap-xs" role="tablist" aria-label="Saludos en náhuat de Pajapan">
                    {saludosHero.map((saludo, idx) => {
                      const isSelected = idx === activeSaludoIdx;
                      return (
                        <button
                          key={saludo.numero}
                          type="button"
                          role="tab"
                          aria-selected={isSelected}
                          onClick={() => setActiveSaludoIdx(idx)}
                          className={`px-sm py-xs rounded-full font-label text-label-sm tabular-nums border transition-colors duration-tactile-press cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-selva/30 ${
                            isSelected
                              ? 'bg-selva-deep text-white border-selva-deep'
                              : 'bg-surface-warm text-on-surface-muted border-surface-container-high hover:border-outline-warm hover:text-on-surface'
                          }`}
                        >
                          {saludo.numero}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="h-32 sm:h-36 overflow-hidden rounded-xl bg-[#FFFBF2] border border-surface-container-high/80">
                  <img
                    src="/illustrations/hero-saludo.png"
                    alt="Bienvenida tradicional en un hogar de Pajapan, Veracruz"
                    className="w-full h-full object-cover"
                  />
                </div>

                {/* Saludo, guía fonética, traducción y audio con transición suave */}
                <div key={currentSaludo.numero} className="flex flex-col gap-sm animate-fade-up">
                  <div className="flex flex-col items-start gap-xs">
                    <h2 className="font-display text-headline-md text-on-surface leading-tight">
                      {currentSaludo.nahuat}
                    </h2>
                    <span className="inline-flex items-center px-sm py-0.5 rounded-full bg-maiz-tint text-maiz-text border border-maiz/35 font-label text-label-sm">
                      {currentSaludo.fonetica}
                    </span>
                  </div>

                  {/* Traducción y botón circular de audio con ondas visuales */}
                  <div className="rounded-xl bg-surface-warm/70 border border-surface-container-high p-sm flex items-center justify-between gap-sm">
                    <div className="flex flex-col min-w-0">
                      <span className="font-label text-label-sm text-on-surface-muted">Significado</span>
                      <p className="font-headline text-body-lg text-selva-text">{currentSaludo.espanol}</p>
                    </div>

                    <AudioButton
                      audioPath={currentSaludo.audio_path}
                      phonetic={currentSaludo.fonetica}
                      label={`Reproducir audio de ${currentSaludo.nahuat}`}
                      size="md"
                      variant="maiz"
                      showWaves
                    />
                  </div>
                </div>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* SECCIÓN "ELIGE TU AVENTURA" — 6 MÓDULOS */}
      <section id="mundos" className="max-w-7xl mx-auto px-md md:px-xl py-lg">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-sm mb-lg">
          <div className="flex flex-col gap-xs">
            <h2 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface">
              Elige tu aventura
            </h2>
            <p className="font-body text-body-md text-on-surface-muted max-w-prose">
              Seis mundos interactivos para aprender paso a paso, jugar en grupo y practicar conversaciones reales.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-md items-stretch">
          {MUNDOS_CONFIG.map((mundo, idx) => {
            const theme = CARD_THEME[mundo.theme];
            const visited = isWorldCompleted(mundo.id);
            const illustration = MUNDO_ILLUSTRATIONS[mundo.id];

            return (
              <Link
                key={mundo.id}
                to={mundo.ruta}
                onClick={() => markWorldVisited(mundo.id)}
                style={{ animationDelay: `${idx * 60}ms` }}
                className={`group animate-fade-up h-full rounded-2xl bg-white text-on-surface border border-surface-container-high shadow-card overflow-hidden flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 hover:shadow-card-hover hover:border-outline-warm focus-visible:outline-none focus-visible:ring-4 ${theme.ring}`}
              >
                <div className="flex flex-col flex-1">
                  <div className={`h-1 w-full ${theme.accentBar}`} aria-hidden="true" />

                  <div className="p-md flex flex-col gap-sm flex-1">
                    <div className="flex items-center justify-between gap-sm">
                      <span className={`px-sm py-0.5 rounded-full ${theme.badge} font-label text-label-sm tabular-nums`}>
                        {mundo.numero}
                      </span>
                      <div className="flex items-center gap-xs">
                        {visited && (
                          <span className="inline-flex items-center gap-xs px-sm py-0.5 rounded-full bg-selva-tint text-selva-text border border-selva/25 font-label text-label-sm">
                            <span className="material-symbols-rounded text-label-md icon-filled" aria-hidden="true">
                              check_circle
                            </span>
                            <span>Explorado</span>
                          </span>
                        )}
                        <span className={`px-sm py-0.5 rounded-full font-label text-label-sm ${theme.tag}`}>
                          {mundo.etiqueta}
                        </span>
                      </div>
                    </div>

                    <div className="h-32 sm:h-36 overflow-hidden rounded-xl bg-[#FFFBF2] border border-surface-container-high/80">
                      <img
                        src={illustration.src}
                        alt={illustration.alt}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>

                    <div className="flex flex-col gap-xs">
                      <h3 className={`font-headline text-headline-md ${theme.title}`}>{mundo.titulo}</h3>
                      <p className="font-body text-body-md text-on-surface-muted">{mundo.descripcion}</p>
                    </div>
                  </div>
                </div>

                <div className="px-md pb-md pt-xs flex items-center justify-end">
                  <span
                    className={`inline-flex items-center justify-center w-9 h-9 rounded-full ${theme.badge}`}
                    aria-hidden="true"
                  >
                    <span className="material-symbols-rounded text-title-lg group-hover:translate-x-1 transition-transform duration-200">
                      arrow_forward
                    </span>
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* FRANJA FINAL INSTITUCIONAL ("Nuestra lengua está viva") */}
      <section className="max-w-7xl mx-auto px-md md:px-xl pb-2xl">
        <div className="rounded-2xl bg-bugambilia-deep text-white border border-bugambilia-text/40 shadow-card p-lg md:p-xl">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-md mb-lg">
            <div className="flex flex-col gap-sm max-w-2xl">
              <span className="inline-flex self-start items-center gap-xs px-md py-xs rounded-full bg-maiz-tint text-maiz-text border border-maiz/35 font-label text-label-sm">
                <span className="material-symbols-rounded text-label-lg text-maiz-deep icon-filled" aria-hidden="true">
                  campaign
                </span>
                <span>Patrimonio vivo de México</span>
              </span>
              <h2 className="font-display text-display-lg-mobile md:text-display-lg text-white">
                Nuestra lengua está viva
              </h2>
              <p className="font-body text-body-md text-bugambilia-tint text-pretty">
                En Veracruz y en todo el país, hablar y enseñar náhuat fortalece la identidad de nuestras familias y comunidades.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-md items-stretch">
            <div className="rounded-xl bg-white text-on-surface border border-surface-container-high overflow-hidden flex flex-col">
              <div className="h-1 w-full bg-maiz" aria-hidden="true" />
              <div className="p-md flex flex-col gap-xs">
                <span className="inline-flex self-start items-center justify-center w-10 h-10 rounded-xl bg-maiz-tint text-maiz-text border border-maiz/30">
                  <span className="material-symbols-rounded text-headline-md icon-filled" aria-hidden="true">
                    balance
                  </span>
                </span>
                <h3 className="font-headline text-title-lg text-bugambilia-text">Art. 2° Constitucional y Art. 4° LGDLPI</h3>
                <p className="font-body text-body-md text-on-surface-muted">
                  Reconocen a todas las lenguas indígenas como lenguas nacionales con el mismo valor y validez que el español.
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-white text-on-surface border border-surface-container-high overflow-hidden flex flex-col">
              <div className="h-1 w-full bg-selva" aria-hidden="true" />
              <div className="p-md flex flex-col gap-xs">
                <span className="inline-flex self-start items-center justify-center w-10 h-10 rounded-xl bg-selva-tint text-selva-text border border-selva/25">
                  <span className="material-symbols-rounded text-headline-md icon-filled" aria-hidden="true">
                    forest
                  </span>
                </span>
                <h3 className="font-headline text-title-lg text-selva-text">69 lenguas en México · 17 en Veracruz</h3>
                <p className="font-body text-body-md text-on-surface-muted">
                  México resguarda 69 lenguas nacionales y Veracruz es hogar de 17 lenguas indígenas vivas en sus regiones.
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-white text-on-surface border border-surface-container-high overflow-hidden flex flex-col">
              <div className="h-1 w-full bg-coral" aria-hidden="true" />
              <div className="p-md flex flex-col gap-xs">
                <span className="inline-flex self-start items-center justify-center w-10 h-10 rounded-xl bg-coral-tint text-coral-text border border-coral/25">
                  <span className="material-symbols-rounded text-headline-md icon-filled" aria-hidden="true">
                    diversity_3
                  </span>
                </span>
                <h3 className="font-headline text-title-lg text-coral-text">3 variantes del sur veracruzano</h3>
                <p className="font-body text-body-md text-on-surface-muted">
                  En el sur de Veracruz conviven el Melaktahtol, el Nawatahtol de Pajapan y el Nawatahtuh como herencia viva.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
