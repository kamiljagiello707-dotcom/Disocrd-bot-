import type { Metadata } from "next";
import { Page } from "@/components/page";
import { card, cx, eyebrow } from "@/components/ui";
import { allUsers } from "@/lib/data";
import { ago, date, initials, zl } from "@/lib/format";

export const metadata: Metadata = { title: "Klienci" };

export default async function Users() {
  const users = allUsers();
  return (
    <Page>
      <p className={eyebrow}>Admin</p>
      <h1 className="mt-3 text-[clamp(2rem,4vw,3rem)] font-semibold leading-[1.02] tracking-[-0.045em]">
        Klienci<span className="fancy text-muted">.</span>
      </h1>
      <p className="mt-2 text-sm text-muted">{users.length} kont · konto zakłada się samo przy pierwszym logowaniu</p>

      <div className={cx(card, "mt-8 overflow-hidden")}>
        <div className="hidden grid-cols-[1fr_9rem_6rem_7rem_8rem] gap-4 border-b border-line px-5 py-3 font-mono text-[10.5px] uppercase tracking-[0.14em] text-dim md:grid">
          <span>Klient</span>
          <span>Discord</span>
          <span className="text-right">Zamówienia</span>
          <span className="text-right">Wydane</span>
          <span className="text-right">Ostatnio</span>
        </div>
        <ul className="divide-y divide-line">
          {users.map((u) => {
            const name = u.name || u.email.split("@")[0];
            return (
              <li key={u.id} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 px-5 py-3.5 md:grid-cols-[1fr_9rem_6rem_7rem_8rem]">
                <div className="flex min-w-0 items-center gap-3">
                  <span className={cx("grid size-9 shrink-0 place-items-center rounded-full text-[11px] font-semibold", u.role === "admin" ? "bg-fg text-ink" : "border border-line-strong")}>{initials(name)}</span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {name} {u.role === "admin" && <span className="ml-1 rounded-full border border-line px-1.5 py-px font-mono text-[10px] uppercase tracking-wider text-muted">admin</span>}
                    </p>
                    <a href={`mailto:${u.email}`} className="block truncate text-[12.5px] text-muted hover:text-fg">
                      {u.email}
                    </a>
                  </div>
                </div>
                <span className="truncate text-sm text-muted max-md:hidden">{u.discord ?? "—"}</span>
                <span className="text-right text-sm tabular">{u.orders}<span className="text-dim md:hidden"> zam.</span></span>
                <span className="text-right text-sm tabular max-md:hidden">{u.spent ? zl(u.spent) : "—"}</span>
                <span className="text-right text-[12.5px] text-muted max-md:hidden" title={`Konto od ${date(u.created_at)}`}>
                  {u.last_login_at ? ago(u.last_login_at) : "—"}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </Page>
  );
}
