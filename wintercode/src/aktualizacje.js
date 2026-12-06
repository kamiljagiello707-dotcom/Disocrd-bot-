// ❄️ WinterCode︲AUTO-AKTUALIZACJE – bot sam zagląda na GitHuba (co 10 min) i jak jest nowa wersja:
// 1. ściąga TYLKO zmienione pliki (każdy sprawdza sumą sha, pliki .js – składnią, .json – czy się czyta),
// 2. robi kopię starych plików w data/kopie-aktualizacji/, podmienia, a jak zmieniły się paczki – sam robi npm install,
// 3. restartuje się w kilka sekund (src/nadzorca.js). Nowa wersja padnie przy starcie → nadzorca wraca do kopii.
// Folder data/ i plik .env nigdy nie są ruszane. Ręcznie: „Ustawienia Bota” → Aktualizacje.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFile } = require('child_process');
const config = require('./config.js');
const settings = require('./settings.js');
const N = require('./nadzorca.js');

const C = () => ({ enabled: true, repo: '', folder: '', branch: 'auto', checkMin: 10, ...(config.update || {}) });
const teraz = () => Math.floor(Date.now() / 1000);
const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
const krotki = (v) => (v?.sha ? v.sha.slice(0, 7) : null);

// ───────────── GitHub ─────────────
// token (GITHUB_TOKEN w .env) tylko dla prywatnego repo – zły / obcy token = pytamy jeszcze raz bez niego
let bezTokena = false;
const naglowki = (extra = {}) => ({
  'User-Agent': 'WinterCode-bot',
  Accept: 'application/vnd.github+json',
  ...(process.env.GITHUB_TOKEN && !bezTokena ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}),
  ...extra,
});
async function api(sciezka, etag) {
  let r = await fetch(`https://api.github.com/repos/${C().repo}${sciezka}`, { headers: naglowki(etag ? { 'If-None-Match': etag } : {}), signal: AbortSignal.timeout(20000) });
  if (r.status === 401 && process.env.GITHUB_TOKEN && !bezTokena) {
    bezTokena = true;
    r = await fetch(`https://api.github.com/repos/${C().repo}${sciezka}`, { headers: naglowki(etag ? { 'If-None-Match': etag } : {}), signal: AbortSignal.timeout(20000) });
  }
  if (r.status === 304) return { niezmienione: true };
  if (!r.ok) {
    const limit = r.status === 403 || r.status === 429;
    throw Object.assign(new Error(limit ? 'limit GitHuba - spróbuję za chwilę' : `GitHub odpowiedział ${r.status}`), { limit });
  }
  return { dane: await r.json(), etag: r.headers.get('etag') };
}

// najnowszy commit, który zmienił folder bota na danej gałęzi / od danego commita
async function commitFolderu(od) {
  const r = await api(`/commits?sha=${encodeURIComponent(od)}&path=${encodeURIComponent(C().folder)}&per_page=1`);
  const k = r.dane?.[0];
  if (!k) return null;
  return {
    sha: k.sha,
    tree: k.commit.tree.sha,
    date: Math.floor(new Date(k.commit.committer?.date || k.commit.author?.date || 0).getTime() / 1000),
    msg: String(k.commit.message || '').split('\n')[0].slice(0, 120),
  };
}
const nowszy = (a, b) => (!a ? b : !b ? a : b.date > a.date ? b : a);

