import "server-only";
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";

/* SQLite wbudowany w Node 22+, bez natywnych paczek. Jeden plik bazy w DATA_DIR. */

export const DATA_DIR = path.resolve(/*turbopackIgnore: true*/ process.env.DATA_DIR || "./data");
export const UPLOAD_DIR = path.join(DATA_DIR, "uploads");

const g = globalThis as unknown as { __db?: DatabaseSync };

function open() {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  const db = new DatabaseSync(path.join(DATA_DIR, "7code.db"));
  db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;");
  migrate(db);
  return db;
}

export function db() {
  if (!g.__db) g.__db = open();
  return g.__db;
}

const migrations: string[] = [
  `
  CREATE TABLE users (
    id INTEGER PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    name TEXT,
    discord TEXT,
    role TEXT NOT NULL DEFAULT 'client',
    created_at INTEGER NOT NULL,
    last_login_at INTEGER
  );
  CREATE TABLE login_codes (
    id INTEGER PRIMARY KEY,
    email TEXT NOT NULL,
    code_hash TEXT NOT NULL,
    token_hash TEXT NOT NULL UNIQUE,
    next_path TEXT,
    attempts INTEGER NOT NULL DEFAULT 0,
    expires_at INTEGER NOT NULL,
    used_at INTEGER,
    created_at INTEGER NOT NULL,
    ip TEXT
  );
  CREATE INDEX login_codes_email ON login_codes(email, created_at);
  CREATE TABLE sessions (
    id TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at INTEGER NOT NULL,
    last_seen_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL,
    user_agent TEXT,
    ip TEXT
  );
  CREATE INDEX sessions_user ON sessions(user_id);
  CREATE TABLE orders (
    id INTEGER PRIMARY KEY,
    number INTEGER NOT NULL UNIQUE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    bot_type TEXT NOT NULL,
    features TEXT NOT NULL DEFAULT '[]',
    hosting INTEGER NOT NULL DEFAULT 0,
    budget TEXT,
    deadline TEXT,
    description TEXT NOT NULL,
    discord TEXT,
    server_size TEXT,
    estimate_min INTEGER,
    estimate_max INTEGER,
    status TEXT NOT NULL DEFAULT 'nowe',
    price INTEGER,
    price_note TEXT,
    price_accepted_at INTEGER,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX orders_user ON orders(user_id, created_at);
  CREATE INDEX orders_status ON orders(status);
  CREATE TABLE order_events (
    id INTEGER PRIMARY KEY,
    order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    author_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    kind TEXT NOT NULL,
    body TEXT,
    meta TEXT,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX order_events_order ON order_events(order_id, created_at);
  CREATE TABLE projects (
    id INTEGER PRIMARY KEY,
    slug TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    summary TEXT NOT NULL,
    body TEXT NOT NULL DEFAULT '',
    tags TEXT NOT NULL DEFAULT '[]',
    stack TEXT NOT NULL DEFAULT '[]',
    stats TEXT NOT NULL DEFAULT '[]',
    link TEXT,
    cover TEXT,
    featured INTEGER NOT NULL DEFAULT 0,
    published INTEGER NOT NULL DEFAULT 1,
    sort INTEGER NOT NULL DEFAULT 0,
    year INTEGER,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  `,
  // 2: odczytane wiadomości (kropka „nowe” w panelach)
  `
  ALTER TABLE orders ADD COLUMN client_seen_at INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE orders ADD COLUMN admin_seen_at INTEGER NOT NULL DEFAULT 0;
  `,
];

function migrate(d: DatabaseSync) {
  const row = d.prepare("PRAGMA user_version").get() as { user_version: number };
  let v = row.user_version;
  while (v < migrations.length) {
    d.exec("BEGIN");
    try {
      d.exec(migrations[v]);
      d.exec(`PRAGMA user_version = ${v + 1}`);
      d.exec("COMMIT");
    } catch (e) {
      d.exec("ROLLBACK");
      throw e;
    }
    if (v === 0) seed(d);
    v++;
  }
}

