import "server-only";
import { db, parseJson } from "./db";

/* ---------- typy ---------- */

export type Order = {
  id: number;
  number: number;
  user_id: number;
  title: string;
  bot_type: string;
  features: string[];
  hosting: boolean;
  budget: string | null;
  deadline: string | null;
  description: string;
  discord: string | null;
  server_size: string | null;
  estimate_min: number | null;
  estimate_max: number | null;
  status: string;
  price: number | null;
  price_note: string | null;
  price_accepted_at: number | null;
  created_at: number;
  updated_at: number;
  client_seen_at: number;
  admin_seen_at: number;
  email?: string;
  user_name?: string | null;
  last_event_at?: number;
  unread?: number;
};

export type OrderEvent = {
  id: number;
  order_id: number;
  author_id: number | null;
  kind: "created" | "message" | "status" | "price" | "accepted";
  body: string | null;
  meta: Record<string, unknown>;
  created_at: number;
  author_name: string | null;
  author_email: string | null;
  author_role: string | null;
};

export type Project = {
  id: number;
  slug: string;
  title: string;
  category: string;
  summary: string;
  body: string;
  tags: string[];
  stack: string[];
  stats: { label: string; value: string }[];
  link: string | null;
  cover: string | null;
  featured: boolean;
  published: boolean;
  sort: number;
  year: number | null;
  created_at: number;
  updated_at: number;
};

type Row = Record<string, unknown>;

function toOrder(r: Row): Order {
  return {
    ...(r as unknown as Order),
    features: parseJson<string[]>(r.features, []),
    hosting: Boolean(r.hosting),
  };
}

function toProject(r: Row): Project {
  return {
    ...(r as unknown as Project),
    tags: parseJson<string[]>(r.tags, []),
    stack: parseJson<string[]>(r.stack, []),
    stats: parseJson<{ label: string; value: string }[]>(r.stats, []),
    featured: Boolean(r.featured),
    published: Boolean(r.published),
  };
}

/* ---------- zamówienia ---------- */

const ORDER_SELECT = `
  SELECT o.*, u.email, u.name AS user_name,
    (SELECT MAX(created_at) FROM order_events e WHERE e.order_id = o.id) AS last_event_at
  FROM orders o JOIN users u ON u.id = o.user_id`;

export function ordersForUser(userId: number): Order[] {
  const rows = db()
    .prepare(
      `${ORDER_SELECT.replace("AS last_event_at", `AS last_event_at,
        (SELECT COUNT(*) FROM order_events e JOIN users a ON a.id = e.author_id
          WHERE e.order_id = o.id AND a.role = 'admin' AND e.created_at > o.client_seen_at) AS unread`)}
       WHERE o.user_id = ? ORDER BY o.updated_at DESC`,
    )
    .all(userId) as Row[];
  return rows.map(toOrder);
}

