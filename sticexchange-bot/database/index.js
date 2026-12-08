// Prosta baza danych oparta na plikach JSON – jeden plik na funkcję
// (data/<funkcja>.json). Nie wymaga instalowania serwera bazy danych.
//
//   const user = ctx.db.get(`${guildId}:${userId}`, { points: 0 });
//   ctx.db.set(`${guildId}:${userId}`, { points: user.points + 1 });
//   ctx.db.update('counter', (n) => n + 1, 0);

const fs = require('node:fs');
const path = require('node:path');
const config = require('../config');

const DATA_DIR = path.resolve(__dirname, '..', config.dataDir || './data');
const collections = new Map();

class Collection {
  constructor(name) {
    if (!/^[\w-]+$/.test(name)) throw new Error(`Nieprawidłowa nazwa kolekcji: ${name}`);
    this.name = name;
    this.file = path.join(DATA_DIR, `${name}.json`);
    this.data = this.#load();
  }

  #load() {
    try {
      return JSON.parse(fs.readFileSync(this.file, 'utf8'));
    } catch (error) {
      if (error.code !== 'ENOENT') throw new Error(`Uszkodzony plik bazy ${this.file}: ${error.message}`);
      return {};
    }
  }

  save() {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const tmp = `${this.file}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(this.data, null, 2));
    fs.renameSync(tmp, this.file); // zapis atomowy – brak uszkodzeń przy awarii
  }

  has(key) {
    return Object.hasOwn(this.data, key);
  }

  get(key, fallback = undefined) {
    return this.has(key) ? this.data[key] : fallback;
  }

  set(key, value) {
    this.data[key] = value;
    this.save();
    return value;
  }

  update(key, updater, fallback = undefined) {
    return this.set(key, updater(this.get(key, fallback)));
  }

  delete(key) {
    const existed = this.has(key);
    if (existed) {
      delete this.data[key];
      this.save();
    }
    return existed;
  }

  keys() {
    return Object.keys(this.data);
  }

  entries() {
    return Object.entries(this.data);
  }

  filter(predicate) {
    return this.entries().filter(([key, value]) => predicate(value, key));
  }

  clear() {
    this.data = {};
    this.save();
  }
}

function collection(name) {
  if (!collections.has(name)) collections.set(name, new Collection(name));
  return collections.get(name);
}

module.exports = { collection, Collection };
