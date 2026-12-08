import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { getAudioUrl } from '../lib/supabase';

export const AVAILABLE_AUDIO_PATHS = new Set<string>([
  'alfabeto/awagat.mp3', 'alfabeto/elot.mp3', 'alfabeto/chahpolin.mp3', 'alfabeto/ilwit.mp3',
  'alfabeto/topoh.mp3', 'alfabeto/istak.mp3', 'alfabeto/gahli.mp3', 'alfabeto/bawit.mp3',
  'alfabeto/gawah.mp3', 'alfabeto/masat.mp3', 'alfabeto/tomat.mp3', 'alfabeto/tamal.mp3',
  'alfabeto/tzongal.mp3', 'alfabeto/xapon.mp3', 'alfabeto/xiwit.mp3',
  'saludos/nigahsan_nonok.mp3', 'saludos/ma_yekti.mp3', 'saludos/pia_lioh.mp3',
  'saludos/pia_tago.mp3', 'saludos/niyegonok.mp3', 'saludos/pia_tax.mp3',
  'saludos/xigalagi_ximotali.mp3', 'saludos/gen_tonok.mp3', 'saludos/mosta_timottah.mp3',
  'saludos/tasohkamati.mp3',
  'simulador/camino_1.mp3', 'simulador/camino_2.mp3', 'simulador/aula_1.mp3',
  'simulador/comunidad_1.mp3', 'simulador/mercado_1.mp3',
]);

export function normalizeAudioPath(audioPath?: string | null): string | null {
  if (!audioPath) return null;
  const cleaned = audioPath.trim().replace(/^\/+/, '');
  return cleaned || null;
}

export function isAudioAvailable(audioPath?: string | null): boolean {
  const cleanPath = normalizeAudioPath(audioPath);
  return cleanPath !== null && AVAILABLE_AUDIO_PATHS.has(cleanPath);
}

export type AudioButtonVariant = 'maiz' | 'selva' | 'coral' | 'mar' | 'bugambilia' | 'laguna';
export type AudioButtonSize = 'sm' | 'md' | 'lg';

interface AudioButtonProps {
  audioPath?: string | null;
  phonetic?: string | null;
  label: string;
  size?: AudioButtonSize;
  variant?: AudioButtonVariant;
  showWaves?: boolean;
  buttonText?: string;
  className?: string;
}

type AudioState = 'idle' | 'loading' | 'playing' | 'phonetic';

interface TooltipPosition {
  left: number;
  width: number;
  top?: number;
  bottom?: number;
}

const TOOLTIP_MARGIN = 12;

let activeAudioElement: HTMLAudioElement | null = null;
let activeStopCallback: (() => void) | null = null;

function stopActiveGlobalAudio() {
  if (activeAudioElement) {
    try {
      activeAudioElement.pause();
      activeAudioElement.currentTime = 0;
    } catch {
      // Ignorar
    }
    activeAudioElement = null;
  }
  if (activeStopCallback) {
    activeStopCallback();
    activeStopCallback = null;
  }
}

const VARIANT_CLASSES: Record<AudioButtonVariant, string> = {
  maiz: 'bg-maiz-deep text-white border-maiz-deep hover:bg-maiz-text focus-visible:ring-selva/40',
  selva: 'bg-selva text-white border-selva-deep hover:bg-selva-deep focus-visible:ring-maiz/40',
  coral: 'bg-coral text-white border-coral-deep hover:bg-coral-deep focus-visible:ring-maiz/40',
  mar: 'bg-mar text-white border-mar-deep hover:bg-mar-deep focus-visible:ring-maiz/40',
  bugambilia: 'bg-bugambilia text-white border-bugambilia-deep hover:bg-bugambilia-deep focus-visible:ring-maiz/40',
  laguna: 'bg-laguna text-white border-laguna-deep hover:bg-laguna-deep focus-visible:ring-maiz/40',
};

