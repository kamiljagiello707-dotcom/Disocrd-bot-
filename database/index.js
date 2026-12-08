// Prosta baza JSON: get / set / update / delete / all. Zapis atomowy (plik tymczasowy + rename).
const fs = require('node:fs');
const path = require('node:path');

const FILE = process.env.DB_FILE || path.join(__dirname, '..', 'data', 'db.json');
let data = null;

function load() {
  if (data) return data;
  try {
    data = JSON.parse(fs.readFileSync(FILE, 'utf8'));
  } catch {
    data = {};
  }
  return data;
}

function save() {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  const tmp = `${FILE}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
  fs.renameSync(tmp, FILE);
}

const clone = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));

function get(key, fallback = undefined) {
  const v = load()[key];
  return v === undefined ? fallback : clone(v);
}

function set(key, value) {
  load()[key] = clone(value);
  save();
  return value;
}

// update(key, (stara) => nowa) – zwraca nową wartość.
function update(key, fn, fallback = undefined) {
  const next = fn(get(key, fallback));
  return set(key, next);
}

function del(key) {
  delete load()[key];
  save();
}

// Wszystkie wpisy z danym prefiksem, np. all('ticket:').
function all(prefix = '') {
  return Object.entries(load()).filter(([k]) => k.startsWith(prefix)).map(([k, v]) => [k, clone(v)]);
}

// Tylko do testów.
function reset() {
  data = {};
}

module.exports = { get, set, update, delete: del, all, reset };
