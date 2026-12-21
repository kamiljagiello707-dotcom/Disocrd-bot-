// kxnto™ – scena 3D w hero: płynny, opalizujący blob (szum w shaderze) + krążące obiekty (kostka-voxel,
// kryształ, torus, okno UI, znak ×), cząsteczki. Reaguje na myszkę, kliknięcie i scroll; pauzuje poza ekranem.
import * as THREE from '../vendor/three.module.min.js';
import { RoomEnvironment } from '../vendor/RoomEnvironment.js';
import { ruchOk, dotyk } from './core.js';

// szum simplex 3D (Ashima Arts / Stefan Gustavson, licencja MIT)
const SZUM = `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0);
  const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy));
  vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);
  vec3 l=1.0-g;
  vec3 i1=min(g.xyz,l.zxy);
  vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;
  vec3 x2=x0-i2+C.yyy;
  vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857;
  vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z);
  vec4 x_=floor(j*ns.z);
  vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy;
  vec4 y=y_*ns.x+ns.yyyy;
  vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);
  vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0;
  vec4 s1=floor(b1)*2.0+1.0;
  vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;
  vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);
  vec3 p1=vec3(a0.zw,h.y);
  vec3 p2=vec3(a1.xy,h.z);
  vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);
  m=m*m;
  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}`;

function materialBloba(kolor1, kolor2) {
  const mat = new THREE.MeshPhysicalMaterial({
    color: 0xa9a9c4,
    metalness: 1,
    roughness: 0.17,
    iridescence: 1,
    iridescenceIOR: 1.55,
    iridescenceThicknessRange: [140, 560],
    clearcoat: 1,
    clearcoatRoughness: 0.1,
    envMapIntensity: 0.9,
  });
  const u = {
    uCzas: { value: 0 },
    uSila: { value: 1 },
    uImpuls: { value: 0 },
    uKol1: { value: new THREE.Color(kolor1) },
    uKol2: { value: new THREE.Color(kolor2) },
  };
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
uniform float uCzas; uniform float uSila; uniform float uImpuls; varying float vKY;
${SZUM}
float przesun(vec3 n){
  float a = snoise(n*1.05 + vec3(uCzas*0.22, uCzas*0.17, -uCzas*0.12));
  float b = snoise(n*2.7 - vec3(uCzas*0.31));
  return (a*0.27 + b*0.065) * uSila + sin(n.y*9.0 - uCzas*7.0) * 0.045 * uImpuls;
}
vec3 wypchnij(vec3 p){ vec3 n = normalize(p); return p + n * przesun(n); }`,
      )
      .replace(
        '#include <beginnormal_vertex>',
        `vec3 kN = normalize(position);
vec3 kT = normalize(cross(kN, abs(kN.y) < 0.98 ? vec3(0.0,1.0,0.0) : vec3(1.0,0.0,0.0)));
vec3 kB = normalize(cross(kN, kT));
vec3 kP0 = wypchnij(position);
vec3 kP1 = wypchnij(position + kT*0.012);
vec3 kP2 = wypchnij(position + kB*0.012);
vec3 objectNormal = normalize(cross(kP1 - kP0, kP2 - kP0));
vKY = kN.y;
#ifdef USE_TANGENT
vec3 objectTangent = vec3( tangent.xyz );
#endif`,
      )
      .replace('#include <begin_vertex>', 'vec3 transformed = kP0;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uKol1; uniform vec3 uKol2; varying float vKY;')
      .replace(
        '#include <tonemapping_fragment>',
        `float kF = pow(1.0 - clamp(abs(dot(normalize(normal), normalize(vViewPosition))), 0.0, 1.0), 2.2);
gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * mix(uKol1, uKol2, smoothstep(-0.8, 0.9, vKY)) * 1.6, 0.35);
gl_FragColor.rgb += mix(uKol1, uKol2, smoothstep(-0.6, 0.8, vKY)) * kF * 1.25;
#include <tonemapping_fragment>`,
      );
  };
  mat.customProgramCacheKey = () => 'kx-blob';
  return { mat, u };
}

