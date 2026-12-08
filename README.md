<div align="center">

# Nawatahtol Pajapan

**Plataforma Web Interactiva para el Aprendizaje del Náhuat de Pajapan, Veracruz (Nivel I · AVELI)**

[![Demo en Netlify](https://img.shields.io/badge/Demo_en_vivo-Netlify-165B4B?style=for-the-badge&logo=netlify&logoColor=white)](https://nawatahtol-pajapan.netlify.app)
[![React 18](https://img.shields.io/badge/React-18.3-1E5B8C?style=for-the-badge&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-1E5B8C?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-6.2-C48B28?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-165B4B?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Three.js](https://img.shields.io/badge/Three.js-0.187-7C2238?style=for-the-badge&logo=threedotjs&logoColor=white)](https://threejs.org/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL_%2B_Storage-B84A32?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)

[Ver demostración en vivo (`nawatahtol-pajapan.netlify.app`)](https://nawatahtol-pajapan.netlify.app)

</div>

---

## Propósito Cultural y Marco Legal

**Nawatahtol Pajapan** es un entorno educativo interactivo diseñado para documentar, practicar y revitalizar la variante del náhuat hablada en **Pajapan, Veracruz**, dirigido a niñas, niños, jóvenes y personas adultas que cursan el **Nivel I** de la Academia Veracruzana de las Lenguas Indígenas (**AVELI**).

El proyecto se fundamenta en el reconocimiento jurídico y cultural de las lenguas originarias en México:

- **Artículo 2.° de la Constitución Política de los Estados Unidos Mexicanos:** reconoce la composición pluricultural de la nación y garantiza el derecho de los pueblos indígenas a preservar y enriquecer sus lenguas, conocimientos y todos los elementos que constituyan su cultura e identidad.
- **Artículo 4.° de la Ley General de Derechos Lingüísticos de los Pueblos Indígenas (LGDLPI):** establece que las lenguas indígenas son **lenguas nacionales** con la misma validez que el español en su territorio, localización y contexto (*«No son dialectos, son lenguas nacionales»*).
- **Diversidad lingüística:** México cuenta con **69 lenguas nacionales** (68 agrupaciones indígenas y el español), de las cuales **17 lenguas indígenas** se hablan en el estado de **Veracruz**.
- **Tres variantes del náhuat del sur de Veracruz:**
  - **Melaktahtol** (variante de Mecayapan y Tatahuicapan)
  - **Nawatahtol** (variante de **Pajapan**, objeto de esta plataforma)
  - **Nawatahtuh** (variante de Zaragoza, Cosoleacaque y Oteapan)

---

## Módulos de la Plataforma

| # | Módulo | Ruta | Contenido y Funcionalidades Clave |
| :-: | :--- | :--- | :--- |
| **01** | **Inicio e Identidad** | `/` | Portada editorial bilingüe, tarjeta interactiva de saludos de Pajapan con audio verificado, progreso por mundos y acceso directo a los 6 módulos. |
| **02** | **Alfabeto y Glosario** | `/alfabeto` | Explorador de las **19 grafías oficiales** de Pajapan con claves fonéticas (`G`, `H`, `X`, `TZ`), audios grabados y glosario buscable con **241 términos** filtrables por categoría. |
| **03** | **Cuerpo, Colores y Familia** | `/cuerpo-familia` | Atlas interactivo **2.5D** con 4 láminas ilustradas + **Visor 3D** del cuerpo humano (`Totagayoyo`), explorador y combinador de 13 colores (`Tatilwilmeh`) + animales, y cuadrícula filtrable de 24 términos de parentesco (`Tokninwan`). |
| **04** | **Laboratorio Gramatical** | `/laboratorio` | **Calculadora y Ábaco Vigesimal (0–400)** con desglose matemático paso a paso (`poal` + `wan` hasta `Se sonteh`), conjugador interactivo de posesivos, estados, oficios y negación, y generador de presentación personal. |
| **05** | **Juegos Didácticos** | `/juegos` | **Lotería de Pajapan 3×4** con **40 cartas ilustradas**, modo salón e impresión tamaño Carta de tableros y baraja recortable; **Memorama 3D ilustrado** con 6 temas y audio al emparejar; **Acertijos `¿Ak hin?`**; marcador personal local (`localStorage`) y **Top del grupo** (Supabase). |
| **06** | **Simulador «Un día en Pajapan»** | `/simulador` | Simulador conversacional en **4 escenas cotidianas** (`En el camino`, `En el aula`, `En la comunidad`, `En el mercado`) con **16 turnos**, guía fonética, audio y traducción opcional; **Buzón comunitario** para sugerir vocabulario con panel de revisión protegido para administrador. |

---

## Arquitectura del Sistema

```mermaid
flowchart LR
    subgraph Client["Frontend SPA (React 18 + TypeScript + Vite)"]
        UI["6 Módulos Educativos\nTailwind CSS + Animaciones"]
        Three["Visor Anatómico 3D\nThree.js (Code-Split)"]
        Local["Persistencia Local\nProgreso y Mis Puntajes"]
        Fallback["Datos de Respaldo\nModo Offline Resiliente"]
    end

    subgraph Cloud["Backend BaaS (Supabase)"]
        PG["PostgreSQL + RLS\nvocabulario, dialogos,\nacertijos, puntajes, sugerencias"]
        Storage["Supabase Storage\nAudios MP3 verificados"]
    end

    subgraph Edge["Hosting y Distribución"]
        Netlify["Netlify CDN\nSPA Redirects (netlify.toml)"]
    end

    UI <-->|"Consultas y envíos (@supabase/supabase-js)"| PG
    UI -->|"Streaming de pronunciación real"| Storage
    UI --- Three
    UI --- Local
    UI --- Fallback
    Client -->|"npm run build (tsc -b && vite build)"| Netlify
```

---

## Estructura del Proyecto

```text
nawatahtol-pajapan/
├── public/
│   └── illustrations/
│       ├── loteria/                 # 40 ilustraciones PNG para Lotería y Memorama
│       ├── cuerpo-*.png             # 4 láminas anatómicas 2.5D (general, rostro, mano, pie)
│       ├── escena-*.png             # 4 escenas del simulador conversacional
│       ├── mundo-*.png              # 6 ilustraciones de portada de módulos
│       └── hero-saludo.png          # Ilustración principal de bienvenida
├── src/
│   ├── components/
│   │   ├── AudioButton.tsx          # Reproductor de audios reales con soporte fonético
│   │   ├── Cuerpo3DViewer.tsx       # Visor anatómico 3D interactivo (Three.js)
│   │   ├── Layout.tsx               # Cabecera con píldora deslizante, menú móvil y footer
│   │   └── VictoryConfetti.tsx      # Celebración visual en Canvas (paleta veracruzana)
│   ├── context/
│   │   └── ProgressContext.tsx      # Seguimiento de mundos completados en localStorage
│   ├── data/
│   │   └── fallbackData.ts          # Vocabulario y configuración local de respaldo
│   ├── lib/
│   │   └── supabase.ts              # Cliente Supabase, consultas y fallback seguro
│   ├── pages/
│   │   ├── HomePage.tsx             # Módulo 01: Inicio e Identidad
│   │   ├── AlfabetoPage.tsx         # Módulo 02: Alfabeto y Glosario
│   │   ├── CuerpoFamiliaPage.tsx    # Módulo 03: Cuerpo 2.5D/3D, Colores y Familia
│   │   ├── LaboratorioPage.tsx      # Módulo 04: Calculadora Vigesimal y Gramática
│   │   ├── JuegosPage.tsx           # Módulo 05: Lotería, Memorama 3D y Acertijos
│   │   └── SimuladorPage.tsx        # Módulo 06: Simulador Cotidiano y Buzón Admin
│   ├── types/
│   │   └── nahuat.ts                # Interfaces TypeScript del dominio lingüístico
│   ├── App.tsx                      # Enrutador principal (React Router v7)
│   ├── index.css                    # Estilos base y micro-animaciones accesibles
│   └── main.tsx                     # Punto de entrada de la aplicación
├── .env.example                     # Plantilla de variables de entorno
├── .gitignore                       # Exclusiones de repositorio
├── netlify.toml                     # Configuración de build y redirecciones SPA
├── package.json                     # Dependencias y scripts
├── tailwind.config.js               # Paleta cultural veracruzana y escala tipográfica
└── tsconfig.json                    # Configuración estricta de TypeScript
```

---

## Stack Técnico

| Capa | Tecnología | Uso en el Proyecto |
| :--- | :--- | :--- |
| **Interfaz** | React 18 + TypeScript 5 | Arquitectura modular tipada con carga diferida (`lazy`/`Suspense`). |
| **Empaquetado** | Vite 6 | Desarrollo rápido con HMR y compilación optimizada para producción. |
| **Estilos** | Tailwind CSS 3 | Paleta editorial veracruzana (`selva`, `coral`, `maiz`, `bugambilia`, `mar`, `laguna`) y diseño responsivo. |
| **Gráficos 3D** | Three.js | Visor anatómico 3D interactivo para el módulo `Totagayoyo`. |
| **Enrutamiento** | React Router 7 | Navegación SPA entre los 6 módulos educativos. |
| **Backend y Storage** | Supabase | Base de datos PostgreSQL con políticas RLS para vocabulario, diálogos, puntajes comunitarios, buzón de sugerencias y audios MP3. |
| **Despliegue** | Netlify | Distribución estática con redirección SPA (`/* -> /index.html`). |

---

## Instalación Local y Despliegue en Netlify

### Requisitos previos

- **Node.js** 18 o superior
- **npm** 9 o superior

### 1. Clonar e instalar dependencias

```bash
git clone https://github.com/<tu-usuario>/nawatahtol-pajapan.git
cd nawatahtol-pajapan
npm install
```

### 2. Configurar variables de entorno

Copia el archivo de ejemplo `.env.example` a `.env` en la raíz del proyecto:

```bash
cp .env.example .env
```

Completa las credenciales públicas de tu proyecto en Supabase:

```env
VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
VITE_SUPABASE_ANON_KEY=tu-clave-publica-anon
```

> Nota: Si las variables no están configuradas, la plataforma sigue funcionando mediante su capa de datos locales de respaldo (`fallbackData.ts`) y almacenamiento en `localStorage`.

### 3. Ejecutar en desarrollo y compilar para producción

```bash
# Servidor local de desarrollo
npm run dev

# Verificación de tipos y compilación de producción
npm run build

# Vista previa local del bundle de producción
npm run preview
```

### 4. Despliegue en Netlify

El repositorio incluye [`netlify.toml`](./netlify.toml) preconfigurado con el comando de compilación, el directorio `dist` y las redirecciones SPA (`status = 200`).

1. Importa el repositorio de GitHub en **Netlify** (*Add new site > Import an existing project*).
2. Netlify detectará automáticamente `npm run build` y `dist` desde `netlify.toml`.
3. En **Site configuration > Environment variables**, agrega:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Ejecuta el despliegue y verifica la ruta publicada (por ejemplo, `https://nawatahtol-pajapan.netlify.app`).

---

## Créditos y Autoría

- **Desarrollo y diseño de la plataforma:** **Ángel Darío González Domínguez**
- **Curso base:** *Náhuat de Pajapan, Veracruz (Nivel I)*
- **Docente titular:** **Mtro. Félix Antonio Jáuregui**
- **Institución:** Academia Veracruzana de las Lenguas Indígenas (**AVELI**)
