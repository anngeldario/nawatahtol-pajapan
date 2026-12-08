import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { AudioButton } from '../components/AudioButton';
import { VictoryConfetti } from '../components/VictoryConfetti';
import { useProgress } from '../context/ProgressContext';
import { getDialogos, getPalabrasSugeridas, insertarPalabraSugerida } from '../lib/supabase';
import type { DialogoItem, DialogoOpcion, PalabraSugerida } from '../types/nahuat';

type EscenaSlug = 'camino' | 'aula' | 'comunidad' | 'mercado';
type BuzonView = 'closed' | 'form' | 'inbox';

interface EscenaMeta {
  slug: EscenaSlug;
  numero: string;
  tituloCorto: string;
  icon: string;
  contextoCultural: string;
}

const ESCENAS_META: EscenaMeta[] = [
  {
    slug: 'camino',
    numero: '01',
    tituloCorto: 'En el camino',
    icon: 'hiking',
    contextoCultural:
      'En Pajapan, saludar con respeto al cruzarse en la vereda fortalece el lazo comunitario desde el amanecer.',
  },
  {
    slug: 'aula',
    numero: '02',
    tituloCorto: 'En el aula',
    icon: 'school',
    contextoCultural:
      'El salón es un espacio de escucha activa donde estudiantes y tamachtiani practican juntos la lengua viva.',
  },
  {
    slug: 'comunidad',
    numero: '03',
    tituloCorto: 'En la comunidad',
    icon: 'holiday_village',
    contextoCultural:
      'Conversar frente a la plaza o en el patio familiar permite compartir noticias, nombres de lugares y afecto.',
  },
  {
    slug: 'mercado',
    numero: '04',
    tituloCorto: 'En el mercado',
    icon: 'storefront',
    contextoCultural:
      'En el mercado local se intercambian frutos de la tierra, maíz y palabras cotidianas llenas de cordialidad.',
  },
];

const CATEGORIAS_SUGERENCIA = [
  'saludos',
  'aula',
  'familia',
  'cuerpo',
  'mercado',
  'lugares',
  'estados',
  'oficios',
  'colores',
  'otra',
];

const COMPLETED_SCENES_KEY = 'nawatahtol_simulador_escenas_v1';
const ADMIN_SESSION_KEY = 'nawatahtol_buzon_admin_v1';
const ADMIN_ACCESS_KEY = 'pajapan2026';
const VALID_SCENES: EscenaSlug[] = ['camino', 'aula', 'comunidad', 'mercado'];

const ESCENA_IMAGENES: Record<EscenaSlug, { src: string; alt: string }> = {
  camino: {
    src: '/illustrations/escena-camino.png',
    alt: 'Ilustración de vereda al amanecer en Pajapan',
  },
  aula: {
    src: '/illustrations/escena-aula.png',
    alt: 'Ilustración de salón de clases comunitario',
  },
  comunidad: {
    src: '/illustrations/escena-comunidad.png',
    alt: 'Ilustración de plaza y casas de la comunidad de Pajapan',
  },
  mercado: {
    src: '/illustrations/escena-mercado.png',
    alt: 'Ilustración de puesto de mercado tradicional en Pajapan',
  },
};

const EXTRA_DISTRACTOR_BY_AUDIO: Record<string, DialogoOpcion> = {
  'simulador/camino_1.mp3': {
    nahuat: 'Niknegi se kiloh topoh.',
    espanol: 'Quiero un kilo de pescado.',
    correcta: false,
    pista: 'Esa frase se usa para comprar en el mercado, no para responder en el camino.',
  },
  'simulador/camino_2.mp3': {
    nahuat: 'Xigalagi, ximotali.',
    espanol: 'Pásale, siéntate.',
    correcta: false,
    pista: 'Aquí ya se están despidiendo para verse mañana (Mosta timottah).',
  },
  'simulador/aula_1.mp3': {
    nahuat: 'Mosta timottah, topih.',
    espanol: 'Mañana nos vemos, tía.',
    correcta: false,
    pista: 'La clase apenas comienza; pide al profesor que repita si no lo escuchas.',
  },
  'simulador/comunidad_1.mp3': {
    nahuat: '¡Anikgagi tamaxtiani!',
    espanol: '¡No lo escucho, profesor!',
    correcta: false,
    pista: 'Tu amigo te pregunta en qué parte de Pajapan queda tu casa.',
  },
  'simulador/mercado_1.mp3': {
    nahuat: '¿Te giihtosnegi "topoh"?',
    espanol: '¿Qué significa "topoh"?',
    correcta: false,
    pista: 'La vendedora te ofrece pescado asado a 80 pesos (nawi poal pesoh); haz tu pedido.',
  },
};

const FALLBACK_DISTRACTOR_BY_SCENE: Record<EscenaSlug, DialogoOpcion> = {
  camino: {
    nahuat: 'Niknegi se kiloh tomat.',
    espanol: 'Quiero un kilo de tomate.',
    correcta: false,
    pista: 'En el camino respondemos al saludo o despedida de nuestra vecina.',
  },
  aula: {
    nahuat: 'Nochan onok inak teopan.',
    espanol: 'Mi casa está al lado de la iglesia.',
    correcta: false,
    pista: 'Usa una frase propia de la conversación en el salón de clases.',
  },
  comunidad: {
    nahuat: 'Nawi poal pesoh kiloh.',
    espanol: 'Ochenta pesos el kilo.',
    correcta: false,
    pista: 'En esta escena compartes ubicación y datos de tu familia en Pajapan.',
  },
  mercado: {
    nahuat: 'Xigalagi, ximotali.',
    espanol: 'Pásale, siéntate.',
    correcta: false,
    pista: 'En el mercado estás preguntando precios o haciendo una compra.',
  },
};