// najnowsza wersja bota. „auto” = z ostatnich pushy na dowolną gałąź (1 zapytanie, a jak nic nowego – 304 z ETagiem),
// potem tylko dla nowych pushy pytamy, kiedy ostatnio zmienił się folder bota. Mieści się w limicie GitHuba bez tokena.
async function najnowsza(stan) {
  const c = C();
  stan.gh ||= {};
  if (c.branch && c.branch !== 'auto') {
    const k = await commitFolderu(c.branch);
    stan.gh.best = k ? { ...k, branch: c.branch } : null;
    return stan.gh.best;
  }
  let r;
  try {
    r = await api('/activity?per_page=30', stan.gh.etag);
  } catch (e) {
    if (e.limit) throw e;
    return zGalezi(stan); // zapas: lista gałęzi zamiast listy pushy
  }
  if (r.niezmienione) return stan.gh.best || null;
  stan.gh.etag = r.etag;
  stan.gh.seen ||= [];
  const pushe = (r.dane || [])
    .filter((x) => x.after && !/^0+$/.test(x.after) && x.activity_type !== 'branch_deletion' && String(x.ref || '').startsWith('refs/heads/'))
    .map((x) => ({ sha: x.after, branch: x.ref.slice(11), ts: Math.floor(new Date(x.timestamp).getTime() / 1000) }))
    .sort((x, y) => y.ts - x.ts);
  let best = stan.gh.best || null;
  for (const p of pushe) {
    if (best && p.ts < best.date) break; // starszy push nie może mieć nowszej wersji bota
    if (stan.gh.seen.includes(p.sha)) continue;
    const k = await commitFolderu(p.sha);
    stan.gh.seen = [...stan.gh.seen, p.sha].slice(-100);
    if (k) best = stan.gh.best = nowszy(best, { ...k, branch: p.branch });
  }
  return best;
}
// zapas: najnowsza wersja z końcówek gałęzi (każdą końcówkę sprawdzamy tylko raz)
async function zGalezi(stan) {
  const r = await api('/branches?per_page=100', stan.gh.etagB);
  if (r.niezmienione) return stan.gh.best || null;
  stan.gh.etagB = r.etag;
  stan.gh.seen ||= [];
  let best = stan.gh.best || null;
  for (const b of r.dane || []) {
    const head = b.commit?.sha;
    if (!head || stan.gh.seen.includes(head)) continue;
    const k = await commitFolderu(head);
    stan.gh.seen = [...stan.gh.seen, head].slice(-100);
    if (k) best = stan.gh.best = nowszy(best, { ...k, branch: b.name });
  }
  return best;
}

// czy „najnowsza” to faktycznie coś nowego (nie cofamy się do starszej wersji i omijamy te, które już padły)
const jestNowa = (stan) => {
  const l = stan.latest;
  if (!l) return false;
  if ((stan.bad || []).includes(l.sha)) return false;
  if (stan.installed?.sha === l.sha) return false;
  return !stan.installed?.date || l.date >= stan.installed.date;
};

// ───────────── pliki ─────────────
const POMIN = (rel) => rel === '.env' || (rel.startsWith('.env') && rel !== '.env.example') || /^(data|node_modules)\//.test(rel) || rel.endsWith('.tmp');
const blobSha = (buf) => crypto.createHash('sha1').update(`blob ${buf.length}\0`).update(buf).digest('hex');
function lokalny(rel) {
  try {
    return blobSha(fs.readFileSync(N.wBocie(rel)));
  } catch {
    return null;
  }
}
// co trzeba ściągnąć: pliki, których suma różni się od tej na GitHubie + co zniknęło z nowej wersji
async function plan(latest, stan) {
  const { dane } = await api(`/git/trees/${latest.tree}?recursive=1`);
  if (dane.truncated) throw new Error('lista plików z GitHuba jest niepełna');
  const pref = `${C().folder}/`;
  const pliki = dane.tree
    .filter((x) => x.type === 'blob' && x.path.startsWith(pref))
    .map((x) => ({ rel: x.path.slice(pref.length), sha: x.sha, src: x.path }))
    .filter((x) => !POMIN(x.rel));
  if (!pliki.some((x) => x.rel === 'src/index.js')) throw new Error('w tej wersji brakuje src/index.js');
  const nowe = new Set(pliki.map((x) => x.rel));
  return {
    pliki,
    zmiany: pliki.filter((x) => lokalny(x.rel) !== x.sha),
    usuniete: (stan.managed || []).filter((rel) => !nowe.has(rel) && !POMIN(rel) && fs.existsSync(N.wBocie(rel))),
  };
}
async function pobierz(latest, x) {
  const url = `https://raw.githubusercontent.com/${C().repo}/${latest.sha}/${x.src.split('/').map(encodeURIComponent).join('/')}`;
  for (let proba = 1; ; proba += 1) {
    try {
      const r = await fetch(url, { headers: naglowki(), signal: AbortSignal.timeout(60000) });
      if (!r.ok) throw new Error(`${x.rel}: ${r.status}`);
      const buf = Buffer.from(await r.arrayBuffer());
      if (blobSha(buf) !== x.sha) throw new Error(`${x.rel}: plik przyszedł uszkodzony`);
      return buf;
    } catch (e) {
      if (proba >= 3) throw e;
      await sleep(1500 * proba);
    }
  }
}
const sprawdzSkladnie = (plik) =>
  new Promise((ok, zle) => execFile(process.execPath, ['--check', plik], { timeout: 30000 }, (e, _o, err) => (e ? zle(new Error(`błąd w ${path.basename(plik)}: ${String(err || e.message).split('\n').find((l) => l.trim()) || ''}`)) : ok())));
