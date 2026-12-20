// FluxCode – scena 3D w hero: logo „F_” wyciągnięte w 3D (chrom), kursor mruga, siatka, orbity, cząsteczki.
// Reaguje na myszkę (obrót) i scroll (odjazd), pauzuje poza ekranem. Bez WebGL → zwykłe logo SVG.
import * as THREE from '../vendor/three.module.min.js';
import { RoomEnvironment } from '../vendor/RoomEnvironment.js';
import { logo, ruchOk, dotyk } from './core.js';

// logo w jednostkach SVG (viewBox 64×64) – te same kształty co w icons.svg#logo
const KSZTALTY = [
  [[22, 8], [54, 8], [51.5, 18], [29.5, 18], [20, 56], [10, 56]],
  [[30.25, 27], [46, 27], [43.75, 36], [28, 36]],
  [[31, 48], [43, 48], [41, 56], [29, 56]], // kursor
];

function ksztalt(punkty) {
  const s = new THREE.Shape();
  punkty.forEach(([x, y], i) => (i ? s.lineTo(x - 32, 32 - y) : s.moveTo(x - 32, 32 - y)));
  s.closePath();
  return s;
}

function kropkaTekstura() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.35, 'rgba(255,255,255,.55)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function hero3d(kontener) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch {
    kontener.classList.add('bez-webgl');
    kontener.innerHTML = logo();
    return { start() {} };
  }
  const maly = () => kontener.clientWidth < 760;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dotyk ? 1.5 : 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  kontener.append(renderer.domElement);

  const scena = new THREE.Scene();
  const kamera = new THREE.PerspectiveCamera(35, 1, 0.1, 120);
  kamera.position.set(0, 0, 16);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scena.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  // ── logo 3D ──
  const grupa = new THREE.Group();
  const logoGrupa = new THREE.Group();
  const chrom = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 1, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.35 });
  const swiecacy = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 1, metalness: 0.2, roughness: 0.4 });
  const opcje = { depth: 7, bevelEnabled: true, bevelThickness: 1.4, bevelSize: 1.1, bevelSegments: 8, curveSegments: 4 };
  let kursorMesh;
  KSZTALTY.forEach((p, i) => {
    const geo = new THREE.ExtrudeGeometry(ksztalt(p), opcje);
    geo.translate(0, 0, -opcje.depth / 2);
    const m = new THREE.Mesh(geo, i === 2 ? swiecacy : chrom);
    if (i === 2) kursorMesh = m;
    logoGrupa.add(m);
  });
  logoGrupa.scale.setScalar(0.085);
  grupa.add(logoGrupa);

  // ── siatka (dwudziestościan) i orbity ──
  const siatka = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(5.4, 1)), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.09 }));
  grupa.add(siatka);
  const orbity = [];
  [
    [4.4, 1.2, 0.3],
    [5.1, -0.7, 1.1],
    [3.8, 0.4, -1.3],
  ].forEach(([r, rx, rz], i) => {
    const o = new THREE.Group();
    const pierscien = new THREE.Mesh(new THREE.TorusGeometry(r, 0.008, 6, 220), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.28 - i * 0.06 }));
    o.add(pierscien);
    // mały „satelita” na orbicie
    const sat = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.8 }));
    sat.position.x = r;
    o.add(sat);
    o.rotation.set(rx, 0, rz);
    o.userData = { v: 0.25 + i * 0.12, sat };
    grupa.add(o);
    orbity.push(o);
  });
  scena.add(grupa);

  // ── cząsteczki w tle ──
  const ile = maly() || dotyk ? 900 : 1900;
  const poz = new Float32Array(ile * 3);
  for (let i = 0; i < ile; i++) {
    const r = 9 + Math.random() * 26;
    const t = Math.random() * Math.PI * 2;
    const f = Math.acos(2 * Math.random() - 1);
    poz.set([r * Math.sin(f) * Math.cos(t), r * Math.sin(f) * Math.sin(t) * 0.6, r * Math.cos(f) - 10], i * 3);
  }
  const czGeo = new THREE.BufferGeometry();
  czGeo.setAttribute('position', new THREE.BufferAttribute(poz, 3));
  const czastki = new THREE.Points(czGeo, new THREE.PointsMaterial({ size: 0.12, map: kropkaTekstura(), transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffffff }));
  scena.add(czastki);

  scena.add(new THREE.AmbientLight(0xffffff, 0.25));
  const swiatlo = new THREE.DirectionalLight(0xffffff, 1.6);
  swiatlo.position.set(4, 6, 8);
  scena.add(swiatlo);

  // ── układ zależny od szerokości ──
  let bazaX = 0;
  let bazaY = 0;
  let skala = 1;
  const rozmiar = () => {
    const w = kontener.clientWidth;
    const h = kontener.clientHeight || 1;
    renderer.setSize(w, h, false);
    kamera.aspect = w / h;
    kamera.updateProjectionMatrix();
    if (w < 760) {
      // telefon: mniejsze logo w prawym górnym rogu, żeby nie wchodziło pod nagłówek
      bazaX = 1.5;
      bazaY = 3.1;
      skala = 0.5;
    } else {
      bazaX = w < 1100 ? 3.2 : 3.9;
      bazaY = 0.2;
      skala = w < 1100 ? 0.85 : 1;
    }
  };
  new ResizeObserver(rozmiar).observe(kontener);
  rozmiar();

  // ── sterowanie: myszka + scroll ──
  const mysz = { x: 0, y: 0, tx: 0, ty: 0 };
  window.addEventListener(
    'pointermove',
    (e) => {
      mysz.tx = (e.clientX / window.innerWidth) * 2 - 1;
      mysz.ty = (e.clientY / window.innerHeight) * 2 - 1;
    },
    { passive: true },
  );
  if (dotyk && window.DeviceOrientationEvent) {
    window.addEventListener('deviceorientation', (e) => {
      if (e.gamma === null) return;
      mysz.tx = Math.max(-1, Math.min(1, e.gamma / 30));
      mysz.ty = Math.max(-1, Math.min(1, (e.beta - 45) / 30));
    });
  }

  let widoczna = true;
  new IntersectionObserver(([w]) => {
    widoczna = w.isIntersecting;
  }).observe(kontener);

  const zegar = new THREE.Clock();
  let intro = 0; // 0 → 1 po starcie
  let wystartowala = false;
  let ramka = 0;
  const render = () => {
    ramka = requestAnimationFrame(render);
    if (!widoczna || document.hidden) return;
    const dt = Math.min(zegar.getDelta(), 0.05);
    const t = zegar.elapsedTime;
    if (wystartowala && intro < 1) intro = Math.min(1, intro + dt * 0.7 + 0.008);
    const e = 1 - (1 - intro) ** 4;
    mysz.x += (mysz.tx - mysz.x) * 0.05;
    mysz.y += (mysz.ty - mysz.y) * 0.05;
    const p = Math.min(1.2, window.scrollY / Math.max(1, window.innerHeight));

    grupa.position.set(bazaX + mysz.x * 0.35, bazaY - mysz.y * 0.25 + p * 3.2, -p * 4);
    grupa.scale.setScalar(skala * (0.4 + 0.6 * e));
    logoGrupa.rotation.y = (1 - e) * -2.6 + Math.sin(t * 0.55) * 0.32 + mysz.x * 0.55 + p * 1.2;
    logoGrupa.rotation.x = Math.sin(t * 0.4) * 0.08 + mysz.y * 0.35;
    logoGrupa.position.y = Math.sin(t * 0.9) * 0.12;
    siatka.rotation.y = t * 0.06;
    siatka.rotation.x = t * 0.03;
    siatka.material.opacity = 0.09 * e;
    orbity.forEach((o) => {
      o.rotation.y = t * o.userData.v;
      o.children[0].material.opacity = (0.28 - orbity.indexOf(o) * 0.06) * e;
    });
    swiecacy.emissiveIntensity = Math.sin(t * 5.2) > -0.15 ? 1.1 : 0.12; // mruganie kursora
    czastki.rotation.y = t * 0.015 + mysz.x * 0.08;
    czastki.rotation.x = mysz.y * 0.05;
    kamera.position.z = 16 + p * 2;
    renderer.render(scena, kamera);
  };
  if (!ruchOk) {
    intro = 1;
    wystartowala = true;
  }
  render();
  return {
    start() {
      wystartowala = true;
      zegar.getDelta();
    },
    stop() {
      cancelAnimationFrame(ramka);
    },
  };
}
