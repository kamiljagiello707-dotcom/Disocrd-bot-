import { cx } from "./ui";

/* Znak: białe pole z kursywną siódemką, obok „code”. Razem czyta się „7code”. */
export function Logo({ className }: { className?: string }) {
  return (
    <span className={cx("inline-flex items-center gap-1.5 leading-none", className)} aria-label="7code">
      <span aria-hidden className="grid size-[26px] place-items-center rounded-[8px] bg-fg text-ink">
        <span className="fancy -ml-px text-[20px] leading-none">7</span>
      </span>
      <span aria-hidden className="text-[1.1875rem] font-semibold tracking-[-0.03em]">
        code
      </span>
    </span>
  );
}