const npmInstall = () =>
  new Promise((ok, zle) =>
    execFile(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['install', '--omit=dev', '--no-audit', '--no-fund'], { cwd: N.ROOT, timeout: 5 * 60 * 1000 }, (e) => (e ? zle(e) : ok())),
  );
const paczki = (buf) => {
  try {
    const j = JSON.parse(String(buf));
    return JSON.stringify([j.dependencies || {}, j.optionalDependencies || {}]);
  } catch {
    return '';
  }
};
// stare kopie: zostają 3 ostatnie
function sprzatnijKopie() {
  const dir = path.join(N.DATA, 'kopie-aktualizacji');
  if (!fs.existsSync(dir)) return;
  const lista = fs.readdirSync(dir).sort((a, b) => Number(a.split('-').pop()) - Number(b.split('-').pop()));
  for (const x of lista.slice(0, -3)) fs.rmSync(path.join(dir, x), { recursive: true, force: true });
}

// ───────────── sprawdź / zainstaluj ─────────────
async function sprawdz() {
  const stan = N.czytaj();
  try {
    stan.latest = await najnowsza(stan);
    stan.blad = null;
  } catch (e) {
    stan.blad = e.message;
  }
  stan.lastCheck = teraz();
  N.zapisz(stan);
  return info(stan);
}

