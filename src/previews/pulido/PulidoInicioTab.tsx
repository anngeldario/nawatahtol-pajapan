import { useState } from 'react';
import { PulidoAudioButton } from './PulidoAudioButton';

export type PulidoTabId = 'inicio' | 'alfabeto' | 'cuerpo-lab' | 'juegos-sim';

interface SaludoHeroItem {
  numero: string;
  nahuat: string;
  fonetica: string;
  espanol: string;
  audio_path: string;
}

const SALUDOS_HERO: SaludoHeroItem[] = [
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

interface ModuloDestacado {
  id: string;
  numero: string;
  titulo: string;
  descripcion: string;
  imagen: string;
  alt: string;
  targetTab: PulidoTabId;
  titleColor: string;
  ctaColor: string;
  hoverBorder: string;
}

const MODULOS_DESTACADOS: ModuloDestacado[] = [
  {
    id: 'alfabeto',
    numero: '01',
    titulo: 'Alfabeto y Glosario',
    descripcion: '19 letras y 95 palabras con sonido.',
    imagen: '/illustrations/mundo-alfabeto.png',
    alt: 'Ilustración de letras cálidas y naturaleza de Pajapan',
    targetTab: 'alfabeto',
    titleColor: 'text-selva-text',
    ctaColor: 'text-selva',
    hoverBorder: 'hover:border-selva/45',
  },
  {
    id: 'familia',
    numero: '03',
    titulo: 'Mi Familia — Tokninwan',
    descripcion: 'Árbol familiar y acertijos.',
    imagen: '/illustrations/mundo-familia.png',
    alt: 'Ilustración de familia veracruzana compartiendo en comunidad',
    targetTab: 'cuerpo-lab',
    titleColor: 'text-bugambilia-text',
    ctaColor: 'text-bugambilia',
    hoverBorder: 'hover:border-bugambilia/45',
  },
  {
    id: 'juegos',
    numero: '05',
    titulo: 'Juegos: Lotería y Memorama',
    descripcion: 'Juega solo o con tu grupo en clase.',
    imagen: '/illustrations/mundo-juegos.png',
    alt: 'Cartas festivas de lotería tradicional con ilustraciones cálidas',
    targetTab: 'juegos-sim',
    titleColor: 'text-coral-text',
    ctaColor: 'text-coral',
    hoverBorder: 'hover:border-coral/45',
  },
];

interface PulidoInicioTabProps {
  onNavigateTab: (tab: PulidoTabId) => void;
}

export function PulidoInicioTab({ onNavigateTab }: PulidoInicioTabProps) {
  const [activeSaludoIdx, setActiveSaludoIdx] = useState(0);
  const currentSaludo = SALUDOS_HERO[activeSaludoIdx];

  return (
    <div className="space-y-2xl">
      {/* HERO LIMPIO DIRECTO SOBRE CREMA #FAF7F2 */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-xl items-center pt-sm">
        <div className="lg:col-span-7 flex flex-col gap-md">
          <p className="font-label text-label-md text-bugambilia-text tracking-wide">
            Náhuat de Pajapan · Para todas las edades
          </p>
          <h1 className="font-display text-display-xl-mobile md:text-display-xl text-on-surface text-balance">
            Escucha, practica y comparte el{' '}
            <span className="text-selva">náhuat vivo</span> del sur de Veracruz
          </h1>
          <p className="font-body text-body-lg text-on-surface-muted max-w-xl text-pretty">
            Un cuaderno interactivo con voces de Pajapan, ilustraciones originales y juegos cotidianos para aprender en familia o en el aula.
          </p>
          <div className="flex flex-wrap items-center gap-md pt-xs">
            <button
              type="button"
              onClick={() => onNavigateTab('alfabeto')}
              className="inline-flex items-center gap-sm px-lg py-sm rounded-xl bg-selva text-white font-label text-label-lg hover:bg-selva-deep transition-colors duration-tactile-press focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-selva/35"
            >
              <span>Explorar alfabeto</span>
              <span aria-hidden="true">→</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('juegos-sim')}
              className="inline-flex items-center gap-sm px-md py-sm rounded-xl text-coral-text font-label text-label-lg hover:bg-coral-tint/70 transition-colors duration-tactile-press focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-coral/30"
            >
              <span>Jugar Lotería</span>
            </button>
          </div>
        </div>

        {/* TARJETA DE SALUDO INTERACTIVO (sin barra h-1, sin cápsula amarilla, sin caja anidada) */}
        <div className="lg:col-span-5">
          <div className="rounded-2xl bg-[#FFFBF2] border border-outline-warm/70 shadow-card p-lg md:p-xl flex flex-col gap-md">
            <div className="flex items-center justify-between gap-sm">
              <span className="font-label text-label-md text-selva-text">
                ¡Pia! Saluda en Pajapan
              </span>
              <div className="inline-flex items-center gap-xs" role="tablist" aria-label="Ejemplos de saludos">
                {SALUDOS_HERO.map((saludo, idx) => {
                  const isActive = idx === activeSaludoIdx;
                  return (
                    <button
                      key={saludo.numero}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveSaludoIdx(idx)}
                      className={`px-sm py-xs rounded-lg font-label text-label-sm tabular-nums transition-colors duration-tactile-press focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-selva/40 ${
                        isActive
                          ? 'bg-selva text-white'
                          : 'text-on-surface-muted hover:bg-surface-warm hover:text-on-surface'
                      }`}
                    >
                      {saludo.numero}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="py-sm flex flex-col gap-xs">
              <p className="font-display text-headline-lg-mobile md:text-headline-lg text-on-surface leading-snug">
                {currentSaludo.nahuat}
              </p>
              <p className="font-body text-body-md text-maiz-text">
                /{currentSaludo.fonetica}/
              </p>
            </div>

            <div className="border-t border-surface-container-high pt-md flex items-center justify-between gap-md">
              <div className="min-w-0">
                <span className="block font-label text-label-sm text-on-surface-muted">
                  Significado
                </span>
                <p className="font-body text-body-lg text-on-surface font-semibold">
                  {currentSaludo.espanol}
                </p>
              </div>
              <PulidoAudioButton
                audioPath={currentSaludo.audio_path}
                phonetic={currentSaludo.fonetica}
                label={currentSaludo.nahuat}
                size="md"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 3 TARJETAS DE MÓDULOS CLICKEABLES COMPLETAS */}
      <section className="space-y-lg">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-sm">
          <div>
            <h2 className="font-display text-headline-lg-mobile md:text-headline-lg text-on-surface">
              Empieza por donde prefieras
            </h2>
            <p className="font-body text-body-md text-on-surface-muted mt-xs">
              Toca cualquier módulo para recorrer su vista pulida en este mismo espacio.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-lg">
          {MODULOS_DESTACADOS.map((modulo) => (
            <button
              key={modulo.id}
              type="button"
              onClick={() => onNavigateTab(modulo.targetTab)}
              className={`group text-left rounded-2xl bg-white border border-surface-container-high ${modulo.hoverBorder} shadow-card hover:shadow-card-hover p-lg flex flex-col gap-md transition-all duration-card-lift focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-selva/30`}
            >
              <div className="flex items-center justify-between">
                <span className="font-label text-label-sm text-on-surface-muted tabular-nums">
                  {modulo.numero}
                </span>
              </div>

              <div className="w-full h-40 rounded-xl bg-surface flex items-center justify-center p-md overflow-hidden">
                <img
                  src={modulo.imagen}
                  alt={modulo.alt}
                  className="max-h-32 w-auto object-contain transition-transform duration-card-lift group-hover:scale-105"
                  loading="lazy"
                />
              </div>

              <div className="flex-1 flex flex-col gap-xs">
                <h3 className={`font-headline text-title-lg ${modulo.titleColor}`}>
                  {modulo.titulo}
                </h3>
                <p className="font-body text-body-md text-on-surface-muted">
                  {modulo.descripcion}
                </p>
              </div>

              <span className={`inline-flex items-center gap-xs font-label text-label-md ${modulo.ctaColor} pt-xs`}>
                <span>Explorar</span>
                <span className="transition-transform duration-card-lift group-hover:translate-x-1" aria-hidden="true">
                  →
                </span>
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* BLOQUE CULTURAL EN GUINDA #7C2238 CON 3 COLUMNAS ABIERTAS */}
      <section className="rounded-2xl bg-bugambilia-deep text-white px-lg py-xl md:px-2xl md:py-2xl">
        <div className="max-w-2xl space-y-sm mb-xl">
          <p className="font-label text-label-md text-[#F0D399] tracking-wide">
            Patrimonio vivo de México
          </p>
          <h2 className="font-display text-display-lg-mobile md:text-display-lg text-white">
            Nuestra lengua está viva
          </h2>
          <p className="font-body text-body-md text-bugambilia-tint text-pretty">
            En Veracruz y en todo el país, hablar y enseñar náhuat fortalece la identidad de nuestras familias y comunidades.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-white/15 border-t border-white/15 pt-lg">
          <div className="py-md md:py-0 md:pr-lg space-y-xs">
            <p className="font-display text-headline-lg text-[#F0D399]">
              Art. 2° y 4°
            </p>
            <h3 className="font-headline text-title-lg text-white">
              Constitución y LGDLPI
            </h3>
            <p className="font-body text-body-md text-bugambilia-tint">
              Reconocen a todas las lenguas indígenas como lenguas nacionales con el mismo valor y validez que el español.
            </p>
          </div>

          <div className="py-md md:py-0 md:px-lg space-y-xs">
            <p className="font-display text-headline-lg text-[#F0D399]">
              69 · 17
            </p>
            <h3 className="font-headline text-title-lg text-white">
              México y Veracruz
            </h3>
            <p className="font-body text-body-md text-bugambilia-tint">
              México resguarda 69 lenguas nacionales y Veracruz es hogar de 17 lenguas indígenas vivas en sus regiones.
            </p>
          </div>

          <div className="py-md md:py-0 md:pl-lg space-y-xs">
            <p className="font-display text-headline-lg text-[#F0D399]">
              3 variantes
            </p>
            <h3 className="font-headline text-title-lg text-white">
              Sur veracruzano
            </h3>
            <p className="font-body text-body-md text-bugambilia-tint">
              En el sur de Veracruz conviven el Melaktahtol, el Nawatahtol de Pajapan y el Nawatahtuh como herencia viva.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
