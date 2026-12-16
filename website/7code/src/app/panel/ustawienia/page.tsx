import type { Metadata } from "next";
import { LogOut, Monitor, Smartphone } from "lucide-react";
import { logout, logoutOtherSessions } from "@/actions/auth";
import { ConfirmSubmit, Submit } from "@/components/confirm-submit";
import { Page } from "@/components/page";
import { ProfileForm } from "@/components/profile-form";
import { btn, card, cx, eyebrow } from "@/components/ui";
import { currentSessionId, requireUser } from "@/lib/auth";
import { userSessions } from "@/lib/data";
import { ago } from "@/lib/format";

export const metadata: Metadata = { title: "Ustawienia" };

function device(ua: string | null) {
  if (!ua) return { name: "Nieznane urządzenie", mobile: false };
  const mobile = /Mobile|Android|iPhone|iPad/i.test(ua);
  const browser = /Edg\//.test(ua) ? "Edge" : /OPR\//.test(ua) ? "Opera" : /Firefox\//.test(ua) ? "Firefox" : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : "Przeglądarka";
  const os = /Windows/.test(ua) ? "Windows" : /Android/.test(ua) ? "Android" : /iPhone|iPad/.test(ua) ? "iOS" : /Mac OS X/.test(ua) ? "macOS" : /Linux/.test(ua) ? "Linux" : "";
  return { name: [browser, os].filter(Boolean).join(" · "), mobile };
}

export default async function Settings() {
  const user = await requireUser("/panel/ustawienia");
  const [sessions, current] = [userSessions(user.id), await currentSessionId()];

  return (
    <Page>
      <p className={eyebrow}>Konto</p>
      <h1 className="mt-3 text-[clamp(2rem,4vw,3rem)] font-semibold leading-[1.02] tracking-[-0.045em]">
        Ustawienia<span className="fancy text-muted">.</span>
      </h1>

      <section className={cx(card, "mt-10 p-5 sm:p-7")}>
        <h2 className="text-lg font-semibold tracking-[-0.02em]">Profil</h2>
        <p className="mt-1 text-sm text-muted">Te dane widzę przy twoich zamówieniach.</p>
        <div className="mt-6">
          <ProfileForm email={user.email} name={user.name ?? ""} discord={user.discord ?? ""} />
        </div>
      </section>

      <section className={cx(card, "mt-4 p-5 sm:p-7")}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold tracking-[-0.02em]">Zalogowane urządzenia</h2>
            <p className="mt-1 text-sm text-muted">Sesja wygasa po 30 dniach bez logowania.</p>
          </div>
          {sessions.length > 1 && (
            <form action={logoutOtherSessions}>
              <ConfirmSubmit className={cx(btn.secondary, btn.sm)} confirm="Potwierdź">
                Wyloguj pozostałe
              </ConfirmSubmit>
            </form>
          )}
        </div>
        <ul className="mt-6 divide-y divide-line rounded-xl border border-line">
          {sessions.map((s) => {
            const d = device(s.user_agent);
            const Icon = d.mobile ? Smartphone : Monitor;
            const me = s.id === current;
            return (
              <li key={s.id} className="flex items-center gap-4 px-4 py-3.5">
                <span className="grid size-9 shrink-0 place-items-center rounded-full border border-line text-muted">
                  <Icon size={16} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{d.name}</p>
                  <p className="truncate text-[12.5px] text-dim">
                    {s.ip ?? "IP nieznane"} · aktywna {ago(s.last_seen_at)}
                  </p>
                </div>
                {me && <span className="rounded-full bg-fg px-2.5 py-0.5 text-[11.5px] font-medium text-ink">to urządzenie</span>}
              </li>
            );
          })}
        </ul>
      </section>

      <section className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-dashed border-line-strong p-5 sm:p-7">
        <div>
          <h2 className="font-semibold">Wyloguj się</h2>
          <p className="mt-1 text-sm text-muted">Zalogujesz się ponownie kodem z maila.</p>
        </div>
        <form action={logout}>
          <Submit className={btn.secondary}>
            <LogOut size={16} /> Wyloguj
          </Submit>
        </form>
      </section>
    </Page>
  );
}