let trwa = false;
async function zastosuj({ przez = null } = {}) {
  if (trwa || N.czytaj().pending) return { status: 'trwa' };
  trwa = true;
  const tmp = path.join(N.DATA, 'aktualizacja-tmp');
  try {
    const stan = N.czytaj();
    const latest = stan.latest;
    if (!latest) return { status: 'brak' };
    const p = await plan(latest, stan);
    if (!p.zmiany.length && !p.usuniete.length) {
      stan.installed = latest;
      stan.managed = p.pliki.map((x) => x.rel);
      N.zapisz(stan);
      return { status: 'aktualna', latest };
    }
    const bufory = new Map();
    for (let i = 0; i < p.zmiany.length; i += 4) await Promise.all(p.zmiany.slice(i, i + 4).map(async (x) => bufory.set(x.rel, await pobierz(latest, x))));
    // nowe pliki .js muszą się dać wczytać, .json – przeczytać (inaczej nic nie ruszamy)
    fs.rmSync(tmp, { recursive: true, force: true });
    for (const [rel, buf] of bufory) {
      if (rel.endsWith('.json')) JSON.parse(String(buf));
      if (!rel.endsWith('.js')) continue;
      const f = path.join(tmp, ...rel.split('/'));
      fs.mkdirSync(path.dirname(f), { recursive: true });
      fs.writeFileSync(f, buf);
      await sprawdzSkladnie(f);
    }
    fs.rmSync(tmp, { recursive: true, force: true });
    const deps = bufory.has('package.json') && paczki(bufory.get('package.json')) !== paczki(fs.existsSync(N.wBocie('package.json')) ? fs.readFileSync(N.wBocie('package.json')) : '');
    // kopia starych plików → dopiero potem podmiana
    const backup = `kopie-aktualizacji/${latest.sha.slice(0, 7)}-${Date.now()}`;
    const changed = [];
    const added = [];
    for (const rel of bufory.keys()) (fs.existsSync(N.wBocie(rel)) ? changed : added).push(rel);
    for (const rel of [...changed, ...p.usuniete]) {
      const z = path.join(N.DATA, backup, ...rel.split('/'));
      fs.mkdirSync(path.dirname(z), { recursive: true });
      fs.copyFileSync(N.wBocie(rel), z);
    }
    stan.pending = { from: stan.installed || null, to: latest, backup, changed, added, deleted: p.usuniete, deps, managed: p.pliki.map((x) => x.rel), przez, at: teraz() };
    N.zapisz(stan);
    try {
      for (const [rel, buf] of bufory) {
        const f = N.wBocie(rel);
        fs.mkdirSync(path.dirname(f), { recursive: true });
        fs.writeFileSync(`${f}.tmp`, buf);
        fs.renameSync(`${f}.tmp`, f);
      }
      for (const rel of p.usuniete) fs.rmSync(N.wBocie(rel), { force: true });
      if (deps) await npmInstall();
    } catch (e) {
      N.cofnij(stan, e.message);
      stan.result.zgloszone = true;
      N.zapisz(stan);
      return { status: 'blad', powod: deps ? 'npm install się nie udał' : e.message };
    }
    return { status: 'gotowe', latest, from: stan.pending.from, pliki: changed.length + added.length, usuniete: p.usuniete.length, deps };
  } catch (e) {
    fs.rmSync(tmp, { recursive: true, force: true });
    const stan = N.czytaj();
    if (stan.latest?.sha) {
      stan.fails ||= {};
      stan.fails[stan.latest.sha] = (stan.fails[stan.latest.sha] || 0) + 1;
      if (stan.fails[stan.latest.sha] >= 3) stan.bad = [...new Set([...(stan.bad || []), stan.latest.sha])].slice(-20);
      N.zapisz(stan);
    }
    return { status: 'blad', powod: e.message };
  } finally {
    trwa = false;
  }
}

// ───────────── restart, potwierdzenie, logi ─────────────
// pod nadzorcą (albo pm2) bot restartuje się sam; bez nadzorcy pliki są podmienione, ale restart robisz Ty
const nadzorowany = () => Boolean(process.env.WC_DZIECKO || process.env.pm_id !== undefined);
async function restart(client) {
  await sleep(1500); // logi i odpowiedzi zdążą wyjść
  await Promise.resolve(client?.destroy?.()).catch(() => {});
  process.exit(process.env.WC_DZIECKO ? N.KOD_AKTUALIZACJI : 1);
}

const serwer = (client) => client?.guilds?.cache?.get(config.guildId) || client?.guilds?.cache?.first();
function logWiersze(ui, v, extra = []) {
  return [
    ui.row(ui.e('rocket'), 'Wersja', `${v.from?.sha ? `${ui.code(krotki(v.from))} → ` : ''}${ui.code(krotki(v.to))}`),
    v.to?.msg ? ui.row(ui.e('info'), 'Co Nowego', ui.code(ui.tnij(v.to.msg, 100))) : null,
    ...extra,
  ].filter(Boolean);
}

