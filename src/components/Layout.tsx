import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useProgress } from '../context/ProgressContext';

interface NavItem {
  to: string;
  label: string;
  pillBg: string;
  activeClass: string;
  hoverClass: string;
}

const NAV_ITEMS: NavItem[] = [
  {
    to: '/',
    label: 'Inicio',
    pillBg: 'bg-selva-deep',
    activeClass: 'bg-selva-deep text-white',
    hoverClass: 'hover:bg-selva-tint hover:text-selva-text',
  },
  {
    to: '/alfabeto',
    label: 'Alfabeto',
    pillBg: 'bg-selva-deep',
    activeClass: 'bg-selva-deep text-white',
    hoverClass: 'hover:bg-selva-tint hover:text-selva-text',
  },
  {
    to: '/cuerpo-familia',
    label: 'Cuerpo y Familia',
    pillBg: 'bg-mar-deep',
    activeClass: 'bg-mar-deep text-white',
    hoverClass: 'hover:bg-mar-tint hover:text-mar-text',
  },
  {
    to: '/laboratorio',
    label: 'Laboratorio',
    pillBg: 'bg-maiz-deep',
    activeClass: 'bg-maiz-deep text-white',
    hoverClass: 'hover:bg-maiz-tint hover:text-maiz-text',
  },
  {
    to: '/juegos',
    label: 'Juegos',
    pillBg: 'bg-coral',
    activeClass: 'bg-coral text-white',
    hoverClass: 'hover:bg-coral-tint hover:text-coral-text',
  },
  {
    to: '/simulador',
    label: 'Simulador',
    pillBg: 'bg-laguna-deep',
    activeClass: 'bg-laguna-deep text-white',
    hoverClass: 'hover:bg-laguna-tint hover:text-laguna-text',
  },
];

