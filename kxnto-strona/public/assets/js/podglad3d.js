// kxnto™ – podgląd modeli 3D (.glb): obracanie, zoom, autoobrót, pełny ekran, animacje z modelu.
// Używany w showroomie na głównej, na stronie projektu i w panelu (podgląd przed zapisem).
import * as THREE from '../vendor/three.module.min.js';
import { RoomEnvironment } from '../vendor/RoomEnvironment.js';
import { OrbitControls } from '../vendor/OrbitControls.js';
import { GLTFLoader } from '../vendor/GLTFLoader.js';
import { ruchOk, dotyk, ikona, esc } from './core.js';

const BLEDY = [
  [/DRACOLoader|draco/i, 'Model jest skompresowany (Draco) – wyeksportuj go bez kompresji.'],
  [/KTX2|basis/i, 'Model ma tekstury KTX2 – wyeksportuj go ze zwykłymi teksturami PNG/JPG.'],
  [/meshopt/i, 'Model jest skompresowany (Meshopt) – wyeksportuj go bez kompresji.'],
];
export const opisBledu = (e) => BLEDY.find(([r]) => r.test(e?.message || ''))?.[1] || 'Nie udało się wczytać modelu – sprawdź, czy to poprawny plik .glb.';

function cienTekstura() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(0,0,0,.55)');
  gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

function zwolnij(obj) {
  obj.traverse((o) => {
    o.geometry?.dispose();
    const m = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
    for (const mat of m) {
      for (const k of Object.keys(mat)) if (mat[k]?.isTexture) mat[k].dispose();
      mat.dispose();
    }
  });
}