// 1 min po starcie: nowa wersja żyje → zapisujemy jako zainstalowaną (wcześniej nadzorca może ją jeszcze cofnąć)
async function potwierdz(client) {
  const ui = require('./style/ui.js');
  const { log } = require('./logs.js');
  const stan = N.czytaj();
  if (stan.pending) {
    const p = stan.pending;
    stan.installed = p.to;
    stan.managed = p.managed;
    stan.pending = null;
    stan.result = { status: 'ok', from: p.from, to: p.to, at: teraz(), zgloszone: true };
    N.zapisz(stan);
    sprzatnijKopie();
    console.log(`✅ Aktualizacja zainstalowana: ${krotki(p.to)} (${p.to?.msg || ''})`);
    return log(
      serwer(client),
      'Bot Zaktualizowany',
      logWiersze(ui, p, [
        ui.row(ui.e('folder'), 'Zmienione Pliki', ui.code((p.changed?.length || 0) + (p.added?.length || 0) + (p.deleted?.length || 0))),
        ui.row(ui.e('support'), 'Kto', p.przez ? `<@${p.przez}>` : ui.code('auto')),
      ]),
    ).catch(() => {});
  }
  if (stan.result && !stan.result.zgloszone) {
    stan.result.zgloszone = true;
    N.zapisz(stan);
    if (stan.result.status === 'rollback') {
      console.error(`⚠️ Aktualizacja ${krotki(stan.result.to)} cofnięta: ${stan.result.powod}`);
      return log(serwer(client), 'Aktualizacja Cofnięta', logWiersze(ui, stan.result, [ui.row(ui.e('warn'), 'Powód', ui.code(stan.result.powod || 'bot się wywalił przy starcie'))])).catch(() => {});
    }
  }
  return null;
}

// aktualizacja + log + restart (wspólne dla auto i przycisku)
async function wykonaj(client, { przez = null } = {}) {
  const ui = require('./style/ui.js');
  const { log } = require('./logs.js');
  const w = await zastosuj({ przez });
  if (w.status === 'gotowe') {
    console.log(`🔄 Nowa wersja ${krotki(w.latest)} wgrana (${w.pliki} plików) – restart...`);
    await log(
      serwer(client),
      'Aktualizacja',
      logWiersze(ui, { from: w.from, to: w.latest }, [
        ui.row(ui.e('folder'), 'Pliki', ui.code(w.pliki + w.usuniete)),
        w.deps ? ui.row(ui.e('package'), 'Paczki', ui.code('npm install - zrobione')) : null,
        ui.row(ui.e('support'), 'Kto', przez ? `<@${przez}>` : ui.code('auto')),
        ui.row(ui.e('refresh'), 'Restart', ui.code(nadzorowany() ? 'za kilka sekund' : 'zrestartuj bota na hostingu')),
      ].filter(Boolean)),
    ).catch(() => {});
    if (nadzorowany()) restart(client);
  } else if (w.status === 'blad') {
    console.error('⚠️ Aktualizacja nie wyszła:', w.powod);
    await log(serwer(client), 'Aktualizacja Nieudana', [ui.row(ui.e('warn'), 'Powód', ui.code(ui.tnij(w.powod, 150))), ui.row(ui.e('info'), 'Bot', ui.code('działa dalej na starej wersji'))]).catch(() => {});
  }
  return { ...w, restart: w.status === 'gotowe' && nadzorowany() };
}

// automat: co X min sprawdź, a jak jest nowa wersja (i auto włączone) – zainstaluj
async function auto(client) {
  if (!C().enabled || !C().repo || settings.get('update').auto === false) return null;
  const i = await sprawdz();
  return i.nowa ? wykonaj(client) : null;
}
function start(client) {
  setTimeout(() => potwierdz(client).catch((e) => console.error('⚠️ Aktualizacje:', e.message)), 60 * 1000).unref?.();
  if (!C().enabled || !C().repo) return;
  const krok = () => auto(client).catch((e) => console.error('⚠️ Aktualizacje:', e.message));
  setTimeout(krok, 2 * 60 * 1000).unref?.();
  setInterval(krok, Math.max(5, C().checkMin) * 60 * 1000).unref?.();
}

// stan do panelu
function info(stan = N.czytaj()) {
  return {
    installed: stan.installed || null,
    latest: stan.latest || null,
    nowa: jestNowa(stan),
    pending: Boolean(stan.pending),
    lastCheck: stan.lastCheck || null,
    blad: stan.blad || null,
    auto: C().enabled && settings.get('update').auto !== false,
    wlaczone: Boolean(C().enabled && C().repo),
    checkMin: Math.max(5, C().checkMin),
    nadzor: nadzorowany(),
  };
}

module.exports = { najnowsza, plan, sprawdz, zastosuj, wykonaj, potwierdz, auto, start, info, restart, blobSha, POMIN, krotki };
