# Auditoría UI/UX — Nawatahtol Pajapan

> Consolidación de la auditoría de solo lectura (Fase 1) sobre consulta/glosario, juegos/lotería y sistema de color, tipografía y layout.

---

## 1. Consulta, glosario y navegación

### 1.1 "Cajitis" (rejillas de tarjetas idénticas sin ritmo editorial)
- **`src/pages/AlfabetoPage.tsx` (`AlfabetoPage`, L108, L149, L193, L281, L351–412):** Las ~241 entradas léxicas se apilan en una rejilla de 1–4 columnas de tarjetas idénticas (`rounded-2xl bg-white border shadow-card p-md`, L357) con un acordeón `Detalle` por tarjeta (L378–408) que oculta `categoria`, `grafia` y `clase_origen`. Los bloques superiores repiten el molde `rounded-2xl bg-white shadow-card border-t-4 border-t-selva` con subcajas `rounded-xl bg-surface` anidadas (L223, L239).
- **`src/pages/HomePage.tsx` (`HomePage`, L288–354, L359, L377–422):** *Elige tu aventura* usa 6 tarjetas simétricas en rejilla 3×2 (barra `h-1`, 2–3 pills, imagen, título, 1 línea y botón `Entrar` full-width). *Nuestra lengua está viva* replica el patrón de plantilla SaaS de 3 columnas iguales dentro de otra tarjeta `rounded-2xl`.
- **`src/pages/CuerpoFamiliaPage.tsx` (L1052–1143, L1298–1380):** 35 tarjetas anatómicas y 13 tarjetas de colores con `rounded-2xl shadow-card p-lg`; en Familia, dos cajas `border-t-4` llenas de subtarjetas `rounded-xl` sin agrupación generacional ni relacional.
- **`src/pages/LaboratorioPage.tsx` (L621, L703, L821, L1175, L1236, L1317–1349, L1356, L1467):** Abuso de `rounded-2xl border-t-4` con subcajas `border-l-4` anidadas. El Conjugador muestra las 6 personas como 6 tarjetas sueltas en lugar de un paradigma tabular singular/plural.
- **`src/pages/SimuladorPage.tsx` (L777, L835, L894–940, L1095, L1309–1346):** Tres tarjetas `rounded-2xl shadow-card` apiladas con `border-t-4 border-t-laguna` y rejillas uniformes de subtarjetas.

### 1.2 Espaciado inflado y baja densidad informativa
- **`src/pages/CuerpoFamiliaPage.tsx` (L590–591, L1060, L1115):** `py-xl gap-2xl` (48px) y `p-lg` (24px) en 35 tarjetas anatómicas y 13 de colores, inflando la columna derecha frente al atlas *sticky*.
- **`src/pages/AlfabetoPage.tsx` (L132–145, L357–409):** Tarjetas de ~150px de alto para solo 3 datos, reduciendo la densidad a ~8–12 palabras por pantalla en vez de un índice léxico escaneable.
- **`src/pages/SimuladorPage.tsx` (L776–858):** Dos tarjetas de cabecera y contexto cultural empujan el diálogo interactivo debajo del pliegue inicial.
- **`src/pages/HomePage.tsx` (L358) + `src/components/Layout.tsx` (L223):** Doble margen vertical vacío (`pb-2xl` + `mt-2xl` en `<footer>`).

