import { useEffect, useRef, useState } from 'react';
import { getAudioUrl } from '../../lib/supabase';

const AVAILABLE_AUDIO_PATHS = new Set<string>([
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

let activePulidoAudio: HTMLAudioElement | null = null;
let activePulidoStop: (() => void) | null = null;

function stopActivePulidoAudio() {
  if (activePulidoAudio) {
    try {
      activePulidoAudio.pause();
      activePulidoAudio.currentTime = 0;
    } catch {
      // Ignorar errores al detener
    }
    activePulidoAudio = null;
  }
  if (activePulidoStop) {
    activePulidoStop();
    activePulidoStop = null;
  }
}

export function hasVerifiedPulidoAudio(audioPath?: string | null): boolean {
  if (!audioPath) return false;
  const cleaned = audioPath.trim().replace(/^\/+/, '');
  return cleaned.length > 0 && AVAILABLE_AUDIO_PATHS.has(cleaned);
}

interface PulidoAudioButtonProps {
  audioPath?: string | null;
  phonetic?: string | null;
  label: string;
  size?: 'sm' | 'md';
  buttonText?: string;
  className?: string;
}

export function PulidoAudioButton({
  audioPath,
  phonetic,
  label,
  size = 'sm',
  buttonText,
  className = '',
}: PulidoAudioButtonProps) {
  const [status, setStatus] = useState<'idle' | 'loading' | 'playing' | 'phonetic'>('idle');
  const timerRef = useRef<number | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const hasRealAudio = hasVerifiedPulidoAudio(audioPath);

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
        if (activePulidoAudio === audioRef.current) {
          activePulidoAudio = null;
          activePulidoStop = null;
        }
      }
    };
  }, []);

  const showPhoneticBriefly = () => {
    clearTimer();
    setStatus('phonetic');
    timerRef.current = window.setTimeout(() => {
      setStatus('idle');
    }, 3200);
  };

  const handleClick = () => {
    if (status === 'playing' || status === 'loading') {
      stopActivePulidoAudio();
      clearTimer();
      setStatus('idle');
      return;
    }

    stopActivePulidoAudio();

    if (!hasRealAudio) {
      showPhoneticBriefly();
      return;
    }

    const url = getAudioUrl(audioPath);
    if (!url) {
      showPhoneticBriefly();
      return;
    }

    setStatus('loading');
    const audio = new Audio(url);
    audioRef.current = audio;
    activePulidoAudio = audio;
    activePulidoStop = () => {
      clearTimer();
      setStatus('idle');
    };

    audio.onplaying = () => setStatus('playing');
    audio.onended = () => {
      if (activePulidoAudio === audio) {
        activePulidoAudio = null;
        activePulidoStop = null;
      }
      setStatus('idle');
    };
    audio.onerror = () => {
      if (activePulidoAudio === audio) {
        activePulidoAudio = null;
        activePulidoStop = null;
      }
      showPhoneticBriefly();
    };

    audio.play().catch(() => {
      if (activePulidoAudio === audio) {
        activePulidoAudio = null;
        activePulidoStop = null;
      }
      showPhoneticBriefly();
    });
  };

  const isPlaying = status === 'playing';
  const isPhonetic = status === 'phonetic';

  const toneClasses = hasRealAudio
    ? 'bg-maiz-deep text-white border border-maiz-deep hover:bg-maiz-text shadow-card'
    : 'bg-maiz-tint/80 text-maiz-text border border-maiz/35 hover:bg-maiz-tint';

  const sizeClasses = buttonText
    ? size === 'md'
      ? 'h-11 px-md gap-sm rounded-xl font-label text-label-md'
      : 'h-9 px-sm gap-xs rounded-xl font-label text-label-sm'
    : size === 'md'
      ? 'w-11 h-11 rounded-full'
      : 'w-9 h-9 rounded-full';

  return (
    <div className={`relative inline-flex items-center ${className}`}>
      <button
        type="button"
        onClick={handleClick}
        aria-label={
          hasRealAudio
            ? `Escuchar pronunciación de ${label}`
            : `Ver guía fonética de ${label}`
        }
        title={
          hasRealAudio
            ? `Escuchar audio: ${label}`
            : phonetic
              ? `Guía fonética: ${phonetic}`
              : `Pronunciación de ${label}`
        }
        className={`inline-flex items-center justify-center shrink-0 transition-all duration-tactile-press active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-maiz/40 ${toneClasses} ${sizeClasses}`}
      >
        {isPlaying ? (
          <span className="inline-flex items-center gap-[3px] h-4" aria-hidden="true">
            <span className="pulido-wave-bar w-[3px] h-full rounded-full bg-white" />
            <span className="pulido-wave-bar w-[3px] h-full rounded-full bg-[#F8F2E4]" />
            <span className="pulido-wave-bar w-[3px] h-full rounded-full bg-[#F8EFEA]" />
            <span className="pulido-wave-bar w-[3px] h-full rounded-full bg-[#EDF4F1]" />
          </span>
        ) : (
          <span className="material-symbols-rounded text-[20px]" aria-hidden="true">
            {status === 'loading'
              ? 'progress_activity'
              : hasRealAudio
                ? 'volume_up'
                : 'record_voice_over'}
          </span>
        )}
        {buttonText && <span>{isPlaying ? 'Escuchando…' : buttonText}</span>}
      </button>

      {isPhonetic && (
        <div
          role="status"
          className="absolute right-0 bottom-full mb-xs z-20 whitespace-nowrap rounded-xl bg-on-surface text-surface px-sm py-xs shadow-card-hover border border-outline-warm/20"
        >
          <span className="block font-label text-[11px] text-maiz-tint/90">
            Guía fonética
          </span>
          <span className="font-body text-label-md text-white">
            /{phonetic ?? label}/
          </span>
        </div>
      )}
    </div>
  );
}
