import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { VocabularioItem } from '../types/nahuat';
import { AudioButton } from './AudioButton';

export interface Cuerpo3DViewerProps {
  cuerpoItems: VocabularioItem[];
  selectedWord: string;
  onSelectWord: (nahuat: string) => void;
}

interface Zone3DConfig {
  nahuat: string;
  label: string;
  fallbackSpanish: string;
  fallbackPhonetic: string;
}

const ZONES_3D: Zone3DConfig[] = [
  { nahuat: 'Totzontegon', label: 'Cabeza', fallbackSpanish: 'Cabeza', fallbackPhonetic: 'to-tson-te-gon' },
  { nahuat: 'Togex', label: 'Cuello', fallbackSpanish: 'Cuello', fallbackPhonetic: 'to-guesh' },
  { nahuat: 'Toahkol', label: 'Hombros', fallbackSpanish: 'Hombro', fallbackPhonetic: 'to-aj-kol' },
  { nahuat: 'Toelpan', label: 'Pecho', fallbackSpanish: 'Pecho', fallbackPhonetic: 'to-el-pan' },
  { nahuat: 'Tohti', label: 'Estómago', fallbackSpanish: 'Estómago', fallbackPhonetic: 'toj-ti' },
  { nahuat: 'Tomakpal', label: 'Brazos y manos', fallbackSpanish: 'Mano / palma', fallbackPhonetic: 'to-mak-pal' },
  { nahuat: 'Tometz', label: 'Piernas / muslos', fallbackSpanish: 'Pierna / muslo', fallbackPhonetic: 'to-mets' },
  { nahuat: 'Togospan', label: 'Rodillas', fallbackSpanish: 'Rodilla', fallbackPhonetic: 'to-gos-pan' },
  { nahuat: 'Tokxi', label: 'Pies', fallbackSpanish: 'Pie', fallbackPhonetic: 'tok-shi' },
];

const ZONE_3D_SET = new Set(ZONES_3D.map((z) => z.nahuat));

const COLOR_CREMA = '#FFFBF2';
const COLOR_CORAL = '#E85D3F';
const COLOR_MAIZ = '#F4B41A';
const COLOR_SELVA = '#0F8A65';
const COLOR_LAGUNA = '#0E7490';
const COLOR_BUGAMBILIA = '#C2255C';
const COLOR_PIEL = '#C9855A';
const COLOR_CABELLO = '#241C18';
const COLOR_TUNICA = '#FFFDF8';

const DEFAULT_CAMERA_POS = new THREE.Vector3(0, 1.55, 3.65);
const DEFAULT_TARGET = new THREE.Vector3(0, 1.18, 0);
const MIN_CAMERA_DIST = 2.0;
const MAX_CAMERA_DIST = 5.6;

function detectWebGLSupport(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    return Boolean(gl);
  } catch {
    return false;
  }
}