### 1.3 Pills decorativos, micro-adornos e íconos genéricos
- **Cápsula amarilla de fonética repetida cientos de veces** (`rounded-full bg-maiz-tint text-maiz-text border border-maiz/35`): `HomePage.tsx` (L248–250), `AlfabetoPage.tsx` (L244–248, L370–374), `CuerpoFamiliaPage.tsx` (L1008–1012, L1080–1084, L1125–1129, L1320–1324, L1362–1366) y `SimuladorPage.tsx` (L910–914, L1011–1018).
- **Pills de relleno redundantes:** 2–3 pills por tarjeta en `HomePage.tsx` (L304–319) y `CuerpoFamiliaPage.tsx` (L1068–1075), `Toca una letra` / `Grafía activa` en `AlfabetoPage.tsx` (L152–154, L201–203), `Tarjeta en Tiempo Real` en `LaboratorioPage.tsx` (L1473–1475) y pill `Nivel I · X/6 mundos` duplicada en `Layout.tsx` (L150–162, L186–193).
- **`src/components/AudioButton.tsx` (L74, L83, L329–342, L357–362):** Botón circular sólido `bg-maiz-deep` con punto verde flotante (`-top-0.5 -right-0.5`) que compite visualmente con el lema en náhuat, más ondas de 4 colores fijos.
- **Emojis vs. Material Symbols decorativos:** No hay emojis Unicode en la interfaz, pero se usan `Material Symbols Rounded` con el mismo rol decorativo genérico (`local_florist`, `waving_hand`, `campaign`, `stars`, `local_fire_department`, `man`/`woman` de señalética en `HomePage.tsx` L161/L207/L363/L381–415, `Layout.tsx` L155 y `CuerpoFamiliaPage.tsx` L812/L1305/L1345).

---

## 2. Juegos, lotería e interactividad

### 2.1 Falta de sensación táctil y peso físico
- **`src/pages/JuegosPage.tsx` (Lotería 3×4, L2126–2235):** Casillas solo con `transition-colors` y `hover:border-coral/55`, sin compresión `active:` ni sensación de cartón. La ficha marcada (L2221–2234) reutiliza `animate-phonetic-pop` de un tooltip (`src/index.css` L62–75) y tapa el centro de la ilustración. El estado ganador (`isWinningCell`, L2132–2133) es solo un `ring-2` estático.
- **`src/pages/JuegosPage.tsx` (Cantador, L1784–1972, L2060–2073):** La carta cambia en seco sin mazo apilado ni transición de baraja; botones `Siguiente`, `Auto (5s)`, `Nueva` y `¡Gritar Lotería!` carecen de respuesta física.
- **`src/pages/JuegosPage.tsx` (Memorama, L2329–2415; Acertijos, L2503–2529) y `src/pages/SimuladorPage.tsx` (L1031–1085):** Dorso de naipe plano azul (`bg-mar`) con ícono `help` y `"Voltear"`, sin textura ni sacudida al fallar (L1254–1258); opciones de respuesta planas sin `active:`.
- **`src/pages/LaboratorioPage.tsx` (Ábaco vigesimal, L871–1169):** Las cuentas no se deslizan sobre la varilla; solo cambian de color en su sitio con `scale-105`.
- **`src/components/Cuerpo3DViewer.tsx` (L872–922 vs. L981–997):** Es el único componente con relieve físico (`border-2 border-b-4 active:translate-y-0.5`), inconsistente con el resto de pantallas planas y con paleta brillante hardcodeada (`#E85D3F`, `#F4B41A`, `#0F8A65`, `#C2255C`, L34–42).

### 2.2 Patrones genéricos SaaS / gamificación artificial
- **`src/pages/JuegosPage.tsx` (L1380–1414, L1785–1814, L2131–2162, L2432–2492, L2575–2650):** Chips fijos de `Puntaje` y `Racha` siempre visibles (incluso en Lotería, donde la racha no aplica), barra porcentual tipo Duolingo en Acertijos, cartas con aspecto Kanban (`rounded-2xl`, `border-dashed`, barra `h-1`) y leaderboard SaaS al pie.
- **`src/context/ProgressContext.tsx` (L60–67):** `markWorldVisited` marca un mundo como completado solo al montar la página (`JuegosPage.tsx` L884, `SimuladorPage.tsx` L602, `LaboratorioPage.tsx` L423), generando progreso artificial sin completar ninguna actividad.

### 2.3 Jerarquía de acción confusa
- **`src/pages/JuegosPage.tsx` (L1380–1751, L1930–1972, L2042–2074):** Dos tarjetas de configuración empujan el tablero hacia abajo; `Siguiente`, `Auto (5s)` y `Nueva` (destructiva) comparten el mismo peso en `grid-cols-3`; `¡Gritar Lotería!` está siempre habilitado junto a `Cambiar tablero`.
- **`src/pages/SimuladorPage.tsx` (L991–1005, L1095–1350):** `Mostrar traducción` (`bg-maiz-deep`) domina visualmente sobre `AudioButton` (`size="sm"`), invirtiendo la prioridad escuchar → traducir; el `Buzón comunitario` (CRUD) ocupa todo el pie de una pantalla interactiva.
- **`src/pages/LaboratorioPage.tsx` (L702–1172):** El panel izquierdo y el derecho duplican el número actual, el texto en náhuat y la descomposición matemática.