function seed(d: DatabaseSync) {
  const now = Date.now();
  const ins = d.prepare(
    `INSERT INTO projects (slug,title,category,summary,body,tags,stack,stats,link,featured,published,sort,year,created_at,updated_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
  );
  const projects = [
    {
      slug: "futureshop-tickets",
      title: "FutureShop Tickets",
      category: "Tickety",
      summary: "Bot ticketów w nowym układzie wiadomości Discorda: menu kategorii, formularze, prywatne kanały i transkrypty HTML.",
      body: [
        "Klient wybiera kategorię z menu (zamówienie, pomoc, reklamacja, partnerstwo, odbiór nagrody) i wypełnia krótki formularz. Bot zakłada prywatny kanał widoczny tylko dla niego i obsługi.",
        "Obsługa ma pod ręką menu akcji: przejęcie, przypomnienie klientowi, dodanie lub usunięcie osoby, transkrypt i zamknięcie z powodem.",
        "Po zamknięciu klient dostaje w wiadomości prywatnej transkrypt HTML w stylu Discorda i prośbę o ocenę od 1 do 5. Oceny trafiają na kanał logów.",
      ].join("\n\n"),
      tags: ["Components V2", "Modale", "Transkrypty"],
      stack: ["discord.js v14", "Node.js", "Components V2"],
      stats: [
        { label: "kategorie ticketów", value: "5" },
        { label: "akcji w menu", value: "7" },
        { label: "transkrypt", value: "HTML" },
      ],
      featured: 1,
      year: 2026,
    },
    {
      slug: "bublebot-strona",
      title: "BubleBot",
      category: "Strony",
      summary: "Strona bota ticketowego z bańkami w WebGL, konfiguratorem panelu na żywo i symulowanym terminalem.",
      body: [
        "Czarna scena z mydlanymi bańkami, które można przebijać. Pod spodem konfigurator: zmiana nazwy, koloru i kategorii od razu odświeża podgląd wiadomości i gotowy plik config.js.",
        "Do tego zakładki z kodem, terminal z komendami bota, schemat przepływu zgłoszenia i FAQ.",
      ].join("\n\n"),
      tags: ["WebGL", "Konfigurator", "Landing"],
      stack: ["HTML", "CSS", "WebGL"],
      stats: [
        { label: "plik", value: "1" },
        { label: "konfigurator", value: "live" },
      ],
      featured: 1,
      year: 2026,
    },
    {
      slug: "nightshop-strona",
      title: "NightShop Tickets",
      category: "Strony",
      summary: "Strona promocyjna bota ticketów z trójwymiarową sceną i opisem funkcji krok po kroku.",
      body: "Jednostronicowa prezentacja bota: scena 3D w tle, sekcje z funkcjami i instrukcją dodania bota na serwer.",
      tags: ["3D", "Landing"],
      stack: ["HTML", "CSS", "Three.js"],
      stats: [{ label: "plik", value: "1" }],
      featured: 0,
      year: 2026,
    },
  ];
  projects.forEach((p, i) =>
    ins.run(
      p.slug, p.title, p.category, p.summary, p.body,
      JSON.stringify(p.tags), JSON.stringify(p.stack), JSON.stringify(p.stats),
      null, p.featured, 1, i, p.year, now - i * 1000, now - i * 1000,
    ),
  );
}

export function tx<T>(fn: () => T): T {
  const d = db();
  d.exec("BEGIN IMMEDIATE");
  try {
    const r = fn();
    d.exec("COMMIT");
    return r;
  } catch (e) {
    d.exec("ROLLBACK");
    throw e;
  }
}

export function parseJson<T>(v: unknown, fallback: T): T {
  if (typeof v !== "string") return fallback;
  try {
    return JSON.parse(v) as T;
  } catch {
    return fallback;
  }
}