export function allOrders(filter: { status?: string; q?: string } = {}): Order[] {
  const where: string[] = [];
  const args: (string | number)[] = [];
  if (filter.status && filter.status !== "wszystkie") {
    if (filter.status === "aktywne") where.push("o.status NOT IN ('gotowe','anulowane')");
    else {
      where.push("o.status = ?");
      args.push(filter.status);
    }
  }
  if (filter.q) {
    where.push("(o.title LIKE ? OR u.email LIKE ? OR o.discord LIKE ? OR CAST(o.number AS TEXT) = ?)");
    const like = `%${filter.q}%`;
    args.push(like, like, like, filter.q.replace(/^#0*/, ""));
  }
  const rows = db()
    .prepare(
      `${ORDER_SELECT.replace("AS last_event_at", `AS last_event_at,
        (SELECT COUNT(*) FROM order_events e JOIN users a ON a.id = e.author_id
          WHERE e.order_id = o.id AND a.role != 'admin' AND e.created_at > o.admin_seen_at) AS unread`)}
       ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY o.updated_at DESC LIMIT 300`,
    )
    .all(...args) as Row[];
  return rows.map(toOrder);
}

export function getOrder(id: number): Order | null {
  const r = db().prepare(`${ORDER_SELECT} WHERE o.id = ?`).get(id) as Row | undefined;
  return r ? toOrder(r) : null;
}

export function orderEvents(orderId: number): OrderEvent[] {
  const rows = db()
    .prepare(
      `SELECT e.*, u.name AS author_name, u.email AS author_email, u.role AS author_role
       FROM order_events e LEFT JOIN users u ON u.id = e.author_id
       WHERE e.order_id = ? ORDER BY e.created_at ASC, e.id ASC`,
    )
    .all(orderId) as Row[];
  return rows.map((r) => ({ ...(r as unknown as OrderEvent), meta: parseJson(r.meta, {}) }));
}

export function addEvent(orderId: number, authorId: number | null, kind: OrderEvent["kind"], body: string | null, meta: Record<string, unknown> = {}) {
  const now = Date.now();
  db()
    .prepare("INSERT INTO order_events (order_id, author_id, kind, body, meta, created_at) VALUES (?,?,?,?,?,?)")
    .run(orderId, authorId, kind, body, JSON.stringify(meta), now);
  db().prepare("UPDATE orders SET updated_at = ? WHERE id = ?").run(now, orderId);
}

export function markSeen(orderId: number, who: "client" | "admin") {
  db().prepare(`UPDATE orders SET ${who}_seen_at = ? WHERE id = ?`).run(Date.now(), orderId);
}

export function adminStats() {
  const d = db();
  const one = <T,>(sql: string, ...a: (string | number)[]) => d.prepare(sql).get(...a) as T;
  const monthAgo = Date.now() - 30 * 86_400_000;
  return {
    newOrders: one<{ c: number }>("SELECT COUNT(*) c FROM orders WHERE status = 'nowe'").c,
    active: one<{ c: number }>("SELECT COUNT(*) c FROM orders WHERE status IN ('wycena','realizacja','testy')").c,
    done: one<{ c: number }>("SELECT COUNT(*) c FROM orders WHERE status = 'gotowe'").c,
    revenue: one<{ s: number | null }>("SELECT SUM(price) s FROM orders WHERE price_accepted_at IS NOT NULL AND status != 'anulowane'").s ?? 0,
    pipeline: one<{ s: number | null }>("SELECT SUM(price) s FROM orders WHERE price IS NOT NULL AND status NOT IN ('gotowe','anulowane')").s ?? 0,
    users: one<{ c: number }>("SELECT COUNT(*) c FROM users").c,
    ordersMonth: one<{ c: number }>("SELECT COUNT(*) c FROM orders WHERE created_at > ?", monthAgo).c,
    byStatus: d.prepare("SELECT status, COUNT(*) c FROM orders GROUP BY status").all() as { status: string; c: number }[],
    perDay: ordersPerDay(30),
  };
}

const dfShort = new Intl.DateTimeFormat("pl-PL", { day: "numeric", month: "short" });
const dfLong = new Intl.DateTimeFormat("pl-PL", { weekday: "short", day: "numeric", month: "long" });

/* Zamówienia z ostatnich N dni kalendarzowych (strefa czasowa serwera), dzień po dniu, z zerami. */
function ordersPerDay(days: number) {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - (days - 1));
  const rows = db()
    .prepare(`SELECT date(created_at / 1000, 'unixepoch', 'localtime') AS d, COUNT(*) c FROM orders WHERE created_at >= ? GROUP BY d`)
    .all(start.getTime()) as { d: string; c: number }[];
  const map = new Map(rows.map((r) => [r.d, r.c]));
  return Array.from({ length: days }, (_, i) => {
    const day = new Date(start);
    day.setDate(start.getDate() + i);
    const key = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
    return { key, short: dfShort.format(day), long: dfLong.format(day), count: map.get(key) ?? 0 };
  });
}

export function recentActivity(limit = 8) {
  return db()
    .prepare(
      `SELECT e.kind, e.body, e.created_at, e.meta, o.id AS order_id, o.number, o.title, u.name, u.email, u.role
       FROM order_events e JOIN orders o ON o.id = e.order_id LEFT JOIN users u ON u.id = e.author_id
       ORDER BY e.created_at DESC LIMIT ?`,
    )
    .all(limit) as {
    kind: string; body: string | null; created_at: number; meta: string; order_id: number; number: number;
    title: string; name: string | null; email: string | null; role: string | null;
  }[];
}

export function allUsers() {
  return db()
    .prepare(
      `SELECT u.*, (SELECT COUNT(*) FROM orders o WHERE o.user_id = u.id) AS orders,
        (SELECT SUM(price) FROM orders o WHERE o.user_id = u.id AND o.price_accepted_at IS NOT NULL) AS spent
       FROM users u ORDER BY u.created_at DESC`,
    )
    .all() as {
    id: number; email: string; name: string | null; discord: string | null; role: string;
    created_at: number; last_login_at: number | null; orders: number; spent: number | null;
  }[];
}

export function userSessions(userId: number) {
  return db()
    .prepare("SELECT id, created_at, last_seen_at, user_agent, ip FROM sessions WHERE user_id = ? AND expires_at > ? ORDER BY last_seen_at DESC")
    .all(userId, Date.now()) as { id: string; created_at: number; last_seen_at: number; user_agent: string | null; ip: string | null }[];
}

/* ---------- portfolio ---------- */

export function publishedProjects(): Project[] {
  return (db().prepare("SELECT * FROM projects WHERE published = 1 ORDER BY featured DESC, sort ASC, created_at DESC").all() as Row[]).map(toProject);
}

export function allProjects(): Project[] {
  return (db().prepare("SELECT * FROM projects ORDER BY sort ASC, created_at DESC").all() as Row[]).map(toProject);
}

export function projectBySlug(slug: string, includeDrafts = false): Project | null {
  const r = db()
    .prepare(`SELECT * FROM projects WHERE slug = ? ${includeDrafts ? "" : "AND published = 1"}`)
    .get(slug) as Row | undefined;
  return r ? toProject(r) : null;
}

export function projectById(id: number): Project | null {
  const r = db().prepare("SELECT * FROM projects WHERE id = ?").get(id) as Row | undefined;
  return r ? toProject(r) : null;
}

export function publicCounts() {
  const d = db();
  return {
    projects: (d.prepare("SELECT COUNT(*) c FROM projects WHERE published = 1").get() as { c: number }).c,
    done: (d.prepare("SELECT COUNT(*) c FROM orders WHERE status = 'gotowe'").get() as { c: number }).c,
  };
}
