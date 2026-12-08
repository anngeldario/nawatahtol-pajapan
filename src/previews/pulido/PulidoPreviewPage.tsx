import { useState } from 'react';
import { Link } from 'react-router-dom';
import './pulido.css';
import { PulidoAlfabetoTab } from './PulidoAlfabetoTab';
import { PulidoCuerpoLabTab } from './PulidoCuerpoLabTab';
import { PulidoInicioTab, type PulidoTabId } from './PulidoInicioTab';
import { PulidoJuegosSimTab } from './PulidoJuegosSimTab';

interface TabConfig {
  id: PulidoTabId;
  label: string;
  activeClass: string;
}

const TABS: TabConfig[] = [
  { id: 'inicio', label: 'Inicio', activeClass: 'border-selva text-selva-text' },
  { id: 'alfabeto', label: 'Alfabeto y Glosario', activeClass: 'border-selva text-selva-text' },
  { id: 'cuerpo-lab', label: 'Cuerpo y Laboratorio', activeClass: 'border-mar text-mar-text' },
  { id: 'juegos-sim', label: 'Juegos y Simulador', activeClass: 'border-coral text-coral-text' },
];

export function PulidoPreviewPage() {
  const [activeTab, setActiveTab] = useState<PulidoTabId>('inicio');

  const handleSelectTab = (tab: PulidoTabId) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="preview-pulido min-h-screen flex flex-col bg-surface text-on-surface font-body overflow-x-clip">
      {/* Cenefa geométrica cálida inspirada en el textil del sur de Veracruz */}
      <div className="w-full overflow-hidden bg-surface-warm border-b border-surface-container-high" aria-hidden="true">
        <svg
          className="w-full h-3 block"
          preserveAspectRatio="none"
          viewBox="0 0 1200 16"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern id="cenefa-veracruz-pulido" x="0" y="0" width="96" height="16" patternUnits="userSpaceOnUse">
              <rect width="96" height="16" fill="#F3EDE4" />
              <polygon points="0,16 12,3 24,16" fill="#165B4B" />
              <polygon points="12,8 16,14 8,14" fill="#C48B28" />
              <polygon points="24,0 36,13 48,0" fill="#B84A32" />
              <circle cx="36" cy="5" r="2" fill="#FAF7F2" />
              <polygon points="48,16 60,3 72,16" fill="#1E5B8C" />
              <polygon points="60,8 64,14 56,14" fill="#FAF7F2" />
              <polygon points="72,0 84,13 96,0" fill="#7C2238" />
              <circle cx="84" cy="5" r="2" fill="#C48B28" />
            </pattern>
          </defs>
          <rect width="1200" height="16" fill="url(#cenefa-veracruz-pulido)" />
        </svg>
      </div>

      {/* Cabecera limpia con marca, retorno discreto y 4 pestañas */}
      <header className="sticky top-0 z-30 bg-surface/95 backdrop-blur-sm border-b border-outline-warm/50">
        <div className="max-w-7xl mx-auto px-md md:px-xl">
          <div className="py-sm flex items-center justify-between gap-md">
            <div className="flex items-center gap-sm min-w-0">
              <svg
                className="w-9 h-9 shrink-0"
                viewBox="0 0 48 48"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
              >
                <rect x="2" y="2" width="44" height="44" rx="12" fill="#165B4B" stroke="#0F4236" strokeWidth="2" />
                <circle cx="24" cy="24" r="6" fill="#C48B28" />
                <path d="M24 9C27 13 27 17 24 18C21 17 21 13 24 9Z" fill="#FAF7F2" />
                <path d="M24 39C21 35 21 31 24 30C27 31 27 35 24 39Z" fill="#FAF7F2" />
                <path d="M9 24C13 21 17 21 18 24C17 27 13 27 9 24Z" fill="#FAF7F2" />
                <path d="M39 24C35 27 31 27 30 24C31 21 35 21 39 24Z" fill="#FAF7F2" />
                <circle cx="14" cy="14" r="2.2" fill="#B84A32" />
                <circle cx="34" cy="14" r="2.2" fill="#1E5B8C" />
                <circle cx="14" cy="34" r="2.2" fill="#7C2238" />
                <circle cx="34" cy="34" r="2.2" fill="#C48B28" />
              </svg>
              <div className="min-w-0">
                <span className="block font-display font-bold text-label-lg sm:text-title-lg text-on-surface leading-tight truncate">
                  Nawatahtol Pajapan
                </span>
                <span className="block font-label text-label-sm text-selva-text">
                  Vista pulida · Nivel I AVELI
                </span>
              </div>
            </div>

            <Link
              to="/"
              className="inline-flex items-center gap-xs font-label text-label-md text-on-surface-muted hover:text-selva-text transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-selva/40 rounded-lg px-xs py-xs"
            >
              <span aria-hidden="true">←</span>
              <span>Volver a inicio</span>
            </Link>
          </div>

          <nav
            aria-label="Secciones de la vista pulida"
            className="flex items-center gap-lg overflow-x-auto -mb-[1px]"
          >
            {TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleSelectTab(tab.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`py-sm font-label text-label-md whitespace-nowrap border-b-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-selva/40 ${
                    isActive
                      ? `${tab.activeClass} font-bold`
                      : 'border-transparent text-on-surface-muted hover:text-on-surface'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Contenido principal */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-md md:px-xl py-xl md:py-2xl">
        {activeTab === 'inicio' && <PulidoInicioTab onNavigateTab={handleSelectTab} />}
        {activeTab === 'alfabeto' && <PulidoAlfabetoTab />}
        {activeTab === 'cuerpo-lab' && <PulidoCuerpoLabTab />}
        {activeTab === 'juegos-sim' && <PulidoJuegosSimTab />}
      </main>
    </div>
  );
}

export default PulidoPreviewPage;