export function Layout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { completedCount, totalWorlds } = useProgress();
  const { pathname } = useLocation();
  const navRef = useRef<HTMLElement | null>(null);
  const linkRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const [pillRect, setPillRect] = useState<{
    left: number;
    top: number;
    width: number;
    height: number;
    visible: boolean;
  }>({ left: 0, top: 0, width: 0, height: 0, visible: false });

  const activeNavIndex = NAV_ITEMS.findIndex((item) =>
    item.to === '/'
      ? pathname === '/'
      : pathname === item.to || pathname.startsWith(`${item.to}/`),
  );
  const activeNavItem = activeNavIndex >= 0 ? NAV_ITEMS[activeNavIndex] : null;

  const updatePillPosition = useCallback(() => {
    const activeEl = activeNavIndex >= 0 ? linkRefs.current[activeNavIndex] : null;
    if (!activeEl || activeEl.offsetWidth === 0) {
      setPillRect((prev) => (prev.visible ? { ...prev, visible: false } : prev));
      return;
    }
    setPillRect({
      left: activeEl.offsetLeft,
      top: activeEl.offsetTop,
      width: activeEl.offsetWidth,
      height: activeEl.offsetHeight,
      visible: true,
    });
  }, [activeNavIndex]);

  useLayoutEffect(() => {
    updatePillPosition();
  }, [updatePillPosition]);

  useEffect(() => {
    window.addEventListener('resize', updatePillPosition);
    const navEl = navRef.current;
    const resizeObserver =
      typeof ResizeObserver !== 'undefined' && navEl
        ? new ResizeObserver(() => updatePillPosition())
        : null;
    if (resizeObserver && navEl) {
      resizeObserver.observe(navEl);
    }
    return () => {
      window.removeEventListener('resize', updatePillPosition);
      resizeObserver?.disconnect();
    };
  }, [updatePillPosition]);

  useEffect(() => {
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface font-body overflow-x-clip">
      {/* Cenefa geométrica sobria inspirada en el textil del sur de Veracruz */}
      <div className="w-full overflow-hidden bg-surface-warm border-b border-surface-container-high print:hidden" aria-hidden="true">
        <svg
          className="w-full h-3 block"
          preserveAspectRatio="none"
          viewBox="0 0 1200 16"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern id="cenefa-veracruz" x="0" y="0" width="96" height="16" patternUnits="userSpaceOnUse">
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
          <rect width="1200" height="16" fill="url(#cenefa-veracruz)" />
        </svg>
      </div>

      {/* Barra superior compartida */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-surface-container-high print:hidden">
        <div className="max-w-7xl mx-auto px-sm sm:px-md md:px-xl py-sm sm:py-md flex items-center justify-between gap-xs sm:gap-md">
          {/* Logotipo institucional */}
          <Link
            to="/"
            className="min-w-0 inline-flex items-center gap-xs sm:gap-sm focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-maiz/40 rounded-xl pr-xs sm:pr-sm"
          >
            <svg
              className="w-9 h-9 sm:w-10 sm:h-10 shrink-0"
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
            <div className="flex flex-col min-w-0">
              <span className="font-display font-bold text-[14px] sm:text-title-lg text-on-surface leading-tight whitespace-nowrap truncate">
                Nawatahtol Pajapan
              </span>
              <span className="font-label text-[11px] sm:text-label-sm text-selva-text whitespace-nowrap">
                Nivel I · AVELI
              </span>
            </div>
          </Link>

          {/* Navegación de píldoras (escritorio) */}
          <nav
            ref={navRef}
            aria-label="Navegación principal"
            className="relative hidden lg:flex items-center gap-xs bg-surface-warm/80 p-xs rounded-full border border-surface-container-high"
          >
            {activeNavItem && pillRect.visible && (
              <span
                aria-hidden="true"
                className={`absolute left-0 top-0 rounded-full shadow-card z-0 pointer-events-none transition-all duration-300 ease-out motion-reduce:transition-none ${activeNavItem.pillBg}`}
                style={{
                  transform: `translateX(${pillRect.left}px)`,
                  top: `${pillRect.top}px`,
                  width: `${pillRect.width}px`,
                  height: `${pillRect.height}px`,
                }}
              />
            )}
            {NAV_ITEMS.map((item, idx) => (
              <NavLink
                key={item.to}
                ref={(el) => {
                  linkRefs.current[idx] = el;
                }}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `relative z-10 px-md py-sm rounded-full font-label text-label-md transition-colors duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-maiz/40 ${
                    isActive
                      ? 'text-white'
                      : `text-on-surface-muted ${item.hoverClass}`
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Píldora de avance + botón de menú móvil */}
          <div className="flex items-center gap-xs sm:gap-sm shrink-0">
            <span
              role="status"
              aria-label={`Nivel I · ${completedCount}/${totalWorlds} mundos`}
              className="inline-flex items-center gap-1 sm:gap-xs px-2 sm:px-md py-1 sm:py-sm rounded-full bg-maiz-tint text-maiz-text border border-maiz/35 font-label text-[11px] sm:text-label-md whitespace-nowrap shrink-0"
            >
              <span className="material-symbols-rounded text-[15px] sm:text-title-lg text-maiz-deep icon-filled shrink-0" aria-hidden="true">
                stars
              </span>
              <span className="tabular-nums whitespace-nowrap">
                <span className="hidden sm:inline">Nivel I · </span>
                {completedCount}/{totalWorlds} mundos
              </span>
            </span>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-drawer"
              aria-label={mobileMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 shrink-0 rounded-xl bg-surface-warm text-on-surface border border-surface-container-high hover:border-outline-warm transition-colors duration-tactile-press focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-maiz/40"
            >
              <span className="material-symbols-rounded text-headline-md" aria-hidden="true">
                {mobileMenuOpen ? 'close' : 'menu'}
              </span>
            </button>
          </div>
        </div>

        {/* Menú móvil responsivo */}
        {mobileMenuOpen && (
          <nav
            id="mobile-nav-drawer"
            aria-label="Navegación móvil"
            className="lg:hidden border-t border-surface-container-high bg-white px-md py-md shadow-card"
          >
            <div className="mb-sm inline-flex items-center gap-xs px-md py-xs rounded-full bg-maiz-tint text-maiz-text border border-maiz/35 font-label text-label-sm">
              <span className="material-symbols-rounded text-title-lg text-maiz-deep icon-filled shrink-0" aria-hidden="true">
                stars
              </span>
              <span className="tabular-nums">
                Nivel I · {completedCount}/{totalWorlds} mundos
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-sm">
              {NAV_ITEMS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `px-md py-sm rounded-xl text-center font-label text-label-md border transition-colors duration-tactile-press focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-maiz/40 ${
                      isActive
                        ? `${item.activeClass} border-transparent shadow-card`
                        : 'bg-surface-warm/60 text-on-surface border-surface-container-high hover:border-outline-warm'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </div>
          </nav>
        )}
      </header>

      {/* Contenido de cada ruta */}
      <div key={pathname} className="flex-1 animate-fade-slide-in">
        <Outlet />
      </div>

      {/* Pie de página cultural */}
      <footer className="border-t border-surface-container-high bg-surface-warm/60 mt-2xl print:hidden">
        <div className="max-w-7xl mx-auto px-md md:px-xl py-lg flex flex-col sm:flex-row items-center justify-between gap-sm text-center sm:text-left">
          <p className="font-body text-label-md text-on-surface-muted">
            Elaborado por Ángel Darío González Domínguez · Curso Náhuat de Pajapan Nivel I (AVELI)
          </p>
          <p className="font-label text-label-sm text-selva-text">
            Pajapan, Veracruz · Lengua viva para todas las edades
          </p>
        </div>
      </footer>
    </div>
  );
}