function teksturaVoxel(k1, k2) {
  const c = document.createElement('canvas');
  c.width = c.height = 16;
  const g = c.getContext('2d');
  const a = new THREE.Color(k1);
  const b = new THREE.Color(k2);
  for (let y = 0; y < 16; y += 2)
    for (let x = 0; x < 16; x += 2) {
      const t = (Math.sin(x * 1.7 + y * 0.9) + Math.cos(y * 1.3 - x * 0.4)) * 0.25 + 0.5;
      const k = a.clone().lerp(b, t).multiplyScalar(0.55 + ((x * 7 + y * 13) % 5) * 0.1);
      g.fillStyle = `#${k.getHexString()}`;
      g.fillRect(x, y, 2, 2);
    }
  g.strokeStyle = 'rgba(255,255,255,.55)';
  g.lineWidth = 1;
  g.strokeRect(0.5, 0.5, 15, 15);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function teksturaOkna(k1, k2) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 340;
  const g = c.getContext('2d');
  g.fillStyle = '#0e0e15';
  g.fillRect(0, 0, 512, 340);
  g.fillStyle = '#1b1b26';
  g.fillRect(0, 0, 512, 40);
  ['#ff5f57', '#febc2e', '#28c840'].forEach((k, i) => {
    g.fillStyle = k;
    g.beginPath();
    g.arc(24 + i * 22, 20, 7, 0, Math.PI * 2);
    g.fill();
  });
  const gr = g.createLinearGradient(30, 0, 330, 0);
  gr.addColorStop(0, k1);
  gr.addColorStop(1, k2);
  g.fillStyle = gr;
  g.fillRect(34, 78, 290, 34);
  g.fillStyle = '#2a2a38';
  [140, 166].forEach((y, i) => g.fillRect(34, y, 420 - i * 120, 14));
  g.fillStyle = gr;
  g.fillRect(34, 206, 120, 38);
  g.fillStyle = '#1d1d29';
  [0, 1, 2].forEach((i) => g.fillRect(34 + i * 152, 266, 136, 54));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function kropka() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.3, 'rgba(255,255,255,.5)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function zaokraglonyProstokat(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

export function hero3d(kontener, { kolor1 = '#7b61ff', kolor2 = '#22d3ee' } = {}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: !dotyk, alpha: true, powerPreference: 'high-performance' });
  } catch {
    kontener.innerHTML = '<div class="orb-zapas"></div>';
    return null;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, dotyk ? 1.5 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  kontener.append(renderer.domElement);

  const scena = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scena.environment = env;
  pmrem.dispose();

  const kamera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  kamera.position.set(0, 0, 10);

  const swiat = new THREE.Group();
  scena.add(swiat);
  const srodek = new THREE.Group();
  swiat.add(srodek);

  // blob
  const { mat: matBlob, u } = materialBloba(kolor1, kolor2);
  const segmenty = dotyk ? 120 : 180;
  const blob = new THREE.Mesh(new THREE.SphereGeometry(1.45, segmenty, segmenty), matBlob);
  srodek.add(blob);

  // światła w kolorach marki – krążą wokół bloba
  const s1 = new THREE.PointLight(kolor1, 40, 12, 2);
  const s2 = new THREE.PointLight(kolor2, 40, 12, 2);
  const kier = new THREE.DirectionalLight(0xffffff, 1.2);
  kier.position.set(3, 4, 5);
  scena.add(s1, s2, kier, new THREE.AmbientLight(0xffffff, 0.15));

  // krążące obiekty
  const obiekty = [];
  const dodaj = (mesh, o) => {
    srodek.add(mesh);
    obiekty.push({ mesh, ...o });
  };
  const tekVoxel = teksturaVoxel(kolor1, kolor2);
  const kostka = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.62, 0.62), new THREE.MeshStandardMaterial({ map: tekVoxel, roughness: 0.55, metalness: 0.15 }));
  dodaj(kostka, { r: 2.55, kat: 0.4, v: 0.16, h: 0.75, obr: [0.5, 0.7, 0.2] });

  const matKryszt = new THREE.MeshPhysicalMaterial({ color: kolor1, metalness: 0.25, roughness: 0.08, flatShading: true, iridescence: 0.8, clearcoat: 1, emissive: new THREE.Color(kolor1).multiplyScalar(0.18) });
  const krysztal = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), matKryszt);
  krysztal.scale.y = 1.45;
  dodaj(krysztal, { r: 2.3, kat: 2.3, v: 0.13, h: -0.9, obr: [0.2, 1.1, 0] });

  const matTorus = new THREE.MeshPhysicalMaterial({ color: kolor2, metalness: 0.9, roughness: 0.18, clearcoat: 1 });
  const torus = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.12, 28, 72), matTorus);
  dodaj(torus, { r: 2.75, kat: 4.1, v: 0.11, h: 0.15, obr: [0.9, 0.4, 0.3] });

  const okno = new THREE.Group();
  const ramka = new THREE.Mesh(new THREE.ExtrudeGeometry(zaokraglonyProstokat(1.18, 0.82, 0.08), { depth: 0.05, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 3 }), new THREE.MeshPhysicalMaterial({ color: 0x15151d, metalness: 0.6, roughness: 0.3, clearcoat: 1 }));
  const ekran = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.74), new THREE.MeshBasicMaterial({ map: teksturaOkna(kolor1, kolor2), toneMapped: false }));
  ekran.position.z = 0.072;
  okno.add(ramka, ekran);
  okno.scale.setScalar(0.85);
  dodaj(okno, { r: 2.9, kat: 5.4, v: 0.09, h: 1.05, obr: [0.1, 0.35, 0.05], patrz: true });

  const znak = new THREE.Group();
  const matChrom = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 1, roughness: 0.12, clearcoat: 1 });
  const matZnak = new THREE.MeshPhysicalMaterial({ color: kolor1, metalness: 0.8, roughness: 0.2, clearcoat: 1, emissive: new THREE.Color(kolor1).multiplyScalar(0.25) });
  const belkaA = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.62, 8, 20), matZnak);
  belkaA.rotation.z = Math.PI / 4;
  const belkaB = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.62, 8, 20), matChrom);
  belkaB.rotation.z = -Math.PI / 4;
  belkaB.position.z = -0.08;
  znak.add(belkaA, belkaB);
  dodaj(znak, { r: 2.2, kat: 3.2, v: 0.15, h: 1.25, obr: [0.3, 0.9, 0.6] });

  const geoKulka = new THREE.SphereGeometry(0.11, 24, 24);
  [kolor1, kolor2, '#ffffff'].forEach((k, i) => dodaj(new THREE.Mesh(geoKulka, new THREE.MeshPhysicalMaterial({ color: k, metalness: 0.5, roughness: 0.15, clearcoat: 1 })), { r: 1.95 + i * 0.35, kat: 1.2 + i * 2.1, v: 0.22 - i * 0.04, h: -0.4 + i * 0.55, obr: [0, 0, 0] }));

  // cząsteczki w tle
  const ile = dotyk ? 220 : 480;
  const poz = new Float32Array(ile * 3);
  for (let i = 0; i < ile; i++) {
    const r = 4 + Math.random() * 7;
    const t = Math.random() * Math.PI * 2;
    const f = Math.acos(2 * Math.random() - 1);
    poz.set([r * Math.sin(f) * Math.cos(t), r * Math.cos(f) * 0.7, r * Math.sin(f) * Math.sin(t) - 3], i * 3);
  }
  const geoCz = new THREE.BufferGeometry();
  geoCz.setAttribute('position', new THREE.BufferAttribute(poz, 3));
  const matCz = new THREE.PointsMaterial({ size: 0.05, map: kropka(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: new THREE.Color(kolor2).lerp(new THREE.Color('#ffffff'), 0.5), opacity: 0.7 });
  const czastki = new THREE.Points(geoCz, matCz);
  scena.add(czastki);

  // ───────── układ, myszka, scroll ─────────
  let szer = 1;
  let wys = 1;
  let mobilny = false;
  function rozmiar() {
    szer = kontener.clientWidth || innerWidth;
    wys = kontener.clientHeight || innerHeight;
    renderer.setSize(szer, wys, false);
    kamera.aspect = szer / wys;
    mobilny = kamera.aspect < 1.05;
    kamera.fov = mobilny ? 48 : 35;
    kamera.updateProjectionMatrix();
    // komputer: blob z prawej (im szerszy ekran, tym dalej od tekstu); telefon: blob na środku własnej strefy nad tekstem
    srodek.position.set(mobilny ? 0 : Math.min(3.5, 1.3 + kamera.aspect * 1.08), mobilny ? 0.2 : 0.55, 0);
    srodek.scale.setScalar(0.9);
  }
  rozmiar();
  const ro = new ResizeObserver(rozmiar);
  ro.observe(kontener);

  const mysz = { x: 0, y: 0, tx: 0, ty: 0, szybkosc: 0 };
  let px = 0;
  let py = 0;
  const naRuch = (e) => {
    const nx = (e.clientX / innerWidth) * 2 - 1;
    const ny = (e.clientY / innerHeight) * 2 - 1;
    mysz.szybkosc = Math.min(1.5, mysz.szybkosc + Math.hypot(nx - px, ny - py) * 2.2);
    px = nx;
    py = ny;
    mysz.tx = nx;
    mysz.ty = ny;
  };
  addEventListener('pointermove', naRuch, { passive: true });

  const ray = new THREE.Raycaster();
  const naKlik = (e) => {
    const r = renderer.domElement.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), kamera);
    if (ray.intersectObject(blob).length) u.uImpuls.value = 1;
  };
  renderer.domElement.addEventListener('pointerdown', naKlik);

  // ───────── pętla ─────────
  const zegar = new THREE.Clock();
  let widoczny = true;
  let dziala = false;
  let czas = 0;
  function klatka() {
    if (!dziala) return;
    requestAnimationFrame(klatka);
    const dt = Math.min(zegar.getDelta(), 0.05);
    czas += dt;
    const p = Math.min(1.2, scrollY / innerHeight);
    mysz.x += (mysz.tx - mysz.x) * 0.05;
    mysz.y += (mysz.ty - mysz.y) * 0.05;
    mysz.szybkosc *= 0.94;
    u.uCzas.value = czas;
    u.uSila.value += (1 + mysz.szybkosc * 0.9 - u.uSila.value) * 0.08;
    u.uImpuls.value *= 0.965;

    swiat.rotation.y = mysz.x * 0.32;
    swiat.rotation.x = mysz.y * 0.16;
    blob.rotation.y = czas * 0.12;
    blob.rotation.z = czas * 0.05;
    const skala = 1 + u.uImpuls.value * 0.06 + Math.sin(czas * 1.4) * 0.01;
    blob.scale.setScalar(skala);

    for (const o of obiekty) {
      const kat = o.kat + czas * o.v;
      o.mesh.position.set(Math.cos(kat) * o.r, o.h + Math.sin(czas * 0.9 + o.kat * 3) * 0.14, Math.sin(kat) * o.r * 0.55);
      if (o.patrz) {
        o.mesh.rotation.y = -kat * 0.2 + 0.4 + mysz.x * 0.2;
        o.mesh.rotation.x = Math.sin(czas * 0.6) * 0.12;
      } else {
        o.mesh.rotation.x += dt * o.obr[0];
        o.mesh.rotation.y += dt * o.obr[1];
        o.mesh.rotation.z += dt * o.obr[2];
      }
    }
    s1.position.set(Math.cos(czas * 0.6) * 3.2 + srodek.position.x, Math.sin(czas * 0.4) * 2, 2.6);
    s2.position.set(Math.cos(czas * 0.5 + 3) * 3.2 + srodek.position.x, Math.cos(czas * 0.45) * 2, -1.5);
    czastki.rotation.y = czas * 0.015;
    czastki.rotation.x = mysz.y * 0.05;

    kamera.position.y = -p * 1.6;
    kamera.position.z = 10 + p * 1.5;
    kamera.lookAt(0, -p * 1.2, 0);
    renderer.domElement.style.opacity = String(Math.max(0, 1 - p * 0.9));
    renderer.render(scena, kamera);
  }
  function wznow() {
    if (dziala || !widoczny || document.hidden) return;
    dziala = true;
    zegar.getDelta();
    klatka();
  }
  const zatrzymaj = () => (dziala = false);

  const io = new IntersectionObserver(([w]) => {
    widoczny = w.isIntersecting;
    if (widoczny && ruchOk) wznow();
    else zatrzymaj();
  });
  io.observe(kontener);
  const naWidocznosc = () => (document.hidden ? zatrzymaj() : ruchOk && wznow());
  document.addEventListener('visibilitychange', naWidocznosc);

  // pierwsza klatka od razu (bez ruchu przy „ogranicz animacje”)
  czas = 2;
  renderer.render(scena, kamera);
  if (ruchOk) wznow();
  else {
    dziala = true;
    klatka();
    dziala = false;
  }

  return {
    ustawKolory(k1, k2) {
      u.uKol1.value.set(k1);
      u.uKol2.value.set(k2);
      s1.color.set(k1);
      s2.color.set(k2);
      matKryszt.color.set(k1);
      matKryszt.emissive.set(k1).multiplyScalar(0.18);
      matTorus.color.set(k2);
      matZnak.color.set(k1);
      matZnak.emissive.set(k1).multiplyScalar(0.25);
      matCz.color.set(k2).lerp(new THREE.Color('#ffffff'), 0.5);
      kostka.material.map = teksturaVoxel(k1, k2);
      ekran.material.map = teksturaOkna(k1, k2);
      kostka.material.needsUpdate = ekran.material.needsUpdate = true;
      if (!dziala) renderer.render(scena, kamera);
    },
    zniszcz() {
      zatrzymaj();
      io.disconnect();
      ro.disconnect();
      removeEventListener('pointermove', naRuch);
      document.removeEventListener('visibilitychange', naWidocznosc);
      renderer.dispose();
      env.dispose();
    },
  };
}