function createTunicEmbroideryTexture(variant: 'collar' | 'hem'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = COLOR_TUNICA;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle woven cotton texture
    ctx.strokeStyle = 'rgba(201, 133, 90, 0.08)';
    ctx.lineWidth = 1;
    for (let y = 0; y < 512; y += 8) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }

    const drawBand = (bandY: number, bandHeight: number) => {
      // Border lines
      ctx.fillStyle = COLOR_LAGUNA;
      ctx.fillRect(0, bandY, 512, 6);
      ctx.fillRect(0, bandY + bandHeight - 6, 512, 6);

      ctx.fillStyle = COLOR_MAIZ;
      ctx.fillRect(0, bandY + 8, 512, 4);
      ctx.fillRect(0, bandY + bandHeight - 12, 512, 4);

      // Repeating Veracruzano geometric diamond & floral motifs
      const step = 32;
      const midY = bandY + bandHeight / 2;
      for (let x = 0; x < 512; x += step) {
        const cx = x + step / 2;

        // Diamond in coral
        ctx.fillStyle = COLOR_CORAL;
        ctx.beginPath();
        ctx.moveTo(cx, midY - 14);
        ctx.lineTo(cx + 10, midY);
        ctx.lineTo(cx, midY + 14);
        ctx.lineTo(cx - 10, midY);
        ctx.closePath();
        ctx.fill();

        // Inner petal dot in maiz
        ctx.fillStyle = COLOR_MAIZ;
        ctx.beginPath();
        ctx.arc(cx, midY, 4, 0, Math.PI * 2);
        ctx.fill();

        // Side leaf accents in selva
        ctx.fillStyle = COLOR_SELVA;
        ctx.beginPath();
        ctx.arc(x, midY - 8, 3.5, 0, Math.PI * 2);
        ctx.arc(x, midY + 8, 3.5, 0, Math.PI * 2);
        ctx.fill();

        // Small bugambilia flower bud between diamonds
        ctx.fillStyle = COLOR_BUGAMBILIA;
        ctx.beginPath();
        ctx.arc(x, midY, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    if (variant === 'collar') {
      drawBand(28, 66);
      // Decorative vertical embroidered placket on chest front (centered around u=0.25/0.5)
      const placketX = 256;
      ctx.fillStyle = COLOR_SELVA;
      ctx.fillRect(placketX - 18, 94, 36, 96);
      ctx.fillStyle = COLOR_TUNICA;
      ctx.fillRect(placketX - 12, 98, 24, 86);
      for (let py = 112; py <= 172; py += 20) {
        ctx.fillStyle = COLOR_CORAL;
        ctx.beginPath();
        ctx.arc(placketX, py, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = COLOR_MAIZ;
        ctx.beginPath();
        ctx.arc(placketX, py, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Woven waist sash at top of lower tunic
      ctx.fillStyle = COLOR_CORAL;
      ctx.fillRect(0, 0, 512, 26);
      ctx.fillStyle = COLOR_MAIZ;
      for (let x = 8; x < 512; x += 24) {
        ctx.fillRect(x, 8, 12, 10);
      }
      // Hem embroidery band near bottom
      drawBand(404, 72);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.needsUpdate = true;
  return texture;
}

function createTapeteTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const cx = 256;
    const cy = 256;
    ctx.fillStyle = '#F7EFEA';
    ctx.fillRect(0, 0, 512, 512);

    const rings: { radius: number; color: string }[] = [
      { radius: 248, color: COLOR_LAGUNA },
      { radius: 224, color: COLOR_MAIZ },
      { radius: 196, color: COLOR_CORAL },
      { radius: 164, color: COLOR_SELVA },
      { radius: 132, color: '#FFF5E4' },
      { radius: 96, color: COLOR_MAIZ },
      { radius: 66, color: COLOR_CORAL },
      { radius: 38, color: COLOR_LAGUNA },
    ];

    rings.forEach((ring) => {
      ctx.fillStyle = ring.color;
      ctx.beginPath();
      ctx.arc(cx, cy, ring.radius, 0, Math.PI * 2);
      ctx.fill();
    });

    // Woven radial dashes for textile feel
    ctx.strokeStyle = 'rgba(255, 251, 242, 0.45)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 36; i += 1) {
      const angle = (i / 36) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(angle) * 136, cy + Math.sin(angle) * 136);
      ctx.lineTo(cx + Math.cos(angle) * 160, cy + Math.sin(angle) * 160);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(angle) * 200, cy + Math.sin(angle) * 200);
      ctx.lineTo(cx + Math.cos(angle) * 220, cy + Math.sin(angle) * 220);
      ctx.stroke();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

export function Cuerpo3DViewer({
  cuerpoItems,
  selectedWord,
  onSelectWord,
}: Cuerpo3DViewerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const onSelectWordRef = useRef(onSelectWord);
  const selectedZoneRef = useRef<string>(ZONE_3D_SET.has(selectedWord) ? selectedWord : '');
  const hoveredZoneRef = useRef<string | null>(null);
  const autoRotateRef = useRef<boolean>(true);

  const [webglAvailable, setWebglAvailable] = useState<boolean>(() => detectWebGLSupport());
  const [autoRotate, setAutoRotate] = useState<boolean>(true);
  const [hoveredZone, setHoveredZone] = useState<string | null>(null);

  useEffect(() => {
    onSelectWordRef.current = onSelectWord;
  }, [onSelectWord]);

  useEffect(() => {
    selectedZoneRef.current = ZONE_3D_SET.has(selectedWord) ? selectedWord : '';
  }, [selectedWord]);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
    if (controlsRef.current) {
      controlsRef.current.autoRotate = autoRotate;
    }
  }, [autoRotate]);

  const cuerpoByWord = useMemo(
    () => new Map<string, VocabularioItem>(cuerpoItems.map((item) => [item.nahuat, item])),
    [cuerpoItems],
  );

  const activeZoneConfig = useMemo(
    () => ZONES_3D.find((z) => z.nahuat === selectedWord) ?? null,
    [selectedWord],
  );

  const activeVocabItem = useMemo(() => {
    const direct = cuerpoByWord.get(selectedWord);
    if (direct) return direct;
    return cuerpoByWord.get('Totzontegon') ?? cuerpoItems[0] ?? null;
  }, [cuerpoByWord, cuerpoItems, selectedWord]);

  const hoveredConfig = useMemo(
    () => (hoveredZone ? ZONES_3D.find((z) => z.nahuat === hoveredZone) ?? null : null),
    [hoveredZone],
  );

  const handleZoom = useCallback((factor: number) => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;

    const offset = camera.position.clone().sub(controls.target);
    const currentDistance = offset.length();
    const nextDistance = THREE.MathUtils.clamp(
      currentDistance * factor,
      MIN_CAMERA_DIST,
      MAX_CAMERA_DIST,
    );
    offset.setLength(nextDistance);
    camera.position.copy(controls.target).add(offset);
    controls.update();
  }, []);

  const handleResetView = useCallback(() => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;

    camera.position.copy(DEFAULT_CAMERA_POS);
    controls.target.copy(DEFAULT_TARGET);
    controls.update();
  }, []);

  const handleToggleAutoRotate = useCallback(() => {
    setAutoRotate((prev) => !prev);
  }, []);

  useEffect(() => {
    if (!webglAvailable) return;
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    } catch {
      setWebglAvailable(false);
      return;
    }

    const width = Math.max(container.clientWidth, 280);
    const height = Math.max(container.clientHeight, 360);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    renderer.domElement.style.cursor = 'grab';

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(COLOR_CREMA);

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 40);
    camera.position.copy(DEFAULT_CAMERA_POS);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(DEFAULT_TARGET);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minDistance = MIN_CAMERA_DIST;
    controls.maxDistance = MAX_CAMERA_DIST;
    controls.minPolarAngle = Math.PI * 0.16;
    controls.maxPolarAngle = Math.PI * 0.56;
    controls.autoRotate = autoRotateRef.current;
    controls.autoRotateSpeed = 1.5;
    controls.update();
    controlsRef.current = controls;

    const handleControlStart = () => {
      if (autoRotateRef.current) {
        autoRotateRef.current = false;
        controls.autoRotate = false;
        setAutoRotate(false);
      }
    };
    controls.addEventListener('start', handleControlStart);

    // Warm Veracruzana lighting
    const hemiLight = new THREE.HemisphereLight(0xfff8e7, 0xd9bfa0, 1.1);
    hemiLight.position.set(0, 6, 0);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff2d6, 1.35);
    keyLight.position.set(3.2, 5.5, 4.2);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 16;
    keyLight.shadow.camera.left = -2.2;
    keyLight.shadow.camera.right = 2.2;
    keyLight.shadow.camera.top = 3.2;
    keyLight.shadow.camera.bottom = -1.2;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xf4b41a, 0.38);
    rimLight.position.set(-3.2, 3.0, -3.0);
    scene.add(rimLight);

    // Procedural textures
    const createdTextures: THREE.Texture[] = [];
    const tapeteTexture = createTapeteTexture();
    const collarTexture = createTunicEmbroideryTexture('collar');
    const hemTexture = createTunicEmbroideryTexture('hem');
    createdTextures.push(tapeteTexture, collarTexture, hemTexture);

    // Pedestal (woven Veracruzano rug)
    const pedestalGroup = new THREE.Group();
    scene.add(pedestalGroup);

    const pedestalBase = new THREE.Mesh(
      new THREE.CylinderGeometry(1.12, 1.2, 0.14, 48),
      new THREE.MeshStandardMaterial({ color: COLOR_LAGUNA, roughness: 0.78, metalness: 0.04 }),
    );
    pedestalBase.position.y = -0.07;
    pedestalBase.receiveShadow = true;
    pedestalGroup.add(pedestalBase);

    const tapeteTop = new THREE.Mesh(
      new THREE.CylinderGeometry(1.08, 1.08, 0.02, 48),
      new THREE.MeshStandardMaterial({ map: tapeteTexture, roughness: 0.85, metalness: 0.02 }),
    );
    tapeteTop.position.y = 0.01;
    tapeteTop.receiveShadow = true;
    pedestalGroup.add(tapeteTop);

    const ringSpecs: { radius: number; color: string }[] = [
      { radius: 1.09, color: COLOR_MAIZ },
      { radius: 0.92, color: COLOR_CORAL },
      { radius: 0.74, color: COLOR_SELVA },
      { radius: 0.54, color: COLOR_LAGUNA },
    ];
    ringSpecs.forEach((spec) => {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(spec.radius, 0.016, 12, 48),
        new THREE.MeshStandardMaterial({ color: spec.color, roughness: 0.6, metalness: 0.05 }),
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.022;
      ring.receiveShadow = true;
      pedestalGroup.add(ring);
    });

    // Character construction
    const characterGroup = new THREE.Group();
    scene.add(characterGroup);

    const upperBodyGroup = new THREE.Group();
    characterGroup.add(upperBodyGroup);

    const zoneMaterials = new Map<string, THREE.MeshStandardMaterial[]>();
    const clickableMeshes: THREE.Mesh[] = [];

    const registerZoneMesh = (
      mesh: THREE.Mesh,
      zoneName: string,
      material: THREE.MeshStandardMaterial,
    ) => {
      mesh.userData.zone = zoneName;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      clickableMeshes.push(mesh);
      const list = zoneMaterials.get(zoneName) ?? [];
      if (!list.includes(material)) {
        list.push(material);
        zoneMaterials.set(zoneName, list);
      }
      return mesh;
    };

    const makeSkinMat = () =>
      new THREE.MeshStandardMaterial({ color: COLOR_PIEL, roughness: 0.62, metalness: 0.02 });

    // 1. Totzontegon (Cabeza)
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.98, 0);
    upperBodyGroup.add(headGroup);

    const headSkinMat = makeSkinMat();
    const hairMat = new THREE.MeshStandardMaterial({
      color: COLOR_CABELLO,
      roughness: 0.72,
      metalness: 0.05,
    });

    const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.285, 32, 24), headSkinMat);
    headMesh.scale.set(1, 1.04, 0.96);
    headGroup.add(registerZoneMesh(headMesh, 'Totzontegon', headSkinMat));

    // Ears
    const leftEar = new THREE.Mesh(new THREE.SphereGeometry(0.058, 16, 16), headSkinMat);
    leftEar.position.set(-0.275, -0.01, -0.01);
    leftEar.scale.set(0.6, 1.0, 0.7);
    headGroup.add(registerZoneMesh(leftEar, 'Totzontegon', headSkinMat));

    const rightEar = new THREE.Mesh(new THREE.SphereGeometry(0.058, 16, 16), headSkinMat);
    rightEar.position.set(0.275, -0.01, -0.01);
    rightEar.scale.set(0.6, 1.0, 0.7);
    headGroup.add(registerZoneMesh(rightEar, 'Totzontegon', headSkinMat));

    // Hair cap + bangs + back volume
    const hairCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.302, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.58),
      hairMat,
    );
    hairCap.position.set(0, 0.025, -0.02);
    hairCap.rotation.x = -0.22;
    headGroup.add(registerZoneMesh(hairCap, 'Totzontegon', hairMat));

    const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.25, 20, 18), hairMat);
    hairBack.position.set(0, -0.02, -0.11);
    hairBack.scale.set(1.06, 1.08, 0.75);
    headGroup.add(registerZoneMesh(hairBack, 'Totzontegon', hairMat));

    const bangPositions: [number, number, number, number][] = [
      [-0.14, 0.17, 0.21, 0.075],
      [0.0, 0.21, 0.22, 0.085],
      [0.14, 0.17, 0.21, 0.075],
    ];
    bangPositions.forEach(([bx, by, bz, br]) => {
      const tuft = new THREE.Mesh(new THREE.SphereGeometry(br, 16, 14), hairMat);
      tuft.position.set(bx, by, bz);
      tuft.scale.set(1.15, 0.72, 0.75);
      headGroup.add(registerZoneMesh(tuft, 'Totzontegon', hairMat));
    });

    // Expressive eyes, highlights, eyebrows, nose, rosy cheeks, smile
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0x1e1b18, roughness: 0.2, metalness: 0.1 });
    const eyeShineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const blushMat = new THREE.MeshStandardMaterial({
      color: COLOR_CORAL,
      roughness: 0.8,
      transparent: true,
      opacity: 0.42,
    });

    [-0.095, 0.095].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 16, 16), eyeMat);
      eye.position.set(ex, 0.03, 0.255);
      headGroup.add(eye);

      const shine = new THREE.Mesh(new THREE.SphereGeometry(0.011, 10, 10), eyeShineMat);
      shine.position.set(ex + 0.011, 0.042, 0.281);
      headGroup.add(shine);

      const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.01, 0.052, 6, 10), hairMat);
      brow.position.set(ex, 0.092, 0.248);
      brow.rotation.z = Math.PI / 2 + (ex < 0 ? 0.12 : -0.12);
      headGroup.add(brow);

      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.038, 14, 14), blushMat);
      cheek.position.set(ex * 1.48, -0.045, 0.228);
      cheek.scale.set(1.15, 0.7, 0.4);
      headGroup.add(cheek);
    });

    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.028, 14, 14), headSkinMat);
    nose.position.set(0, -0.025, 0.278);
    nose.scale.set(0.95, 0.85, 0.9);
    headGroup.add(registerZoneMesh(nose, 'Totzontegon', headSkinMat));

    const smile = new THREE.Mesh(
      new THREE.TorusGeometry(0.064, 0.012, 10, 24, Math.PI),
      eyeMat,
    );
    smile.position.set(0, -0.075, 0.246);
    smile.rotation.z = Math.PI;
    smile.rotation.x = 0.2;
    headGroup.add(smile);

    // 2. Togex (Cuello)
    const neckMat = makeSkinMat();
    const neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.105, 0.18, 24), neckMat);
    neckMesh.position.set(0, 1.66, 0);
    upperBodyGroup.add(registerZoneMesh(neckMesh, 'Togex', neckMat));

    // 3. Toahkol (Hombros)
    const shoulderMat = new THREE.MeshStandardMaterial({
      color: COLOR_TUNICA,
      roughness: 0.72,
      metalness: 0.02,
    });
    const sleeveTrimMat = new THREE.MeshStandardMaterial({
      color: COLOR_CORAL,
      roughness: 0.65,
      metalness: 0.04,
    });

    [-1, 1].forEach((side) => {
      const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.135, 22, 18), shoulderMat);
      shoulder.position.set(side * 0.34, 1.49, 0);
      shoulder.scale.set(1.05, 0.95, 0.95);
      upperBodyGroup.add(registerZoneMesh(shoulder, 'Toahkol', shoulderMat));

      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.118, 0.22, 20), shoulderMat);
      sleeve.position.set(side * 0.42, 1.38, 0);
      sleeve.rotation.z = side * 0.42;
      upperBodyGroup.add(registerZoneMesh(sleeve, 'Toahkol', shoulderMat));

      const sleeveTrim = new THREE.Mesh(new THREE.TorusGeometry(0.116, 0.016, 10, 24), sleeveTrimMat);
      sleeveTrim.position.set(side * 0.46, 1.29, 0);
      sleeveTrim.rotation.x = Math.PI / 2;
      sleeveTrim.rotation.y = side * 0.42;
      upperBodyGroup.add(registerZoneMesh(sleeveTrim, 'Toahkol', sleeveTrimMat));
    });

    // 4. Toelpan (Pecho) — Upper tunic with Veracruzano collar embroidery
    const chestMat = new THREE.MeshStandardMaterial({
      map: collarTexture,
      roughness: 0.76,
      metalness: 0.02,
    });
    const chestMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.285, 0.34, 32), chestMat);
    chestMesh.position.set(0, 1.44, 0);
    chestMesh.scale.set(1.12, 1, 0.84);
    upperBodyGroup.add(registerZoneMesh(chestMesh, 'Toelpan', chestMat));

    // Collar cap
    const collarRim = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.022, 12, 28), chestMat);
    collarRim.position.set(0, 1.605, 0);
    collarRim.rotation.x = Math.PI / 2;
    upperBodyGroup.add(registerZoneMesh(collarRim, 'Toelpan', chestMat));

    // 5. Tohti (Estómago) — Lower tunic with sash & hem embroidery
    const stomachMat = new THREE.MeshStandardMaterial({
      map: hemTexture,
      roughness: 0.78,
      metalness: 0.02,
    });
    const stomachMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.285, 0.345, 0.38, 32), stomachMat);
    stomachMesh.position.set(0, 1.09, 0);
    stomachMesh.scale.set(1.1, 1, 0.85);
    upperBodyGroup.add(registerZoneMesh(stomachMesh, 'Tohti', stomachMat));

    // 6. Tomakpal (Brazos y manos)
    const armMat = makeSkinMat();
    [-1, 1].forEach((side) => {
      const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.34, 12, 18), armMat);
      forearm.position.set(side * 0.54, 1.08, 0.04);
      forearm.rotation.z = side * 0.22;
      forearm.rotation.x = -0.12;
      upperBodyGroup.add(registerZoneMesh(forearm, 'Tomakpal', armMat));

      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.088, 18, 16), armMat);
      hand.position.set(side * 0.6, 0.86, 0.08);
      hand.scale.set(0.92, 1.15, 0.72);
      upperBodyGroup.add(registerZoneMesh(hand, 'Tomakpal', armMat));

      const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.045, 8, 10), armMat);
      thumb.position.set(side * 0.535, 0.87, 0.12);
      thumb.rotation.z = side * -0.55;
      upperBodyGroup.add(registerZoneMesh(thumb, 'Tomakpal', armMat));
    });

    // 7. Tometz (Piernas / muslos) — Rolled-up laguna pants (#0E7490)
    const pantsMat = new THREE.MeshStandardMaterial({
      color: COLOR_LAGUNA,
      roughness: 0.74,
      metalness: 0.03,
    });
    const cuffMat = new THREE.MeshStandardMaterial({
      color: '#0B5E75',
      roughness: 0.78,
      metalness: 0.03,
    });

    const hipBase = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.26, 0.14, 24), pantsMat);
    hipBase.position.set(0, 0.88, 0);
    hipBase.scale.set(1.06, 1, 0.84);
    characterGroup.add(registerZoneMesh(hipBase, 'Tometz', pantsMat));

    [-1, 1].forEach((side) => {
      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.128, 0.108, 0.34, 24), pantsMat);
      thigh.position.set(side * 0.155, 0.72, 0);
      characterGroup.add(registerZoneMesh(thigh, 'Tometz', pantsMat));

      // Rolled cuff above the knee
      const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.112, 0.024, 12, 24), cuffMat);
      cuff.position.set(side * 0.155, 0.56, 0);
      cuff.rotation.x = Math.PI / 2;
      characterGroup.add(registerZoneMesh(cuff, 'Tometz', cuffMat));
    });

    // 8. Togospan (Rodillas y pantorrillas)
    const kneeMat = makeSkinMat();
    [-1, 1].forEach((side) => {
      const knee = new THREE.Mesh(new THREE.SphereGeometry(0.095, 20, 18), kneeMat);
      knee.position.set(side * 0.155, 0.49, 0.015);
      characterGroup.add(registerZoneMesh(knee, 'Togospan', kneeMat));

      const calf = new THREE.Mesh(new THREE.CylinderGeometry(0.084, 0.068, 0.34, 20), kneeMat);
      calf.position.set(side * 0.155, 0.29, 0);
      characterGroup.add(registerZoneMesh(calf, 'Togospan', kneeMat));
    });

    // 9. Tokxi (Pies descalzos)
    const footMat = makeSkinMat();
    [-1, 1].forEach((side) => {
      const ankle = new THREE.Mesh(new THREE.SphereGeometry(0.068, 16, 14), footMat);
      ankle.position.set(side * 0.155, 0.11, 0);
      characterGroup.add(registerZoneMesh(ankle, 'Tokxi', footMat));

      const foot = new THREE.Mesh(new THREE.CapsuleGeometry(0.066, 0.13, 12, 18), footMat);
      foot.position.set(side * 0.155, 0.072, 0.075);
      foot.rotation.x = Math.PI / 2;
      foot.scale.set(1.0, 1.0, 0.72);
      characterGroup.add(registerZoneMesh(foot, 'Tokxi', footMat));
    });

    // Raycaster & pointer interaction (click vs drag < 6px)
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let pointerDownPos: { x: number; y: number } | null = null;

    const getHitZone = (clientX: number, clientY: number): string | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return null;
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      if (hits.length > 0) {
        const zone = hits[0].object.userData.zone as string | undefined;
        return zone ?? null;
      }
      return null;
    };

    const handlePointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
      renderer.domElement.style.cursor = 'grabbing';
    };

    const handlePointerMove = (e: PointerEvent) => {
      const hitZone = getHitZone(e.clientX, e.clientY);
      if (hitZone !== hoveredZoneRef.current) {
        hoveredZoneRef.current = hitZone;
        setHoveredZone(hitZone);
      }
      if (!pointerDownPos) {
        renderer.domElement.style.cursor = hitZone ? 'pointer' : 'grab';
      }
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (pointerDownPos) {
        const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
        pointerDownPos = null;
        if (dist < 6) {
          const hitZone = getHitZone(e.clientX, e.clientY);
          if (hitZone) {
            onSelectWordRef.current(hitZone);
          }
        }
      }
      renderer.domElement.style.cursor = hoveredZoneRef.current ? 'pointer' : 'grab';
    };

    const handlePointerLeave = () => {
      pointerDownPos = null;
      if (hoveredZoneRef.current !== null) {
        hoveredZoneRef.current = null;
        setHoveredZone(null);
      }
      renderer.domElement.style.cursor = 'grab';
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointermove', handlePointerMove);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);
    renderer.domElement.addEventListener('pointerleave', handlePointerLeave);

    // ResizeObserver for responsive container
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const nextW = Math.max(Math.floor(entry.contentRect.width), 240);
        const nextH = Math.max(Math.floor(entry.contentRect.height), 320);
        camera.aspect = nextW / nextH;
        camera.updateProjectionMatrix();
        renderer.setSize(nextW, nextH);
      }
    });
    resizeObserver.observe(container);

    // Highlight colors
    const coralColor = new THREE.Color(COLOR_CORAL);
    const maizColor = new THREE.Color(COLOR_MAIZ);
    const blackColor = new THREE.Color(0x000000);

    // Animation loop
    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();

      // Gentle breathing animation
      const breath = Math.sin(elapsed * 2.2);
      upperBodyGroup.position.y = breath * 0.012;
      upperBodyGroup.scale.set(1 + breath * 0.006, 1 + breath * 0.008, 1 + breath * 0.006);

      // Update zone highlight emissives
      const currentSelected = selectedZoneRef.current;
      const currentHovered = hoveredZoneRef.current;
      const pulse = 0.48 + Math.sin(elapsed * 4.2) * 0.1;

      zoneMaterials.forEach((materials, zoneName) => {
        const isSelected = zoneName === currentSelected;
        const isHovered = !isSelected && zoneName === currentHovered;
        for (const mat of materials) {
          if (isSelected) {
            mat.emissive.copy(coralColor);
            mat.emissiveIntensity = pulse;
          } else if (isHovered) {
            mat.emissive.copy(maizColor);
            mat.emissiveIntensity = 0.42;
          } else {
            mat.emissive.copy(blackColor);
            mat.emissiveIntensity = 0;
          }
        }
      });

      controls.update();
      renderer.render(scene, camera);
    };

    animate();

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', handleControlStart);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      renderer.domElement.removeEventListener('pointerleave', handlePointerLeave);
      controls.dispose();

      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          const disposeMat = (mat: THREE.Material) => {
            if ('map' in mat && mat.map instanceof THREE.Texture) {
              mat.map.dispose();
            }
            mat.dispose();
          };
          if (Array.isArray(obj.material)) {
            obj.material.forEach(disposeMat);
          } else {
            disposeMat(obj.material);
          }
        }
      });

      createdTextures.forEach((tex) => tex.dispose());
      renderer.dispose();

      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
      cameraRef.current = null;
      controlsRef.current = null;
    };
  }, [webglAvailable]);

  const displayNahuat = activeVocabItem?.nahuat ?? activeZoneConfig?.nahuat ?? 'Totzontegon';
  const displayFonetica = activeVocabItem?.fonetica ?? activeZoneConfig?.fallbackPhonetic ?? null;
  const displayEspanol = activeVocabItem?.espanol ?? activeZoneConfig?.fallbackSpanish ?? 'Cabeza';

  return (
    <div className="flex flex-col gap-md">
      {/* Controls bar */}
      <div
        className="flex flex-wrap items-center justify-between gap-xs"
        role="toolbar"
        aria-label="Controles del visor 3D"
      >
        <button
          type="button"
          onClick={handleToggleAutoRotate}
          aria-pressed={autoRotate}
          disabled={!webglAvailable}
          className={`inline-flex items-center gap-xs px-sm py-xs rounded-xl border-2 border-b-4 font-label text-label-sm transition-transform duration-tactile-press active:translate-y-0.5 disabled:opacity-50 ${
            autoRotate
              ? 'bg-selva-deep text-white border-selva-text'
              : 'bg-surface text-mar-text border-mar hover:bg-mar-tint'
          }`}
        >
          <span className="material-symbols-rounded text-body-md" aria-hidden="true">
            360
          </span>
          <span>Rotación auto</span>
        </button>

        <div className="flex flex-wrap items-center gap-xs">
          <button
            type="button"
            onClick={() => handleZoom(0.84)}
            disabled={!webglAvailable}
            aria-label="Acercar modelo 3D"
            className="inline-flex items-center gap-xs px-sm py-xs rounded-xl bg-surface text-mar-text border-2 border-mar border-b-4 font-label text-label-sm hover:bg-mar-tint transition-transform duration-tactile-press active:translate-y-0.5 disabled:opacity-50"
          >
            <span className="material-symbols-rounded text-body-md" aria-hidden="true">
              zoom_in
            </span>
            <span>Zoom +</span>
          </button>

          <button
            type="button"
            onClick={() => handleZoom(1.18)}
            disabled={!webglAvailable}
            aria-label="Alejar modelo 3D"
            className="inline-flex items-center gap-xs px-sm py-xs rounded-xl bg-surface text-mar-text border-2 border-mar border-b-4 font-label text-label-sm hover:bg-mar-tint transition-transform duration-tactile-press active:translate-y-0.5 disabled:opacity-50"
          >
            <span className="material-symbols-rounded text-body-md" aria-hidden="true">
              zoom_out
            </span>
            <span>Zoom -</span>
          </button>

          <button
            type="button"
            onClick={handleResetView}
            disabled={!webglAvailable}
            aria-label="Centrar vista del modelo 3D"
            className="inline-flex items-center gap-xs px-sm py-xs rounded-xl bg-maiz-tint text-maiz-text border-2 border-maiz border-b-4 font-label text-label-sm hover:bg-maiz transition-transform duration-tactile-press active:translate-y-0.5 disabled:opacity-50"
          >
            <span className="material-symbols-rounded text-body-md" aria-hidden="true">
              center_focus_strong
            </span>
            <span>Centrar vista</span>
          </button>
        </div>
      </div>

      {/* 3D Canvas or Friendly WebGL Fallback */}
      {webglAvailable ? (
        <div className="relative w-full h-[380px] sm:h-[430px] rounded-2xl overflow-hidden border-2 border-mar/40 bg-surface shadow-sm">
          <div
            ref={containerRef}
            className="w-full h-full"
            role="img"
            aria-label="Modelo 3D interactivo del cuerpo humano en Náhuat de Pajapan. Arrastra para girar y toca una zona para escucharla."
          />

          <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap items-center gap-xs">
            <span className="inline-flex items-center gap-xs px-sm py-xs rounded-full bg-surface/90 border border-mar/40 text-mar-text font-label text-label-sm shadow-sm">
              <span className="material-symbols-rounded text-body-md" aria-hidden="true">
                touch_app
              </span>
              <span>Arrastra para girar · Toca una zona</span>
            </span>
          </div>

          {hoveredConfig && (
            <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 px-md py-xs rounded-full bg-maiz text-maiz-text border-2 border-maiz-deep font-label text-label-sm shadow-sm">
              {hoveredConfig.nahuat} · {hoveredConfig.label}
            </div>
          )}
        </div>
      ) : (
        <div
          role="status"
          className="rounded-2xl bg-maiz-tint border-2 border-maiz-deep p-lg flex flex-col items-center text-center gap-sm"
        >
          <span
            className="material-symbols-rounded text-display-lg text-maiz-text icon-filled"
            aria-hidden="true"
          >
            view_in_ar
          </span>
          <h3 className="font-headline text-title-lg text-maiz-text">
            Visor 3D no disponible en este navegador
          </h3>
          <p className="font-body text-body-md text-on-surface-muted max-w-md">
            Tu dispositivo no tiene WebGL activo en este momento. Puedes seguir explorando las 9
            zonas aquí abajo o cambiar a la pestaña de Atlas Ilustrado 2.5D.
          </p>
        </div>
      )}

      {/* 9 keyboard-accessible zone pills */}
      <div
        className="flex flex-wrap items-center gap-xs"
        role="group"
        aria-label="Zonas anatómicas del modelo 3D"
      >
        {ZONES_3D.map((zone) => {
          const isSelected = selectedWord === zone.nahuat;
          return (
            <button
              key={zone.nahuat}
              type="button"
              onClick={() => onSelectWord(zone.nahuat)}
              aria-pressed={isSelected}
              className={`inline-flex items-center gap-xs px-sm py-xs rounded-full border-2 font-label text-label-sm transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mar ${
                isSelected
                  ? 'bg-coral-deep text-white border-coral-text'
                  : 'bg-surface text-mar-text border-mar/60 hover:bg-maiz-tint'
              }`}
            >
              <span>{zone.nahuat}</span>
              <span className={isSelected ? 'text-white/90' : 'text-on-surface-muted'}>
                ({zone.label})
              </span>
            </button>
          );
        })}
      </div>

      {/* Selected zone card */}
      <div className="rounded-2xl bg-maiz-tint border-2 border-maiz p-md flex items-center justify-between gap-md">
        <div className="flex flex-col gap-xs min-w-0">
          <div className="flex flex-wrap items-center gap-xs">
            <span className="font-label text-label-sm text-maiz-text">
              Zona seleccionada en 3D
            </span>
            {activeZoneConfig && (
              <span className="px-sm py-0.5 rounded-full bg-coral-deep text-white font-label text-label-sm">
                {activeZoneConfig.label}
              </span>
            )}
          </div>
          <h3 className="font-headline text-headline-md text-mar-text break-words">
            {displayNahuat}
          </h3>
          {displayFonetica && (
            <span className="self-start px-sm py-xs rounded-full bg-maiz text-maiz-text font-label text-label-sm">
              {displayFonetica}
            </span>
          )}
          <p className="font-body text-body-md text-on-surface-muted">{displayEspanol}</p>
        </div>

        <AudioButton
          audioPath={activeVocabItem?.audio_path ?? null}
          phonetic={displayFonetica}
          label={`Escuchar ${displayNahuat}`}
          size="md"
          variant="maiz"
        />
      </div>
    </div>
  );
}