export function stworzPodglad(kontener, { autoObrot = true, tlo = '', naPostep, interakcja = true } = {}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: false });
  } catch {
    kontener.insertAdjacentHTML('beforeend', '<p style="position:absolute;inset:auto 0 45%;text-align:center;color:var(--szary)">Twoja przeglądarka nie obsługuje WebGL – podgląd 3D niedostępny.</p>');
    return null;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  kontener.prepend(renderer.domElement);
  if (tlo) kontener.style.background = `radial-gradient(90% 80% at 50% 35%, ${tlo}, #08080d 75%)`;

  const scena = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scena.environment = env;
  pmrem.dispose();
  const kamera = new THREE.PerspectiveCamera(32, 1, 0.01, 200);
  kamera.position.set(3.2, 2.1, 4.2);
  const kier = new THREE.DirectionalLight(0xffffff, 1.6);
  kier.position.set(4, 6, 5);
  scena.add(kier, new THREE.HemisphereLight(0xffffff, 0x222233, 0.5));
  const cien = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: cienTekstura(), transparent: true, depthWrite: false }));
  cien.rotation.x = -Math.PI / 2;
  scena.add(cien);

  const ster = new OrbitControls(kamera, renderer.domElement);
  ster.enableDamping = true;
  ster.dampingFactor = 0.08;
  ster.autoRotate = autoObrot && ruchOk;
  ster.autoRotateSpeed = 1.6;
  ster.enablePan = false;
  ster.enabled = interakcja;
  ster.minPolarAngle = 0.15;
  ster.maxPolarAngle = Math.PI / 2 + 0.15;
  // na telefonie jeden palec przewija stronę, dwa – obracają i przybliżają
  if (dotyk) {
    ster.touches = { ONE: null, TWO: THREE.TOUCH.DOLLY_ROTATE };
    renderer.domElement.style.touchAction = 'pan-y';
  }

  let model = null;
  let mixer = null;
  let startKamery = null;
  const zegar = new THREE.Clock();
  let widoczny = true;
  let dziala = false;
  let doUsuniecia = false;

  function rozmiar() {
    const w = kontener.clientWidth || 300;
    const h = kontener.clientHeight || 300;
    renderer.setSize(w, h, false);
    kamera.aspect = w / h;
    kamera.updateProjectionMatrix();
    if (!dziala) renderer.render(scena, kamera);
  }
  const ro = new ResizeObserver(rozmiar);
  ro.observe(kontener);
  rozmiar();

  function ustaw(obj) {
    if (model) {
      scena.remove(model);
      zwolnij(model);
    }
    mixer?.stopAllAction();
    mixer = null;
    model = obj;
    // wyśrodkuj i przeskaluj do ~2 jednostek, połóż na „podłodze”
    const box = new THREE.Box3().setFromObject(obj);
    const wym = box.getSize(new THREE.Vector3());
    const sr = box.getCenter(new THREE.Vector3());
    const skala = 2.1 / Math.max(wym.x, wym.y, wym.z, 1e-6);
    obj.scale.multiplyScalar(skala);
    obj.position.sub(sr.multiplyScalar(skala));
    obj.position.y += (wym.y * skala) / 2 - 0.0;
    const pod = new THREE.Group();
    pod.add(obj);
    pod.position.y = -(wym.y * skala) / 2;
    scena.add(pod);
    model = pod;
    cien.position.y = pod.position.y - 0.001;
    cien.scale.setScalar(Math.max(wym.x, wym.z) * skala * 1.6);
    const r = Math.max(wym.x, wym.y, wym.z) * skala;
    const dyst = r / (2 * Math.tan((kamera.fov * Math.PI) / 360)) + r * 0.9;
    kamera.position.set(dyst * 0.62, dyst * 0.38, dyst * 0.78);
    ster.target.set(0, 0, 0);
    ster.minDistance = r * 0.6;
    ster.maxDistance = dyst * 2.4;
    ster.update();
    startKamery = kamera.position.clone();
    wznow();
  }

  function klatka() {
    if (!dziala) return;
    requestAnimationFrame(klatka);
    const dt = zegar.getDelta();
    mixer?.update(dt);
    ster.update();
    renderer.render(scena, kamera);
  }
  function wznow() {
    if (dziala || !widoczny || document.hidden || doUsuniecia) return;
    dziala = true;
    zegar.getDelta();
    klatka();
  }
  const zatrzymaj = () => (dziala = false);
  const io = new IntersectionObserver(([w]) => {
    widoczny = w.isIntersecting;
    widoczny ? wznow() : zatrzymaj();
  });
  io.observe(kontener);
  const naWidocznosc = () => (document.hidden ? zatrzymaj() : wznow());
  document.addEventListener('visibilitychange', naWidocznosc);

  const loader = new GLTFLoader();
  let licznikLadowan = 0;

  return {
    async zaladuj(url) {
      const moje = ++licznikLadowan;
      const gltf = await new Promise((ok, zle) =>
        loader.load(
          url,
          ok,
          (e) => naPostep?.(e.total ? e.loaded / e.total : 0.5),
          zle,
        ),
      );
      if (moje !== licznikLadowan) return null; // w międzyczasie wybrano inny model
      ustaw(gltf.scene);
      if (gltf.animations?.length) {
        mixer = new THREE.AnimationMixer(gltf.scene);
        gltf.animations.forEach((a) => mixer.clipAction(a).play());
      }
      return { animacje: gltf.animations?.length || 0 };
    },
    async zaladujBufor(bufor) {
      const gltf = await new Promise((ok, zle) => loader.parse(bufor, '', ok, zle));
      ustaw(gltf.scene);
      if (gltf.animations?.length) {
        mixer = new THREE.AnimationMixer(gltf.scene);
        gltf.animations.forEach((a) => mixer.clipAction(a).play());
      }
      return { animacje: gltf.animations?.length || 0 };
    },
    pokaz(obj) {
      ++licznikLadowan;
      ustaw(obj);
    },
    autoObrot(v) {
      ster.autoRotate = v;
      return v;
    },
    get obraca() {
      return ster.autoRotate;
    },
    reset() {
      if (startKamery) kamera.position.copy(startKamery);
      ster.target.set(0, 0, 0);
      ster.update();
    },
    ustawTlo(k) {
      kontener.style.background = k ? `radial-gradient(90% 80% at 50% 35%, ${k}, #08080d 75%)` : '';
    },
    zniszcz() {
      doUsuniecia = true;
      zatrzymaj();
      io.disconnect();
      ro.disconnect();
      document.removeEventListener('visibilitychange', naWidocznosc);
      if (model) zwolnij(model);
      ster.dispose();
      renderer.dispose();
      env.dispose();
      renderer.domElement.remove();
    },
  };
}

