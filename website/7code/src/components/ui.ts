/* Wspólne klasy: przyciski, pola i karty w jednym miejscu. */

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

const btnBase =
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-medium transition-[background-color,border-color,color,transform,opacity] duration-200 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50";

export const btn = {
  primary: cx(btnBase, "h-11 px-5 bg-fg text-ink hover:bg-white"),
  secondary: cx(btnBase, "h-11 px-5 border border-line bg-card text-fg hover:border-line-strong hover:bg-card-hover"),
  ghost: cx(btnBase, "h-9 px-3 text-muted hover:bg-white/[0.06] hover:text-fg"),
  danger: cx(btnBase, "h-11 px-5 border border-line bg-card text-fg hover:border-fg hover:bg-fg hover:text-ink"),
  sm: "h-9 px-3.5 text-[13px] rounded-lg",
  pill: cx(btnBase, "h-10 px-4 rounded-full bg-fg text-ink hover:bg-white"),
  icon: "grid size-10 shrink-0 place-items-center rounded-full text-muted ring-1 ring-line transition-colors hover:text-fg hover:ring-line-strong",
};

export const field =
  "w-full rounded-xl border border-line bg-bg px-4 py-3 text-[15px] text-fg placeholder:text-dim transition-[border-color,box-shadow] duration-200 outline-none hover:border-line-strong focus:border-fg/60 focus:shadow-[0_0_0_4px_rgb(255_255_255/0.06)]";

export const label = "mb-2 block text-[13px] font-medium text-muted";

export const card = "rounded-2xl border border-line bg-card";

export const sectionTitle = "text-[clamp(2rem,4.4vw,3.25rem)] font-semibold leading-[1.04] tracking-[-0.04em] text-balance";

export const eyebrow = "inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-muted";