const SIZE_ICON_CLASSES: Record<AudioButtonSize, string> = {
  sm: 'w-10 h-10 text-title-lg',
  md: 'w-11 h-11 text-headline-md',
  lg: 'w-12 h-12 sm:w-14 sm:h-14 text-headline-md',
};

export function AudioButton({
  audioPath,
  phonetic,
  label,
  size = 'md',
  variant = 'maiz',
  showWaves = false,
  buttonText,
  className = '',
}: AudioButtonProps) {
  const [state, setState] = useState<AudioState>('idle');
  const [tooltipPos, setTooltipPos] = useState<TooltipPosition | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const timerRef = useRef<number | null>(null);

  const cleanPath = normalizeAudioPath(audioPath);
  const hasRealAudio = cleanPath !== null && AVAILABLE_AUDIO_PATHS.has(cleanPath);

  const clearTimer = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      clearTimer();
      if (audioRef.current) {
        try {
          audioRef.current.pause();
        } catch {
          // Ignorar
        }
        if (activeAudioElement === audioRef.current) {
          activeAudioElement = null;
          activeStopCallback = null;
        }
        audioRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    clearTimer();
    if (audioRef.current) {
      if (activeAudioElement === audioRef.current) {
        stopActiveGlobalAudio();
      } else {
        try {
          audioRef.current.pause();
        } catch {
          // Ignorar
        }
      }
      audioRef.current = null;
    }
    setState('idle');
    setTooltipPos(null);
  }, [audioPath, phonetic]);

  useEffect(() => {
    if (state !== 'phonetic') return;
    const handleDismiss = () => {
      clearTimer();
      setState('idle');
      setTooltipPos(null);
    };
    window.addEventListener('scroll', handleDismiss, { capture: true, passive: true });
    window.addEventListener('resize', handleDismiss);
    return () => {
      window.removeEventListener('scroll', handleDismiss, true);
      window.removeEventListener('resize', handleDismiss);
    };
  }, [state]);

  const computeTooltipPosition = (): TooltipPosition | null => {
    const rect = buttonRef.current?.getBoundingClientRect();
    if (!rect) return null;

    const viewportWidth = Math.min(
      window.innerWidth,
      document.documentElement.clientWidth || window.innerWidth,
    );
    const tooltipWidth = Math.min(220, Math.max(160, viewportWidth - TOOLTIP_MARGIN * 2));
    const left = Math.round(
      Math.min(
        Math.max(TOOLTIP_MARGIN, rect.left + rect.width / 2 - tooltipWidth / 2),
        Math.max(TOOLTIP_MARGIN, viewportWidth - tooltipWidth - TOOLTIP_MARGIN),
      ),
    );

    if (rect.top < 110) {
      return {
        left,
        width: tooltipWidth,
        top: rect.bottom + 8,
      };
    }

    return {
      left,
      width: tooltipWidth,
      bottom: window.innerHeight - rect.top + 8,
    };
  };

  const showPhoneticFallback = () => {
    clearTimer();
    setTooltipPos(computeTooltipPosition());
    setState('phonetic');
    timerRef.current = window.setTimeout(() => {
      setState('idle');
      setTooltipPos(null);
      timerRef.current = null;
    }, 4200);
  };

  const handlePress = () => {
    if (state === 'playing' || state === 'loading') {
      stopActiveGlobalAudio();
      setState('idle');
      return;
    }

    if (state === 'phonetic') {
      clearTimer();
      setState('idle');
      setTooltipPos(null);
      return;
    }

    stopActiveGlobalAudio();

    if (!hasRealAudio) {
      showPhoneticFallback();
      return;
    }

    const url = getAudioUrl(cleanPath);
    if (!url) {
      showPhoneticFallback();
      return;
    }

    const audio = new Audio(url);
    audioRef.current = audio;
    activeAudioElement = audio;
    activeStopCallback = () => {
      setState('idle');
    };

    const markPlaying = () => {
      if (activeAudioElement === audio) {
        setState('playing');
      }
    };

    audio.addEventListener('canplay', markPlaying);
    audio.addEventListener('playing', markPlaying);

    audio.addEventListener('ended', () => {
      if (activeAudioElement === audio) {
        activeAudioElement = null;
        activeStopCallback = null;
      }
      setState('idle');
    });

    audio.addEventListener('error', () => {
      if (activeAudioElement === audio) {
        activeAudioElement = null;
        activeStopCallback = null;
        showPhoneticFallback();
      }
    });

    setState('loading');
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        if (activeAudioElement === audio) {
          activeAudioElement = null;
          activeStopCallback = null;
          showPhoneticFallback();
        }
      });
    }
  };

  const iconName =
    state === 'playing'
      ? 'graphic_eq'
      : state === 'loading'
        ? 'progress_activity'
        : state === 'phonetic'
          ? 'record_voice_over'
          : hasRealAudio
            ? 'volume_up'
            : 'record_voice_over';

  const phoneticTooltip =
    state === 'phonetic' && tooltipPos && typeof document !== 'undefined'
      ? createPortal(
          <div
            role="status"
            aria-live="polite"
            style={{
              position: 'fixed',
              left: `${tooltipPos.left}px`,
              width: `${tooltipPos.width}px`,
              top: tooltipPos.top,
              bottom: tooltipPos.bottom,
            }}
            className="z-50 pointer-events-none max-w-[calc(100vw-24px)] box-border"
          >
            <div className="animate-phonetic-pop rounded-2xl bg-white text-on-surface border border-maiz/40 px-md py-sm shadow-card-hover">
              <div className="flex items-center gap-xs text-maiz-text font-label text-label-sm">
                <span className="material-symbols-rounded text-label-lg text-maiz-deep icon-filled" aria-hidden="true">
                  record_voice_over
                </span>
                <span>Guía fonética</span>
              </div>
              {phonetic ? (
                <p className="font-headline text-title-lg text-selva-text mt-xs break-words">
                  {phonetic}
                </p>
              ) : (
                <p className="font-body text-label-sm text-on-surface-muted mt-xs">
                  Audio en preparación
                </p>
              )}
            </div>
          </div>,
          document.body,
        )
      : null;

  return (
    <div className={`relative inline-flex items-center gap-sm ${className}`}>
      {showWaves && (
        <svg
          className={`w-10 h-8 shrink-0 ${state === 'playing' ? 'wave-active' : ''}`}
          viewBox="0 0 40 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <rect className="wave-bar-1" x="4" y="10" width="5" height="12" rx="2.5" fill="#165B4B" />
          <rect className="wave-bar-2" x="13" y="4" width="5" height="24" rx="2.5" fill="#B84A32" />
          <rect className="wave-bar-3" x="22" y="8" width="5" height="16" rx="2.5" fill="#C48B28" />
          <rect className="wave-bar-4" x="31" y="12" width="5" height="8" rx="2.5" fill="#1E5B8C" />
        </svg>
      )}

      <button
        ref={buttonRef}
        type="button"
        onClick={handlePress}
        aria-label={label}
        aria-pressed={state === 'playing'}
        aria-busy={state === 'loading'}
        className={`relative inline-flex items-center justify-center gap-xs border shadow-card hover:shadow-card-hover transition-all duration-tactile-press ease-tactile-press active:scale-95 focus-visible:outline-none focus-visible:ring-4 shrink-0 ${
          buttonText
            ? 'px-lg py-sm rounded-xl font-title text-label-lg'
            : `rounded-full ${SIZE_ICON_CLASSES[size]}`
        } ${VARIANT_CLASSES[variant]}`}
      >
        {hasRealAudio && (
          <span
            aria-hidden="true"
            className="absolute -top-0.5 -right-0.5 bg-selva border-2 border-white w-3 h-3 rounded-full pointer-events-none"
          />
        )}
        <span
          className={`material-symbols-rounded icon-filled ${state === 'loading' ? 'animate-spin' : ''}`}
          aria-hidden="true"
        >
          {iconName}
        </span>
        {buttonText && <span>{buttonText}</span>}
      </button>

      {phoneticTooltip}
    </div>
  );
}