// ───────── modele demo (gdy owner nie wgrał jeszcze żadnych .glb) ─────────
function pikseleTekstura(paleta, n = 16, ziarno = 1) {
  const c = document.createElement('canvas');
  c.width = c.height = n;
  const g = c.getContext('2d');
  let s = ziarno;
  const los = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      g.fillStyle = paleta[Math.floor(los() * paleta.length)];
      g.fillRect(x, y, 1, 1);
    }
  const t = new THREE.CanvasTexture(c);
  t.magFilter = t.minFilter = THREE.NearestFilter;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function modeleDemo(k1 = '#7b61ff', k2 = '#22d3ee') {
  const ciemny = (k, f) => `#${new THREE.Color(k).multiplyScalar(f).getHexString()}`;
  // 1) skrzynia nagród (voxel)
  const skrzynia = () => {
    const g = new THREE.Group();
    const drewno = pikseleTekstura(['#5b3a1e', '#6b4423', '#7a4e29', '#4e3119'], 16, 3);
    const metal = new THREE.MeshStandardMaterial({ color: k1, metalness: 0.85, roughness: 0.25, emissive: new THREE.Color(k1).multiplyScalar(0.15) });
    const matD = new THREE.MeshStandardMaterial({ map: drewno, roughness: 0.85 });
    const dol = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.9, 1.1), matD);
    dol.position.y = 0.45;
    const wieko = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.42, 1.1), matD);
    wieko.position.set(0, 1.12, 0);
    const okucie = (x, y, w, h, d) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), metal);
      m.position.set(x, y, 0);
      g.add(m);
    };
    okucie(-0.62, 0.66, 0.14, 1.36, 1.14);
    okucie(0.62, 0.66, 0.14, 1.36, 1.14);
    const zamek = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.34, 0.08), new THREE.MeshStandardMaterial({ color: k2, metalness: 0.9, roughness: 0.2, emissive: new THREE.Color(k2).multiplyScalar(0.3) }));
    zamek.position.set(0, 0.92, 0.58);
    const blask = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 1.0), new THREE.MeshBasicMaterial({ color: k2, transparent: true, opacity: 0.85 }));
    blask.position.y = 0.92;
    g.add(dol, wieko, zamek, blask);
    return g;
  };
  // 2) kryształowa gromada
  const krysztaly = () => {
    const g = new THREE.Group();
    const skala = pikseleTekstura(['#2b2b36', '#33333f', '#26262f', '#3a3a48'], 8, 7);
    const baza = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.25, 0.4, 7), new THREE.MeshStandardMaterial({ map: skala, roughness: 0.9, flatShading: true }));
    baza.position.y = 0.2;
    g.add(baza);
    const dane = [
      [0, 1.25, 0, 0.32, 1.0, 0, k1],
      [0.5, 0.95, 0.2, 0.22, 0.7, -0.35, k2],
      [-0.45, 0.9, 0.25, 0.24, 0.6, 0.4, k1],
      [0.15, 0.8, -0.5, 0.2, 0.55, 0.25, k2],
      [-0.25, 0.75, -0.4, 0.17, 0.45, -0.3, '#ffffff'],
    ];
    for (const [x, y, z, r, h, rz, k] of dane) {
      const m = new THREE.Mesh(new THREE.OctahedronGeometry(r, 0), new THREE.MeshPhysicalMaterial({ color: k, metalness: 0.2, roughness: 0.05, flatShading: true, iridescence: 1, clearcoat: 1, emissive: new THREE.Color(k).multiplyScalar(0.22) }));
      m.scale.y = h / r;
      m.position.set(x, y, z);
      m.rotation.z = rz;
      g.add(m);
    }
    return g;
  };
  // 3) latająca wyspa (voxel) z drzewkiem
  const wyspa = () => {
    const g = new THREE.Group();
    const trawa = new THREE.MeshStandardMaterial({ map: pikseleTekstura([k2, ciemny(k2, 0.8), ciemny(k2, 0.65)], 8, 11), roughness: 0.8 });
    const ziemia = new THREE.MeshStandardMaterial({ map: pikseleTekstura(['#4b3626', '#5a412d', '#3d2c1f'], 8, 5), roughness: 0.9 });
    const kamien = new THREE.MeshStandardMaterial({ map: pikseleTekstura(['#3a3a46', '#45455a', '#2e2e38'], 8, 9), roughness: 0.9 });
    const geo = new THREE.BoxGeometry(0.34, 0.34, 0.34);
    const R = 4;
    for (let x = -R; x <= R; x++)
      for (let z = -R; z <= R; z++) {
        const d = Math.hypot(x, z);
        if (d > R + 0.3) continue;
        const gleb = Math.max(1, Math.round(4 - d));
        for (let y = 0; y < gleb; y++) {
          const m = new THREE.Mesh(geo, y === 0 ? trawa : y === 1 ? ziemia : kamien);
          m.position.set(x * 0.34, -y * 0.34, z * 0.34);
          g.add(m);
        }
      }
    const pien = new THREE.MeshStandardMaterial({ color: '#5a3d24', roughness: 0.9 });
    const liscie = new THREE.MeshStandardMaterial({ map: pikseleTekstura([k1, ciemny(k1, 0.75), ciemny(k1, 0.55)], 8, 13), roughness: 0.7 });
    for (let y = 1; y <= 3; y++) {
      const m = new THREE.Mesh(geo, pien);
      m.position.set(0.34, y * 0.34, -0.34);
      g.add(m);
    }
    for (const [x, y, z] of [[0, 4, 0], [1, 4, 0], [-1, 4, 0], [0, 4, 1], [0, 4, -1], [0, 5, 0], [1, 4, 1], [-1, 4, -1], [1, 5, 0], [0, 5, -1]]) {
      const m = new THREE.Mesh(geo, liscie);
      m.position.set(0.34 + x * 0.34, y * 0.34, -0.34 + z * 0.34);
      g.add(m);
    }
    const krysztal = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), new THREE.MeshPhysicalMaterial({ color: k2, emissive: new THREE.Color(k2).multiplyScalar(0.5), roughness: 0.05, flatShading: true }));
    krysztal.position.set(-0.7, 0.45, 0.5);
    krysztal.scale.y = 1.5;
    g.add(krysztal);
    return g;
  };
  return [
    { tytul: 'Skrzynia nagród', opis: 'Model voxelowy · tekstury 16×16', budow: skrzynia },
    { tytul: 'Kryształowa gromada', opis: 'Low-poly · materiały PBR', budow: krysztaly },
    { tytul: 'Latająca wyspa', opis: 'Voxel · ~300 bloków', budow: wyspa },
  ];
}