---

## 3. Color, tipografía, geometría y diferenciación de zonas

### 3.1 Dispersión cromática y valores hardcodeados
- **`tailwind.config.js` (L7–40) + `src/components/Layout.tsx` (L12–49, L75–82, L104–113) + `src/pages/HomePage.tsx` (L9–61, L160–206, L289–353):** Seis acentos (`selva`, `coral`, `maiz`, `mar`, `bugambilia`, `laguna`) desplegados simultáneamente con igual peso visual ("arcoíris" sin color dominante).
- **Hex genéricos de Tailwind v3 fuera de tokens:** `CuerpoFamiliaPage.tsx` (L166–178, L582–583, L1111, L1167–1168, L1230–1231) y `JuegosPage.tsx` (L85–88, L2674–3092) hardcodean `#DC2626`, `#16A34A`, `#2563EB`, `#7E22CE`, `#EC4899`, `#EA580C`, `#FDE047` y neutros divergentes de los tokens.
- **Degradados:** 0 ocurrencias de `bg-gradient-to-*` / `linear-gradient` (buena base a preservar).

### 3.2 Fallas de contraste (WCAG 2.1)
- **Texto normal (< 4.5:1):**
  - `bg-maiz` (`#C48B28`) + `text-maiz-text` (`#573B0A`) = **3.47:1** (`CuerpoFamiliaPage.tsx` L922; `Cuerpo3DViewer.tsx` L916, L946, L1018).
  - `text-maiz-deep` (`#986919`) sobre `bg-maiz-tint` (`#F8F2E4`) = **4.31:1** (`Layout.tsx` L155/L187, `HomePage.tsx` L363, `AudioButton.tsx` L307).
- **Estados deshabilitados:** `bg-maiz-deep` (`4.81:1`) y `bg-coral` (`5.17:1`) con `disabled:opacity-50` / `opacity-60` caen por debajo de AA (`JuegosPage.tsx` L1729, L1742, L1935, L1947, L2052, L2064; `SimuladorPage.tsx` L1261, L1282; `Cuerpo3DViewer.tsx` L872–916).
- **Bordes no textuales (< 3:1 WCAG 1.4.11):** `border-outline-warm` (`#D8CFC2`) sobre `bg-surface` (`#FAF7F2`) = **1.44:1**; `border-surface-container-high` (`#E5DED3`) sobre `bg-white` = **1.34:1**; `maiz` (`#C48B28`) sobre blanco = **2.97:1**.

### 3.3 Tipografía plana y clases inexistentes
- **`index.html` (L14–17) + `tailwind.config.js` (L63–84):** Solo `Plus Jakarta Sans` (en 4 roles) y `Nunito` (`body`), sin carácter editorial ni separación entre náhuat, español y fonética.
- **Tokens tipográficos inexistentes que caen a 16px:** `md:text-display-md` (`LaboratorioPage.tsx` L627, L768), `text-title-md` (`LaboratorioPage.tsx` L652, L669, L686, L791, L864, L1219, L1494; `SimuladorPage.tsx` L820, L845, L907, L1125, L1141, L1284, L1319), `text-body-sm` (`LaboratorioPage.tsx` L813, L1346) y `text-title-sm` (`SimuladorPage.tsx` L1242).

### 3.4 Geometría uniforme y falta de diferenciación de zonas
- **`tailwind.config.js` (L45–53):** Escala de radios inflada (`xl: 20px`, `2xl: 24px`). En toda la app dominan `rounded-xl` (139), `rounded-full` (109) y `rounded-2xl` (41), frente a `rounded-sm` (0) y `rounded-none` (0).
- Todas las vistas (glosario, laboratorio, simulador y lotería) comparten exactamente el mismo lienzo `bg-surface` y la misma tarjeta blanca `rounded-2xl shadow-card border-t-4`, borrando la frontera visual entre leer/consultar y jugar.