const EXTRA_DIALOGOS_POR_ESCENA: Record<EscenaSlug, DialogoItem[]> = {
  camino: [
    {
      id: 101,
      escena_slug: 'camino',
      escena_titulo: 'En el camino (Saludos)',
      orden: 2,
      hablante: 'Vecina',
      nahuat: '¿Gen tonok?',
      fonetica: 'guen TO-nok',
      espanol: '¿Cómo estás?',
      audio_path: 'saludos/gen_tonok.mp3',
      opciones: [
        {
          nahuat: 'Niyegonok, tasohkamati. ¿Wan teh?',
          espanol: 'Estoy bien, gracias. ¿Y tú?',
          correcta: true,
          pista: '¡Muy bien! Niyegonok significa "estoy bien" y es la respuesta más cordial.',
        },
        {
          nahuat: 'Nochan onok inak teopan.',
          espanol: 'Mi casa está al lado de la iglesia.',
          correcta: false,
          pista: 'Te preguntó cómo estás (¿Gen tonok?), no dónde queda tu casa.',
        },
        {
          nahuat: '¡Ayamó xikpohpo, tamaxtiani!',
          espanol: '¡Todavía no lo borre, profesor!',
          correcta: false,
          pista: 'Esa frase es del aula; aquí estás saludando a tu vecina en el camino.',
        },
      ],
    },
    {
      id: 102,
      escena_slug: 'camino',
      escena_titulo: 'En el camino (Saludos)',
      orden: 3,
      hablante: 'Vecina',
      nahuat: 'Xigalagi, ximotali.',
      fonetica: 'shi-ga-LA-gui shi-mo-TA-li',
      espanol: 'Pásale, siéntate.',
      audio_path: 'saludos/xigalagi_ximotali.mp3',
      opciones: [
        {
          nahuat: 'Tasohkamati, topih. Nígahsan nonok se ratoh.',
          espanol: 'Gracias, tía. Aquí nomás me quedo un rato.',
          correcta: true,
          pista: '¡Excelente! Agradecer con tasohkamati y aceptar la hospitalidad muestra respeto.',
        },
        {
          nahuat: '¿Gex iga hon chagalin?',
          espanol: '¿Cuánto cuesta ese camarón?',
          correcta: false,
          pista: 'Tu vecina te invitó a pasar y sentarte (Xigalagi, ximotali), no estás comprando.',
        },
        {
          nahuat: '¿Gen moihtoa "canasta"?',
          espanol: '¿Cómo se dice "canasta"?',
          correcta: false,
          pista: 'Aquí conviene agradecer la invitación a pasar y sentarte.',
        },
      ],
    },
  ],
  aula: [
    {
      id: 201,
      escena_slug: 'aula',
      escena_titulo: 'En el aula (Frases de clase)',
      orden: 2,
      hablante: 'Mtro. Félix',
      nahuat: 'Axan ma timomaxtigan yankwik tahtol: "Chigiwit". ¿Ankipiah tatahtanil?',
      fonetica: 'A-shan ma ti-mo-mash-TI-gan YAN-kwik taj-TOL: chi-GUI-wit. an-ki-PI-aj ta-taj-TA-nil?',
      espanol: 'Ahora estudiemos una palabra nueva: "Chigiwit". ¿Tienen preguntas?',
      audio_path: null,
      opciones: [
        {
          nahuat: '¿Te giihtosnegi "chigiwit", tamaxtiani?',
          espanol: '¿Qué significa "chigiwit", profesor?',
          correcta: true,
          pista: '¡Muy bien! "¿Te giihtosnegi...?" sirve para preguntar el significado de una palabra.',
        },
        {
          nahuat: 'Neh nichantitok inak teopan.',
          espanol: 'Yo vivo al lado de la iglesia.',
          correcta: false,
          pista: 'Pregunta por el significado de la palabra nueva usando "¿Te giihtosnegi...?".',
        },
        {
          nahuat: 'Niknegi se kiloh chagalin.',
          espanol: 'Quiero un kilo de camarón.',
          correcta: false,
          pista: 'Estás en el aula aprendiendo vocabulario, no haciendo compras.',
        },
      ],
    },
    {
      id: 202,
      escena_slug: 'aula',
      escena_titulo: 'En el aula (Frases de clase)',
      orden: 3,
      hablante: 'Mtro. Félix',
      nahuat: '"Chigiwit" giihtosnegi "canasta". ¿Te okse tahtol annegih ankimatiskeh?',
      fonetica: 'chi-GUI-wit guij-tos-NE-gui canasta. te OK-se taj-TOL an-NE-guij an-ki-ma-TIS-kej?',
      espanol: '"Chigiwit" significa "canasta". ¿Qué otra palabra quieren saber?',
      audio_path: null,
      opciones: [
        {
          nahuat: '¿Gen moihtoa "escuela" iga nawatahtol?',
          espanol: '¿Cómo se dice "escuela" en náhuat?',
          correcta: true,
          pista: '¡Exacto! "¿Gen moihtoa...?" te permite preguntar cómo se dice cualquier palabra.',
        },
        {
          nahuat: 'Ehe, topih. Némiya nia.',
          espanol: 'Sí, tía. Ya me estoy yendo.',
          correcta: false,
          pista: 'El maestro te pregunta qué otra palabra te gustaría aprender en clase.',
        },
        {
          nahuat: 'Nawi poal pesoh kiloh.',
          espanol: 'Ochenta pesos el kilo.',
          correcta: false,
          pista: 'Usa "¿Gen moihtoa...?" para preguntar cómo se dice una palabra en náhuat.',
        },
      ],
    },
    {
      id: 203,
      escena_slug: 'aula',
      escena_titulo: 'En el aula (Frases de clase)',
      orden: 4,
      hablante: 'Mtro. Félix',
      nahuat: 'Moihtoa "tamaxtilgahli". Axan nikpohpos pizarron.',
      fonetica: 'moj-TO-a ta-mash-til-GAJ-li. A-shan nik-POJ-pos pizarron',
      espanol: 'Se dice "tamaxtilgahli". Ahora voy a borrar el pizarrón.',
      audio_path: null,
      opciones: [
        {
          nahuat: '¡Ayamó xikpohpo, tamaxtiani! Ayamó nitami nitahbiloa.',
          espanol: '¡Todavía no lo borre, profesor! Todavía no termino de escribir.',
          correcta: true,
          pista: '¡Excelente! "¡Ayamó xikpohpo, tamaxtiani!" es una frase muy útil en el aula.',
        },
        {
          nahuat: 'Xigalagi, ximotali.',
          espanol: 'Pásale, siéntate.',
          correcta: false,
          pista: 'El profesor está por borrar el pizarrón; pídele que espere un momento.',
        },
        {
          nahuat: 'Noyeláh onok nochan.',
          espanol: 'Mi abuela está en mi casa.',
          correcta: false,
          pista: 'Aún estás copiando del pizarrón; usa la frase para pedir que todavía no lo borre.',
        },
      ],
    },
  ],
  comunidad: [
    {
      id: 301,
      escena_slug: 'comunidad',
      escena_titulo: 'En la comunidad (Ubicación y familia)',
      orden: 2,
      hablante: 'Amigo',
      nahuat: '¿Wan gexka onok tegiwahgahli wan tamaxtilgahli?',
      fonetica: 'wan GUESH-ka O-nok te-gui-waj-GAJ-li wan ta-mash-til-GAJ-li?',
      espanol: '¿Y dónde quedan el palacio municipal y la escuela?',
      audio_path: null,
      opciones: [
        {
          nahuat: 'Tegiwahgahli onok ixpan teopan, wan tamaxtilgahli onok inak plaza.',
          espanol: 'El palacio municipal está enfrente de la iglesia, y la escuela está al lado de la plaza.',
          correcta: true,
          pista: '¡Muy bien! Usaste ixpan (enfrente de) e inak (al lado de) con los lugares de Pajapan.',
        },
        {
          nahuat: 'Neh niknamaga topoh tawatzal.',
          espanol: 'Yo vendo pescado asado.',
          correcta: false,
          pista: 'Aquí estás dando referencias de ubicación con ixpan (enfrente) o inak (al lado).',
        },
        {
          nahuat: '¿Te giihtosnegi "elot"?',
          espanol: '¿Qué significa "elote"?',
          correcta: false,
          pista: 'Tu amigo te pidió indicaciones sobre tegiwahgahli y tamaxtilgahli.',
        },
      ],
    },
    {
      id: 302,
      escena_slug: 'comunidad',
      escena_titulo: 'En la comunidad (Ubicación y familia)',
      orden: 3,
      hablante: 'Amigo',
      nahuat: '¿Agin iwan tichantitok mochan?',
      fonetica: 'A-guin I-wan ti-chan-TI-tok MO-chan?',
      espanol: '¿Con quién vives en tu casa?',
      audio_path: null,
      opciones: [
        {
          nahuat: 'Neh nichantitok iwan notahwéh wan noyeláh.',
          espanol: 'Yo vivo con mi abuelo y mi abuela.',
          correcta: true,
          pista: '¡Qué bien! Presentaste a tu familia usando notahwéh (mi abuelo) y noyeláh (mi abuela).',
        },
        {
          nahuat: '¿Gex iga hon taxkal?',
          espanol: '¿Cuánto cuesta esa tortilla?',
          correcta: false,
          pista: 'Te pregunta con quién vives en tu casa; responde mencionando a tu familia.',
        },
        {
          nahuat: '¡Ayamó xikpohpo, tamaxtiani!',
          espanol: '¡Todavía no lo borre, profesor!',
          correcta: false,
          pista: 'Esa frase es del aula; aquí estás presentando a tu familia en la comunidad.',
        },
      ],
    },
    {
      id: 303,
      escena_slug: 'comunidad',
      escena_titulo: 'En la comunidad (Ubicación y familia)',
      orden: 4,
      hablante: 'Amigo',
      nahuat: 'Mosta timottah.',
      fonetica: 'MOS-ta ti-MOT-taj',
      espanol: 'Mañana nos vemos.',
      audio_path: 'saludos/mosta_timottah.mp3',
      opciones: [
        {
          nahuat: 'Gena noknin, mosta timottah inak tamaxtilgahli.',
          espanol: 'Sí hermano, mañana nos vemos al lado de la escuela.',
          correcta: true,
          pista: '¡Excelente despedida comunitaria! Combinaste el saludo con un punto de encuentro.',
        },
        {
          nahuat: 'Nawi poal pesoh, tasohkamati.',
          espanol: 'Ochenta pesos, gracias.',
          correcta: false,
          pista: 'Tu amigo se está despidiendo hasta mañana (Mosta timottah).',
        },
        {
          nahuat: '¿Gen moihtoa "mar"?',
          espanol: '¿Cómo se dice "mar"?',
          correcta: false,
          pista: 'Responde a la despedida confirmando que se verán mañana.',
        },
      ],
    },
  ],
  mercado: [
    {
      id: 401,
      escena_slug: 'mercado',
      escena_titulo: 'En el mercado (Compras y precios)',
      orden: 2,
      hablante: 'Vendedora',
      nahuat: 'Nígah nikpia tomat wan taxkal. ¿Te okse tiknegi?',
      fonetica: 'NI-gaj nik-PI-a TO-mat wan TASH-kal. te OK-se tik-NE-gui?',
      espanol: 'Aquí tengo tomate y tortillas. ¿Qué más quieres?',
      audio_path: null,
      opciones: [
        {
          nahuat: '¿Gex iga hon tomat wan taxkal?',
          espanol: '¿Cuánto cuesta ese tomate y las tortillas?',
          correcta: true,
          pista: '¡Perfecto! "¿Gex iga hon...?" es la forma natural de preguntar el precio en el mercado.',
        },
        {
          nahuat: 'Notahwéh onok itepostah teopan.',
          espanol: 'Mi abuelo está detrás de la iglesia.',
          correcta: false,
          pista: 'La vendedora te ofrece tomat (tomate) y taxkal (tortilla); pregúntale el precio.',
        },
        {
          nahuat: '¡Anikgagi tamaxtiani!',
          espanol: '¡No lo escucho, profesor!',
          correcta: false,
          pista: 'Estás en el puesto del mercado preguntando cuánto cuestan los alimentos.',
        },
      ],
    },
    {
      id: 402,
      escena_slug: 'mercado',
      escena_titulo: 'En el mercado (Compras y precios)',
      orden: 3,
      hablante: 'Vendedora',
      nahuat: 'Sempoal pesoh. No nikpia chagalin wan tebisih taamanal.',
      fonetica: 'sem-PO-al PE-soj. no nik-PI-a cha-GA-lin wan te-BI-sij ta-a-MA-nal',
      espanol: 'Veinte pesos. También tengo camarón y cangrejo hervido.',
      audio_path: null,
      opciones: [
        {
          nahuat: 'Niknegi chagalin wan tebisih taamanal, ¡yekti!',
          espanol: 'Quiero camarón y cangrejo hervido, ¡qué rico!',
          correcta: true,
          pista: '¡Muy bien! Reconociste chagalin (camarón), tebisih (cangrejo) y taamanal (hervido).',
        },
        {
          nahuat: '¿Gen moihtoa "abuela"?',
          espanol: '¿Cómo se dice "abuela"?',
          correcta: false,
          pista: 'La vendedora te ofrece mariscos hervidos de la laguna; responde a su oferta.',
        },
        {
          nahuat: 'Nígahsan nonok, topih.',
          espanol: 'Aquí nomás estoy, tía.',
          correcta: false,
          pista: 'Aprovecha para pedir los mariscos (chagalin / tebisih taamanal).',
        },
      ],
    },
    {
      id: 403,
      escena_slug: 'mercado',
      escena_titulo: 'En el mercado (Compras y precios)',
      orden: 4,
      hablante: 'Vendedora',
      nahuat: 'Tasohkamati.',
      fonetica: 'ta-soj-ka-MA-ti',
      espanol: 'Gracias.',
      audio_path: 'saludos/tasohkamati.mp3',
      opciones: [
        {
          nahuat: 'Nígah onok motomin: makpal poal pesoh. Tasohkamati, mosta timottah.',
          espanol: 'Aquí está tu dinero: cien pesos. Gracias, mañana nos vemos.',
          correcta: true,
          pista: '¡Excelente cierre! Pagaste con tomin (dinero) usando makpal poal (100) y agradeciste.',
        },
        {
          nahuat: '¡Ayamó xikpohpo, tamaxtiani!',
          espanol: '¡Todavía no lo borre, profesor!',
          correcta: false,
          pista: 'Es momento de entregar el dinero (tomin) y agradecer tu compra.',
        },
        {
          nahuat: 'Nochan onok ixpan tegiwahgahli.',
          espanol: 'Mi casa está enfrente del palacio municipal.',
          correcta: false,
          pista: 'Aquí corresponde entregar el pago (tomin) y despedirte cordialmente.',
        },
      ],
    },
  ],
};

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function readCompletedScenes(): EscenaSlug[] {
  try {
    const raw = window.localStorage.getItem(COMPLETED_SCENES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((slug): slug is EscenaSlug =>
      typeof slug === 'string' && VALID_SCENES.includes(slug as EscenaSlug),
    );
  } catch {
    return [];
  }
}

function ensureThreeOptions(item: DialogoItem, slug: EscenaSlug): DialogoItem {
  if (item.opciones.length >= 3) return item;
  const candidate =
    (item.audio_path && EXTRA_DISTRACTOR_BY_AUDIO[item.audio_path]) ||
    FALLBACK_DISTRACTOR_BY_SCENE[slug];
  const exists = item.opciones.some((op) => op.nahuat === candidate.nahuat);
  if (exists) return item;
  return {
    ...item,
    opciones: [...item.opciones, candidate],
  };
}

function formatSuggestionDate(isoDate?: string): string {
  if (!isoDate) return '';
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return '';
  return new Intl.DateTimeFormat('es-MX', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
    .format(parsed)
    .replace(/\./g, '');
}

function readAdminSession(): boolean {
  try {
    return window.sessionStorage.getItem(ADMIN_SESSION_KEY) === 'true';
  } catch {
    return false;
  }
}

function EscenaIlustracion({
  slug,
  numero,
  titulo,
}: {
  slug: EscenaSlug;
  numero: string;
  titulo: string;
}) {
  const { src, alt } = ESCENA_IMAGENES[slug];
  return (
    <div className="relative w-full aspect-[16/10] max-h-56 overflow-hidden bg-[#FFFBF2] border-b border-[#E5DED3]">
      <img
        key={slug}
        src={src}
        alt={alt}
        className="w-full h-full object-cover animate-fade-slide-in"
      />
      <div className="absolute top-sm left-sm inline-flex items-center gap-xs px-sm py-0.5 rounded-full bg-white/95 text-[#16606E] border border-[#16606E]/25 shadow-sm font-label text-label-sm">
        <span>Escena {numero}</span>
        <span aria-hidden="true">·</span>
        <span>{titulo}</span>
      </div>
    </div>
  );
}

export function SimuladorPage() {
  const { markWorldVisited } = useProgress();
  const [dialogos, setDialogos] = useState<DialogoItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [activeScene, setActiveScene] = useState<EscenaSlug>('camino');
  const [turnIndex, setTurnIndex] = useState(0);
  const [showTranslation, setShowTranslation] = useState(false);
  const [selectedOption, setSelectedOption] = useState<DialogoOpcion | null>(null);
  const [selectionAttempt, setSelectionAttempt] = useState(0);
  const [completedScenes, setCompletedScenes] = useState<EscenaSlug[]>(() => readCompletedScenes());
  const [sceneFinished, setSceneFinished] = useState(false);
  const [celebrationCount, setCelebrationCount] = useState(0);
  const [shuffleSeed, setShuffleSeed] = useState(0);

  // Estado del buzón comunitario y control de administrador
  const [buzonView, setBuzonView] = useState<BuzonView>('closed');
  const [isAdmin, setIsAdmin] = useState<boolean>(() => readAdminSession());
  const [showAdminLogin, setShowAdminLogin] = useState(false);
  const [adminPasswordInput, setAdminPasswordInput] = useState('');
  const [adminError, setAdminError] = useState<string | null>(null);
  const [sugerencias, setSugerencias] = useState<PalabraSugerida[]>([]);
  const [loadingSugerencias, setLoadingSugerencias] = useState(false);
  const [sugerenciasLoaded, setSugerenciasLoaded] = useState(false);
  const [nahuatInput, setNahuatInput] = useState('');
  const [espanolInput, setEspanolInput] = useState('');
  const [categoriaInput, setCategoriaInput] = useState('saludos');
  const [notasInput, setNotasInput] = useState('');
  const [autorInput, setAutorInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  const loadSugerencias = useCallback(async (showSpinner = true) => {
    if (showSpinner) {
      setLoadingSugerencias(true);
    }
    try {
      const items = await getPalabrasSugeridas();
      setSugerencias(items);
      setSugerenciasLoaded(true);
    } finally {
      if (showSpinner) {
        setLoadingSugerencias(false);
      }
    }
  }, []);

  useEffect(() => {
    markWorldVisited('simulador');
    let mounted = true;
    getDialogos()
      .then((rows) => {
        if (mounted) {
          setDialogos(rows);
        }
      })
      .finally(() => {
        if (mounted) {
          setLoading(false);
        }
      });
    if (readAdminSession()) {
      getPalabrasSugeridas().then((items) => {
        if (mounted) {
          setSugerencias(items);
          setSugerenciasLoaded(true);
        }
      });
    }
    return () => {
      mounted = false;
    };
  }, [markWorldVisited]);

  useEffect(() => {
    try {
      window.localStorage.setItem(COMPLETED_SCENES_KEY, JSON.stringify(completedScenes));
    } catch {
      // Ignorar errores de cuota o modo privado
    }
  }, [completedScenes]);

  const groupedByScene = useMemo(() => {
    const groups: Record<EscenaSlug, DialogoItem[]> = {
      camino: [],
      aula: [],
      comunidad: [],
      mercado: [],
    };
    for (const item of dialogos) {
      const slug = item.escena_slug as EscenaSlug;
      if (slug in groups) {
        const normalizedOrder =
          slug === 'camino' && item.audio_path === 'simulador/camino_2.mp3'
            ? 4
            : item.orden;
        groups[slug].push(ensureThreeOptions({ ...item, orden: normalizedOrder }, slug));
      }
    }
    for (const slug of VALID_SCENES) {
      const existing = groups[slug];
      if (existing.length < 4) {
        const extras = EXTRA_DIALOGOS_POR_ESCENA[slug];
        for (const extra of extras) {
          if (existing.length >= 4) break;
          const alreadyExists = existing.some(
            (row) => row.nahuat.trim().toLowerCase() === extra.nahuat.trim().toLowerCase(),
          );
          if (!alreadyExists) {
            existing.push(extra);
          }
        }
      }
      groups[slug].sort((a, b) => a.orden - b.orden);
    }
    return groups;
  }, [dialogos]);

  const activeMeta = useMemo(
    () => ESCENAS_META.find((m) => m.slug === activeScene) ?? ESCENAS_META[0],
    [activeScene],
  );

  const sceneTurns = groupedByScene[activeScene];
  const currentTurn = sceneTurns[turnIndex];
  const shuffledOptions = useMemo(() => {
    if (!currentTurn) return [];
    return shuffleArray(currentTurn.opciones);
  }, [currentTurn, shuffleSeed]);
  const totalTurns = sceneTurns.length;
  const progressPercent = totalTurns > 0 ? Math.round(((turnIndex + 1) / totalTurns) * 100) : 0;

  const handleSelectScene = (slug: EscenaSlug) => {
    setActiveScene(slug);
    setTurnIndex(0);
    setShowTranslation(false);
    setSelectedOption(null);
    setSceneFinished(false);
    setShuffleSeed((prev) => prev + 1);
  };

  const handleSelectOption = (opcion: DialogoOpcion) => {
    setSelectedOption(opcion);
    setSelectionAttempt((prev) => prev + 1);
  };

  const handleAdvanceTurn = () => {
    if (!selectedOption?.correcta) return;
    if (turnIndex + 1 < totalTurns) {
      setTurnIndex((prev) => prev + 1);
      setSelectedOption(null);
      setShowTranslation(false);
    } else {
      setSceneFinished(true);
      setCelebrationCount((prev) => prev + 1);
      setCompletedScenes((prev) => (prev.includes(activeScene) ? prev : [...prev, activeScene]));
    }
  };

  const handleRepeatScene = () => {
    setTurnIndex(0);
    setSelectedOption(null);
    setShowTranslation(false);
    setSceneFinished(false);
    setShuffleSeed((prev) => prev + 1);
  };

  const activeSceneIdx = ESCENAS_META.findIndex((m) => m.slug === activeScene);
  const nextSceneMeta = activeSceneIdx >= 0 && activeSceneIdx + 1 < ESCENAS_META.length
    ? ESCENAS_META[activeSceneIdx + 1]
    : null;

  const handleSubmitSuggestion = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    const nahuat = nahuatInput.trim();
    const espanol = espanolInput.trim();

    if (!nahuat || !espanol) {
      setFormError('Por favor escribe la palabra en náhuat y su significado en español.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await insertarPalabraSugerida({
        nahuat,
        espanol,
        categoria: categoriaInput,
        notas: notasInput.trim() || null,
        autor: autorInput.trim() || null,
      });

      if (result.ok) {
        setNahuatInput('');
        setEspanolInput('');
        setNotasInput('');
        setAutorInput('');
        if (isAdmin) {
          await loadSugerencias(false);
        }
        setFormSuccess(
          result.offline
            ? 'Palabra guardada localmente en este dispositivo (sin conexión con Supabase en este momento).'
            : 'Palabra enviada y guardada en la base comunitaria de Supabase.',
        );
      } else {
        setFormError(result.error ?? 'No se pudo guardar la sugerencia.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleBuzonView = (target: 'form' | 'inbox') => {
    if (target === 'inbox' && !isAdmin) {
      setShowAdminLogin(true);
      setAdminError(null);
      return;
    }
    if (buzonView === target) {
      setBuzonView('closed');
      return;
    }
    setBuzonView(target);
    if (target === 'form') {
      setShowAdminLogin(false);
    }
    if (target === 'inbox') {
      void loadSugerencias(true);
    }
  };

  const handleToggleAdminLogin = () => {
    setShowAdminLogin((prev) => !prev);
    setAdminError(null);
    setAdminPasswordInput('');
  };

  const handleAdminLoginSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (adminPasswordInput.trim() === ADMIN_ACCESS_KEY) {
      try {
        window.sessionStorage.setItem(ADMIN_SESSION_KEY, 'true');
      } catch {
        // Ignorar errores de almacenamiento
      }
      setIsAdmin(true);
      setShowAdminLogin(false);
      setAdminPasswordInput('');
      setAdminError(null);
      setBuzonView('inbox');
      void loadSugerencias(true);
    } else {
      setAdminError('Clave incorrecta. Verifica tus credenciales de administrador.');
    }
  };

  const handleAdminLogout = () => {
    try {
      window.sessionStorage.removeItem(ADMIN_SESSION_KEY);
    } catch {
      // Ignorar errores de almacenamiento
    }
    setIsAdmin(false);
    setShowAdminLogin(false);
    setAdminPasswordInput('');
    setAdminError(null);
    setSugerencias([]);
    setSugerenciasLoaded(false);
    setBuzonView((prev) => (prev === 'inbox' ? 'closed' : prev));
  };

  return (
    <main className="max-w-7xl mx-auto px-md md:px-xl py-lg flex flex-col gap-lg">
      <VictoryConfetti active={sceneFinished} triggerKey={celebrationCount} />
      <section className="rounded-2xl bg-white border border-surface-container-high border-t-4 border-t-laguna shadow-card p-md md:p-lg flex flex-col gap-md">
        <div className="flex flex-wrap items-center gap-sm">
          <span className="px-md py-xs rounded-full bg-laguna-tint text-laguna-text border border-laguna/30 font-label text-label-sm">
            Módulo 06 · Simulador cotidiano
          </span>
          <h1 className="font-display text-headline-lg-mobile md:text-headline-lg text-laguna-text">
            Un día en Pajapan
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-xs sm:gap-sm" role="tablist" aria-label="Escenas de Pajapan">
          {ESCENAS_META.map((escena) => {
            const isActive = escena.slug === activeScene;
            const isDone = completedScenes.includes(escena.slug);
            return (
              <button
                key={escena.slug}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleSelectScene(escena.slug)}
                className={`inline-flex items-center gap-xs px-md py-xs rounded-full border font-label text-label-sm sm:text-label-md transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-laguna-deep text-white border-laguna-deep shadow-sm'
                    : 'bg-surface text-laguna-text border-surface-container-high hover:bg-laguna-tint hover:border-laguna/40'
                }`}
              >
                <span>
                  {escena.numero} {escena.tituloCorto}
                </span>
                {isDone && (
                  <span
                    className={`material-symbols-rounded text-title-md animate-chip-pop ${
                      isActive ? 'text-maiz' : 'text-selva'
                    }`}
                    aria-label="Escena completada"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                  >
                    check_circle
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      <section className="rounded-2xl bg-white border border-surface-container-high shadow-card p-md md:p-lg flex flex-col gap-md">
        {loading ? (
          <p className="font-body text-body-md text-on-surface-muted py-lg text-center">
            Cargando diálogos de Pajapan...
          </p>
        ) : sceneFinished ? (
          <div className="rounded-2xl bg-surface border border-selva/35 border-t-4 border-t-selva p-md md:p-lg flex flex-col gap-md animate-victory-card">
            <div className="flex flex-col gap-xs">
              <div className="flex items-center gap-sm text-selva-text">
                <span
                  className="material-symbols-rounded text-headline-lg"
                  aria-hidden="true"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                >
                  task_alt
                </span>
                <h2 className="font-display text-headline-md text-selva-text">
                  Escena completada: {activeMeta.tituloCorto}
                </h2>
              </div>
              <p className="font-body text-body-md text-on-surface-muted">
                Completaste los {totalTurns} turnos de conversación en náhuat de esta escena.
              </p>
            </div>

            <div className="rounded-xl bg-white border border-surface-container-high p-md flex flex-col gap-sm">
              <div className="flex items-center gap-xs text-selva-text">
                <span className="material-symbols-rounded text-title-lg" aria-hidden="true">
                  menu_book
                </span>
                <h3 className="font-headline text-title-lg">
                  Frases aprendidas en esta escena
                </h3>
              </div>
              <ul className="grid grid-cols-1 md:grid-cols-2 gap-sm">
                {sceneTurns.map((turn, idx) => {
                  const correctReply = turn.opciones.find((op) => op.correcta);
                  return (
                    <li
                      key={`${turn.escena_slug}-${turn.id}-${idx}`}
                      className="rounded-xl bg-surface border border-surface-container-high p-sm md:p-md flex flex-col gap-xs"
                    >
                      <div className="flex items-start justify-between gap-sm">
                        <div className="flex flex-col gap-xs min-w-0">
                          <span className="font-label text-label-sm text-laguna-text">
                            Turno {idx + 1} · {turn.hablante}
                          </span>
                          <p className="font-headline text-title-md text-on-surface">
                            {turn.nahuat}
                          </p>
                          {turn.fonetica && (
                            <span className="self-start inline-flex items-center gap-xs px-sm py-0.5 rounded-full bg-maiz-tint text-maiz-text border border-maiz/35 font-label text-label-sm">
                              {turn.fonetica}
                            </span>
                          )}
                          <p className="font-body text-body-md text-on-surface-muted">
                            {turn.espanol}
                          </p>
                        </div>
                        <AudioButton
                          audioPath={turn.audio_path}
                          phonetic={turn.fonetica}
                          label={`Escuchar frase aprendida: ${turn.nahuat}`}
                          size="sm"
                          variant="maiz"
                        />
                      </div>
                      {correctReply && (
                        <div className="pt-xs border-t border-surface-container-high flex flex-col gap-0.5">
                          <p className="font-label text-label-sm text-selva-text">
                            Tu respuesta: {correctReply.nahuat}
                          </p>
                          <p className="font-body text-label-sm text-on-surface-muted">
                            {correctReply.espanol}
                          </p>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="flex flex-wrap items-center gap-sm pt-xs">
              <button
                type="button"
                onClick={handleRepeatScene}
                className="inline-flex items-center gap-xs px-lg py-sm rounded-xl bg-white text-selva-text border border-selva/50 hover:bg-selva-tint font-label text-label-md transition-colors cursor-pointer"
              >
                <span className="material-symbols-rounded text-title-lg" aria-hidden="true">
                  replay
                </span>
                <span>Repetir escena</span>
              </button>
              {nextSceneMeta && (
                <button
                  type="button"
                  onClick={() => handleSelectScene(nextSceneMeta.slug)}
                  className="inline-flex items-center gap-xs px-lg py-sm rounded-xl bg-laguna-deep text-white border border-laguna-deep hover:bg-laguna-text font-label text-label-md transition-colors cursor-pointer"
                >
                  <span>Siguiente: {nextSceneMeta.tituloCorto}</span>
                  <span className="material-symbols-rounded text-title-lg" aria-hidden="true">
                    arrow_forward
                  </span>
                </button>
              )}
            </div>
          </div>
        ) : currentTurn ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-md items-stretch">
            {/* Columna izquierda: tarjeta vertical cálida con ilustración + frase del hablante */}
            <article className="lg:col-span-5 rounded-2xl bg-white text-on-surface border border-[#E5DED3] overflow-hidden shadow-card flex flex-col">
              <div className="h-1 w-full bg-[#16606E] shrink-0" aria-hidden="true" />
              <EscenaIlustracion
                slug={activeMeta.slug}
                numero={activeMeta.numero}
                titulo={activeMeta.tituloCorto}
              />

              <div className="p-md md:p-lg flex-1 flex flex-col justify-between gap-md bg-gradient-to-b from-white to-[#FFFBF2]">
                <div
                  key={`${activeScene}-${turnIndex}`}
                  className="flex flex-col gap-sm animate-fade-slide-in"
                >
                  <div className="flex flex-wrap items-center justify-between gap-sm">
                    <span className="px-md py-0.5 rounded-full bg-[#FFFBF2] text-[#16606E] border border-[#16606E]/25 font-label text-label-sm">
                      {currentTurn.hablante}
                    </span>
                    <div className="flex items-center gap-xs sm:gap-sm">
                      <button
                        type="button"
                        onClick={() => setShowTranslation((prev) => !prev)}
                        className="px-md py-xs rounded-full bg-maiz-tint text-maiz-text border border-maiz/35 font-label text-label-sm hover:bg-maiz/20 transition-colors cursor-pointer"
                      >
                        {showTranslation ? 'Ocultar traducción' : 'Mostrar traducción'}
                      </button>
                      <AudioButton
                        audioPath={currentTurn.audio_path}
                        phonetic={currentTurn.fonetica}
                        label={`Escuchar frase de ${currentTurn.hablante}`}
                        size="sm"
                        variant="maiz"
                      />
                    </div>
                  </div>

                  <p className="font-display text-title-lg sm:text-headline-md text-on-surface leading-snug pt-xs">
                    {currentTurn.nahuat}
                  </p>

                  {currentTurn.fonetica && (
                    <span className="self-start inline-flex items-center gap-xs px-sm py-0.5 rounded-full bg-maiz-tint text-maiz-text border border-maiz/35 font-label text-label-sm">
                      <span className="material-symbols-rounded text-label-lg" aria-hidden="true">
                        record_voice_over
                      </span>
                      <span>{currentTurn.fonetica}</span>
                    </span>
                  )}

                  {showTranslation && (
                    <p className="font-body text-body-md text-on-surface bg-[#FFFBF2] rounded-xl px-md py-xs border border-[#E5DED3] animate-fade-slide-in">
                      {currentTurn.espanol}
                    </p>
                  )}
                </div>

                <div className="pt-sm border-t border-[#E5DED3] flex items-start gap-xs text-on-surface-muted">
                  <span
                    className="material-symbols-rounded text-title-md text-[#16606E] shrink-0 mt-0.5"
                    aria-hidden="true"
                  >
                    {activeMeta.icon}
                  </span>
                  <p className="font-body text-label-sm leading-snug">
                    {activeMeta.contextoCultural}
                  </p>
                </div>
              </div>
            </article>

            {/* Columna derecha: progreso del diálogo + 3 opciones de respuesta + retroalimentación */}
            <div className="lg:col-span-7 rounded-2xl bg-surface border border-surface-container-high p-md md:p-lg flex flex-col justify-between gap-md">
              <div className="flex flex-col gap-md">
                <div className="rounded-xl bg-white border border-surface-container-high px-md py-sm flex items-center justify-between gap-md">
                  <span className="font-label text-label-sm sm:text-label-md text-laguna-text shrink-0">
                    Progreso del diálogo
                  </span>
                  <div className="flex-1 h-2.5 rounded-full bg-surface-container-high overflow-hidden">
                    <div
                      className="h-full rounded-full bg-laguna transition-all duration-card-lift"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                  <span className="font-label text-label-sm sm:text-label-md text-laguna-text tabular-nums shrink-0">
                    {turnIndex + 1}/{totalTurns}
                  </span>
                </div>

                <div
                  key={`${activeScene}-${turnIndex}-options`}
                  className="flex flex-col gap-sm animate-fade-up"
                >
                  <span className="font-label text-label-sm sm:text-label-md text-on-surface-muted">
                    Elige tu respuesta en náhuat:
                  </span>
                  <div className="flex flex-col gap-sm">
                    {shuffledOptions.map((opcion) => {
                      const isSelected = selectedOption?.nahuat === opcion.nahuat;
                      return (
                        <button
                          key={`${opcion.nahuat}-${isSelected ? selectionAttempt : 0}`}
                          type="button"
                          onClick={() => handleSelectOption(opcion)}
                          className={`w-full text-left px-md py-md rounded-xl border font-title text-body-md sm:text-body-lg transition-all duration-150 flex items-center justify-between gap-sm cursor-pointer ${
                            isSelected
                              ? opcion.correcta
                                ? 'bg-selva-tint text-selva-text border-selva shadow-sm scale-[1.01] animate-correct-pulse'
                                : 'bg-coral-tint text-coral-text border-coral shadow-sm animate-shake'
                              : 'bg-white text-on-surface border-surface-container-high hover:bg-laguna-tint/60 hover:border-laguna/50 hover:-translate-y-0.5'
                          }`}
                        >
                          <span>{opcion.nahuat}</span>
                          {isSelected && (
                            <span
                              className={`material-symbols-rounded text-title-lg shrink-0 animate-chip-pop ${
                                opcion.correcta ? 'text-selva-deep' : 'text-coral-deep'
                              }`}
                              aria-hidden="true"
                              style={{ fontVariationSettings: "'FILL' 1" }}
                            >
                              {opcion.correcta ? 'check_circle' : 'cancel'}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {selectedOption && (
                <div
                  key={selectedOption.nahuat}
                  role="status"
                  className={`rounded-xl p-md border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-sm animate-scale-in ${
                    selectedOption.correcta
                      ? 'bg-selva-tint text-selva-text border-selva/50'
                      : 'bg-coral-tint text-coral-text border-coral/50'
                  }`}
                >
                  <div className="flex flex-col gap-0.5">
                    <p className="font-label text-label-md">
                      Traducción:{' '}
                      <span className="font-body font-normal">{selectedOption.espanol}</span>
                    </p>
                    <p className="font-body text-body-md font-bold">{selectedOption.pista}</p>
                  </div>
                  {selectedOption.correcta && (
                    <button
                      type="button"
                      onClick={handleAdvanceTurn}
                      className="self-end sm:self-center shrink-0 inline-flex items-center gap-xs px-md py-sm rounded-xl bg-selva-deep text-white border border-selva-deep hover:bg-selva-text font-label text-label-md transition-colors cursor-pointer"
                    >
                      <span>
                        {turnIndex + 1 < totalTurns ? 'Siguiente turno' : 'Finalizar escena'}
                      </span>
                      <span className="material-symbols-rounded text-title-lg" aria-hidden="true">
                        arrow_forward
                      </span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        ) : (
          <p className="font-body text-body-md text-on-surface-muted py-lg text-center">
            No hay diálogos disponibles para esta escena.
          </p>
        )}
      </section>

      <section className="rounded-2xl bg-white border border-surface-container-high border-t-4 border-t-laguna shadow-card p-md md:p-lg flex flex-col gap-md">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-md">
          <div className="flex items-start gap-sm min-w-0">
            <span
              className="material-symbols-rounded text-headline-md text-laguna-deep shrink-0 mt-0.5"
              aria-hidden="true"
            >
              mail
            </span>
            <div className="flex flex-col gap-0.5 min-w-0">
              <h2 className="font-display text-title-lg md:text-headline-md text-on-surface">
                Buzón comunitario
              </h2>
              <p className="font-body text-body-md text-on-surface-muted">
                Comparte palabras o expresiones de Pajapan para enriquecer el vocabulario comunitario.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-sm shrink-0">
            <button
              type="button"
              onClick={() => handleToggleBuzonView('form')}
              aria-expanded={buzonView === 'form'}
              className={`inline-flex items-center gap-xs px-md py-sm rounded-xl border font-label text-label-md transition-colors cursor-pointer ${
                buzonView === 'form'
                  ? 'bg-laguna-deep text-white border-laguna-deep shadow-sm'
                  : 'bg-surface text-laguna-text border-outline-warm hover:bg-laguna-tint hover:border-laguna/50'
              }`}
            >
              <span className="material-symbols-rounded text-title-md" aria-hidden="true">
                edit_note
              </span>
              <span>Sugerir una palabra</span>
            </button>

            {isAdmin ? (
              <>
                <button
                  type="button"
                  onClick={() => handleToggleBuzonView('inbox')}
                  aria-expanded={buzonView === 'inbox'}
                  className={`inline-flex items-center gap-xs px-md py-sm rounded-xl border font-label text-label-md transition-colors cursor-pointer ${
                    buzonView === 'inbox'
                      ? 'bg-maiz-deep text-white border-maiz-deep shadow-sm'
                      : 'bg-surface text-on-surface border-outline-warm hover:bg-maiz-tint hover:border-maiz/50'
                  }`}
                >
                  <span className="material-symbols-rounded text-title-md" aria-hidden="true">
                    inbox
                  </span>
                  <span>
                    Ver mensajes recibidos
                    {sugerenciasLoaded ? ` (${sugerencias.length})` : ''}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleAdminLogout}
                  className="inline-flex items-center gap-xs px-sm py-sm rounded-xl border border-surface-container-high bg-surface text-on-surface-muted hover:text-coral-text hover:bg-coral-tint hover:border-coral/40 font-label text-label-sm transition-colors cursor-pointer"
                  title="Cerrar sesión de administrador"
                >
                  <span className="material-symbols-rounded text-title-md" aria-hidden="true">
                    lock_open
                  </span>
                  <span>Cerrar sesión</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={handleToggleAdminLogin}
                aria-expanded={showAdminLogin}
                className={`inline-flex items-center gap-xs px-sm py-sm rounded-xl border font-label text-label-sm transition-colors cursor-pointer ${
                  showAdminLogin
                    ? 'bg-surface-container-high text-on-surface border-outline-warm'
                    : 'bg-surface text-on-surface-muted border-surface-container-high hover:text-laguna-text hover:border-outline-warm'
                }`}
                title="Acceso para administración del buzón"
              >
                <span className="material-symbols-rounded text-title-md" aria-hidden="true">
                  lock
                </span>
                <span>Admin</span>
              </button>
            )}
          </div>
        </div>

        {!isAdmin && showAdminLogin && (
          <form
            onSubmit={handleAdminLoginSubmit}
            className="pt-md border-t border-surface-container-high flex flex-col gap-sm animate-fade-up"
          >
            <div className="flex flex-col sm:flex-row sm:items-end gap-sm">
              <label className="flex-1 flex flex-col gap-xs max-w-sm">
                <span className="font-label text-label-sm text-on-surface-muted">
                  Clave de administrador
                </span>
                <input
                  type="password"
                  value={adminPasswordInput}
                  onChange={(e) => {
                    setAdminPasswordInput(e.target.value);
                    if (adminError) setAdminError(null);
                  }}
                  placeholder="Ingresa la clave de acceso"
                  autoComplete="current-password"
                  className="px-md py-xs rounded-xl bg-surface border border-outline-warm font-body text-body-md text-on-surface focus:outline-none focus:border-laguna focus:ring-2 focus:ring-laguna/20 transition-colors"
                />
              </label>

              <div className="flex items-center gap-xs">
                <button
                  type="submit"
                  className="inline-flex items-center gap-xs px-md py-xs rounded-xl bg-laguna-deep text-white border border-laguna-deep hover:bg-laguna-text font-label text-label-sm transition-colors cursor-pointer"
                >
                  <span className="material-symbols-rounded text-title-md" aria-hidden="true">
                    lock_open
                  </span>
                  <span>Ingresar</span>
                </button>
                <button
                  type="button"
                  onClick={handleToggleAdminLogin}
                  className="px-md py-xs rounded-xl bg-surface text-on-surface-muted border border-outline-warm hover:bg-surface-container-high font-label text-label-sm transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
              </div>
            </div>

            {adminError && (
              <div
                role="alert"
                className="rounded-xl px-md py-xs bg-coral-tint text-coral-text border border-coral/50 font-body text-label-sm font-bold animate-scale-in"
              >
                {adminError}
              </div>
            )}
          </form>
        )}

        {buzonView === 'form' && (
          <form
            onSubmit={handleSubmitSuggestion}
            className="pt-md border-t border-surface-container-high grid grid-cols-1 md:grid-cols-2 gap-md animate-fade-up"
          >
            <label className="flex flex-col gap-xs">
              <span className="font-label text-label-md text-on-surface">
                Palabra o frase en náhuat *
              </span>
              <input
                type="text"
                value={nahuatInput}
                onChange={(e) => setNahuatInput(e.target.value)}
                placeholder="Ej. Tasohkamati"
                className="px-md py-sm rounded-xl bg-surface border border-outline-warm font-body text-body-md text-on-surface focus:outline-none focus:border-laguna focus:ring-2 focus:ring-laguna/20 transition-colors"
              />
            </label>

            <label className="flex flex-col gap-xs">
              <span className="font-label text-label-md text-on-surface">
                Significado en español *
              </span>
              <input
                type="text"
                value={espanolInput}
                onChange={(e) => setEspanolInput(e.target.value)}
                placeholder="Ej. Gracias"
                className="px-md py-sm rounded-xl bg-surface border border-outline-warm font-body text-body-md text-on-surface focus:outline-none focus:border-laguna focus:ring-2 focus:ring-laguna/20 transition-colors"
              />
            </label>

            <label className="flex flex-col gap-xs">
              <span className="font-label text-label-md text-on-surface">Categoría</span>
              <select
                value={categoriaInput}
                onChange={(e) => setCategoriaInput(e.target.value)}
                className="px-md py-sm rounded-xl bg-surface border border-outline-warm font-body text-body-md text-on-surface focus:outline-none focus:border-laguna focus:ring-2 focus:ring-laguna/20 transition-colors"
              >
                {CATEGORIAS_SUGERENCIA.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-xs">
              <span className="font-label text-label-md text-on-surface">Tu nombre (opcional)</span>
              <input
                type="text"
                value={autorInput}
                onChange={(e) => setAutorInput(e.target.value)}
                placeholder="Ej. Estudiante de Pajapan"
                className="px-md py-sm rounded-xl bg-surface border border-outline-warm font-body text-body-md text-on-surface focus:outline-none focus:border-laguna focus:ring-2 focus:ring-laguna/20 transition-colors"
              />
            </label>

            <label className="flex flex-col gap-xs md:col-span-2">
              <span className="font-label text-label-md text-on-surface">
                Notas de uso o contexto (opcional)
              </span>
              <textarea
                rows={2}
                value={notasInput}
                onChange={(e) => setNotasInput(e.target.value)}
                placeholder="Ejemplo de cómo se usa en la comunidad..."
                className="px-md py-sm rounded-xl bg-surface border border-outline-warm font-body text-body-md text-on-surface focus:outline-none focus:border-laguna focus:ring-2 focus:ring-laguna/20 transition-colors"
              />
            </label>

            {formError && (
              <div
                role="alert"
                className="md:col-span-2 rounded-xl p-md bg-coral-tint text-coral-text border border-coral/50 font-body text-body-md font-bold animate-scale-in"
              >
                {formError}
              </div>
            )}

            {formSuccess && (
              <div
                role="status"
                className="md:col-span-2 rounded-xl p-md bg-selva-tint text-selva-text border border-selva/50 flex flex-wrap items-center justify-between gap-sm animate-scale-in"
              >
                <span className="font-body text-body-md font-bold">{formSuccess}</span>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => handleToggleBuzonView('inbox')}
                    className="inline-flex items-center gap-xs px-md py-xs rounded-lg bg-selva-deep text-white font-label text-label-sm hover:bg-selva-text transition-colors cursor-pointer"
                  >
                    <span className="material-symbols-rounded text-title-sm" aria-hidden="true">
                      inbox
                    </span>
                    <span>Ver mensajes recibidos</span>
                  </button>
                )}
              </div>
            )}

            <div className="md:col-span-2 flex justify-end gap-sm">
              <button
                type="button"
                onClick={() => setBuzonView('closed')}
                className="px-md py-sm rounded-xl bg-surface text-on-surface-muted border border-outline-warm hover:bg-surface-container-high font-label text-label-md transition-colors cursor-pointer"
              >
                Cerrar
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-xs px-xl py-sm rounded-xl bg-laguna-deep text-white border border-laguna-deep hover:bg-laguna-text font-label text-label-md transition-colors disabled:opacity-60 cursor-pointer"
              >
                <span className="material-symbols-rounded text-title-lg" aria-hidden="true">
                  send
                </span>
                <span>{submitting ? 'Enviando...' : 'Enviar sugerencia'}</span>
              </button>
            </div>
          </form>
        )}

        {isAdmin && buzonView === 'inbox' && (
          <div className="pt-md border-t border-surface-container-high flex flex-col gap-md animate-fade-up">
            <div className="flex flex-wrap items-center justify-between gap-sm">
              <div className="flex items-center gap-xs">
                <span className="px-sm py-0.5 rounded-full bg-maiz-tint text-maiz-text border border-maiz/35 font-label text-label-sm">
                  Modo administrador
                </span>
                <span className="font-label text-label-md text-on-surface-muted">
                  Aportes recibidos ({sugerencias.length})
                </span>
              </div>
              <div className="flex items-center gap-xs">
                <button
                  type="button"
                  onClick={() => void loadSugerencias(true)}
                  disabled={loadingSugerencias}
                  className="inline-flex items-center gap-xs px-md py-xs rounded-xl bg-surface text-laguna-text border border-outline-warm hover:bg-laguna-tint hover:border-laguna/50 font-label text-label-sm transition-colors disabled:opacity-60 cursor-pointer"
                >
                  <span className="material-symbols-rounded text-title-md" aria-hidden="true">
                    refresh
                  </span>
                  <span>{loadingSugerencias ? 'Actualizando...' : 'Actualizar'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleAdminLogout}
                  className="inline-flex items-center gap-xs px-md py-xs rounded-xl bg-surface text-coral-text border border-coral/40 hover:bg-coral-tint font-label text-label-sm transition-colors cursor-pointer"
                >
                  <span className="material-symbols-rounded text-title-md" aria-hidden="true">
                    logout
                  </span>
                  <span>Cerrar sesión</span>
                </button>
              </div>
            </div>

            {loadingSugerencias ? (
              <div className="rounded-xl bg-surface border border-surface-container-high p-lg text-center font-body text-body-md text-on-surface-muted">
                Cargando mensajes del buzón comunitario...
              </div>
            ) : sugerencias.length === 0 ? (
              <div className="rounded-xl bg-surface border border-surface-container-high p-lg flex flex-col sm:flex-row items-center justify-between gap-md">
                <p className="font-body text-body-md text-on-surface-muted">
                  Aún no hay mensajes registrados en el buzón comunitario.
                </p>
                <button
                  type="button"
                  onClick={() => setBuzonView('form')}
                  className="inline-flex items-center gap-xs px-md py-xs rounded-xl bg-laguna-deep text-white font-label text-label-sm hover:bg-laguna-text transition-colors cursor-pointer shrink-0"
                >
                  <span>Sugerir primera palabra</span>
                </button>
              </div>
            ) : (
              <ul className="grid grid-cols-1 md:grid-cols-2 gap-sm">
                {sugerencias.map((item) => {
                  const formattedDate = formatSuggestionDate(item.created_at);
                  return (
                    <li
                      key={`${item.id}-${item.nahuat}-${item.created_at}`}
                      className="rounded-xl bg-surface border border-surface-container-high p-md flex flex-col gap-xs"
                    >
                      <div className="flex items-start justify-between gap-sm">
                        <div className="min-w-0">
                          <p className="font-headline text-title-md font-bold text-on-surface break-words">
                            {item.nahuat}
                          </p>
                          <p className="font-body text-body-md text-on-surface-muted break-words">
                            {item.espanol}
                          </p>
                        </div>
                        {item.categoria && (
                          <span className="shrink-0 px-sm py-0.5 rounded-full bg-maiz-tint text-maiz-text border border-maiz/35 font-label text-label-sm">
                            {item.categoria}
                          </span>
                        )}
                      </div>

                      {item.notas && (
                        <p className="font-body text-label-sm text-on-surface-muted bg-white border border-surface-container-high rounded-lg px-sm py-xs">
                          {item.notas}
                        </p>
                      )}

                      <div className="pt-xs border-t border-surface-container-high flex items-center justify-between gap-sm font-label text-label-sm text-on-surface-muted">
                        <span>{item.autor?.trim() || 'Comunidad'}</span>
                        {formattedDate && <span>{formattedDate}</span>}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
      </section>
    </main>
  );
}