// ───────── gotowa ramka: siatka w tle, opis, pasek ładowania, narzędzia (autoobrót / reset / pełny ekran) ─────────
export function ramka3d(el, { autoObrot = true } = {}) {
  el.classList.add('podglad3d');
  const pelny = document.fullscreenEnabled && el.requestFullscreen;
  el.innerHTML = `<div class="siatka-tla"></div>
    <div class="opis-3d"><small data-3d-kat></small><strong data-3d-tytul></strong></div>
    <div class="ladowanie-3d"><span data-3d-stan>Ładuję model…</span><div class="bar"><i></i></div></div>
    <div class="pasek-3d"><span class="podpowiedz">${ikona('mouse')}${dotyk ? 'Dwoma palcami obracasz i przybliżasz' : 'Przeciągnij, aby obrócić · kółko = zoom'}</span>
      <div class="narzedzia"><button type="button" data-3d="obrot" aria-label="Autoobrót" aria-pressed="true" title="Autoobrót">${ikona('rotate')}</button><button type="button" data-3d="reset" aria-label="Resetuj widok" title="Resetuj widok">${ikona('refresh')}</button>${pelny ? `<button type="button" data-3d="pelny" aria-label="Pełny ekran" title="Pełny ekran">${ikona('fullscreen')}</button>` : ''}</div></div>`;
  const lad = el.querySelector('.ladowanie-3d');
  const stan = el.querySelector('[data-3d-stan]');
  const bar = el.querySelector('.bar');
  const btnObrot = el.querySelector('[data-3d="obrot"]');
  const pokazPostep = (x) => bar.style.setProperty('--p', `${Math.round(10 + x * 90)}%`);
  const p = stworzPodglad(el, { autoObrot, naPostep: pokazPostep });
  if (!p) {
    lad.classList.add('schowaj');
    el.querySelector('.pasek-3d').hidden = true;
    return null;
  }
  const ustawObrot = (v) => {
    p.autoObrot(v);
    btnObrot.classList.toggle('on', v);
    btnObrot.setAttribute('aria-pressed', String(v));
  };
  ustawObrot(autoObrot && ruchOk);
  el.querySelector('.narzedzia').addEventListener('click', (e) => {
    const b = e.target.closest('[data-3d]');
    if (!b) return;
    if (b.dataset['3d'] === 'obrot') ustawObrot(!p.obraca);
    else if (b.dataset['3d'] === 'reset') p.reset();
    else if (document.fullscreenElement) document.exitFullscreen();
    else el.requestFullscreen().catch(() => {});
  });
  const opis = (tytul, kat) => {
    el.querySelector('[data-3d-tytul]').textContent = tytul || '';
    el.querySelector('[data-3d-kat]').textContent = kat || '';
  };
  const ladowanie = (tekst) => {
    stan.textContent = tekst;
    bar.hidden = false;
    pokazPostep(0);
    lad.classList.remove('schowaj');
  };
  return {
    podglad: p,
    async model(url, { tytul = '', kat = '', autoObrot: ao = true, tlo = '' } = {}) {
      opis(tytul, kat);
      ladowanie('Ładuję model…');
      p.ustawTlo(tlo);
      try {
        const r = await p.zaladuj(url);
        if (r === null) return;
        lad.classList.add('schowaj');
        ustawObrot(ao !== false && ruchOk);
        return r;
      } catch (e) {
        stan.innerHTML = `${ikona('x')} ${esc(opisBledu(e))}`;
        bar.hidden = true;
      }
    },
    async bufor(buf, { tytul = '', kat = '' } = {}) {
      opis(tytul, kat);
      ladowanie('Wczytuję plik…');
      try {
        const r = await p.zaladujBufor(buf);
        lad.classList.add('schowaj');
        return r;
      } catch (e) {
        stan.innerHTML = `${ikona('x')} ${esc(opisBledu(e))}`;
        bar.hidden = true;
        throw e;
      }
    },
    demo(d, kat = 'Model demo') {
      opis(d.tytul, kat);
      p.ustawTlo('');
      p.pokaz(d.budow());
      lad.classList.add('schowaj');
    },
    ustawTlo: (k) => p.ustawTlo(k),
    zniszcz: () => p.zniszcz(),
  };
}
