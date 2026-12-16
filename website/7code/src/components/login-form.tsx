"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Loader2, Mail } from "lucide-react";
import { loginAction, type LoginState } from "@/actions/auth";
import { btn, cx, field, label } from "./ui";

export function LoginForm({ next, initialError }: { next?: string; initialError?: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(loginAction, { step: "email", error: initialError });
  const [back, setBack] = useState(false);
  const [lastState, setLastState] = useState(state);
  if (state !== lastState) {
    setLastState(state);
    setBack(false);
  }
  const step = back ? "email" : state.step;

  return (
    <div className="relative min-h-[23rem]">
      {step === "email" ? (
        <form key="email" action={action} className="motion-safe:animate-[slide-in-left_.45s_var(--ease-out-soft)_both]">
          <input type="hidden" name="intent" value="send" />
          {next && <input type="hidden" name="next" value={next} />}
          <label htmlFor="email" className={label}>
            Adres e-mail
          </label>
          <div className="relative">
            <Mail size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-dim" />
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              autoFocus
              defaultValue={state.email}
              placeholder="ty@przyklad.pl"
              className={cx(field, "h-13 pl-11 text-base")}
            />
          </div>
          {state.error && <ErrorLine key={state.error + (state.sentAt ?? "")} text={state.error} />}
          <button type="submit" disabled={pending} className={cx(btn.primary, "mt-5 h-12 w-full text-[15px]")}>
            {pending ? <Loader2 size={17} className="motion-safe:animate-spin" /> : <>Wyślij kod <ArrowRight size={16} /></>}
          </button>
          <p className="mt-5 text-center text-[13px] leading-relaxed text-dim">
            Wyślemy 6-cyfrowy kod. Konto zakłada się samo przy pierwszym logowaniu.
          </p>
        </form>
      ) : (
        <CodeStep state={state} action={action} pending={pending} onBack={() => setBack(true)} next={next} />
      )}
    </div>
  );
}

function CodeStep({ state, action, pending, onBack, next }: { state: LoginState; action: (f: FormData) => void; pending: boolean; onBack: () => void; next?: string }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [digits, setDigits] = useState<string[]>(Array(6).fill(""));
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const [now, setNow] = useState(() => Date.now());
  const sentAt = state.sentAt ?? 0;
  const wait = Math.max(0, 45 - Math.floor((now - sentAt) / 1000));

  useEffect(() => {
    inputs.current[0]?.focus();
  }, []);
  // nowy błąd z serwera: wyczyść pola (w trakcie renderu, bez efektu) i wróć kursorem na początek
  const [seen, setSeen] = useState(state);
  if (seen !== state) {
    setSeen(state);
    if (state.error) setDigits(Array(6).fill(""));
  }
  useEffect(() => {
    if (state.error) inputs.current[0]?.focus();
  }, [state]);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const code = digits.join("");
  const set = (i: number, v: string) => {
    const clean = v.replace(/\D/g, "");
    if (!clean) {
      setDigits((d) => d.map((x, j) => (j === i ? "" : x)));
      return;
    }
    const next = [...digits];
    for (let k = 0; k < clean.length && i + k < 6; k++) next[i + k] = clean[k];
    setDigits(next);
    const focusAt = Math.min(i + clean.length, 5);
    inputs.current[focusAt]?.focus();
    if (next.every(Boolean)) setTimeout(() => formRef.current?.requestSubmit(), 60);
  };

  return (
    <div className="motion-safe:animate-[slide-in-right_.45s_var(--ease-out-soft)_both]">
      <button type="button" onClick={onBack} className="mb-5 inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-fg">
        <ArrowLeft size={15} /> Zmień e-mail
      </button>
      <p className="text-[15px] text-muted">
        Kod wysłany na <span className="font-medium text-fg">{state.email}</span>. Działa 10 minut.
      </p>

      {state.devCode && (
        <p className="mt-4 rounded-xl border border-dashed border-line-strong px-4 py-3 text-[13px] text-muted">
          Tryb deweloperski (brak SMTP): kod to <span className="font-mono text-fg">{state.devCode}</span>
        </p>
      )}

      <form ref={formRef} action={action} className="mt-6">
        <input type="hidden" name="intent" value="verify" />
        <input type="hidden" name="email" value={state.email ?? ""} />
        <input type="hidden" name="code" value={code} />
        <fieldset disabled={pending} key={state.error} className={cx("grid grid-cols-6 gap-2 sm:gap-2.5", state.error && "motion-safe:animate-[shake_.4s_ease-in-out]")}>
          <legend className="sr-only">Kod z maila</legend>
          {digits.map((d, i) => (
            <input
              key={i}
              ref={(el) => {
                inputs.current[i] = el;
              }}
              inputMode="numeric"
              autoComplete={i === 0 ? "one-time-code" : "off"}
              aria-label={`Cyfra ${i + 1}`}
              maxLength={i === 0 ? 6 : 1}
              value={d}
              onChange={(e) => set(i, e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Backspace" && !digits[i] && i > 0) inputs.current[i - 1]?.focus();
                if (e.key === "ArrowLeft" && i > 0) inputs.current[i - 1]?.focus();
                if (e.key === "ArrowRight" && i < 5) inputs.current[i + 1]?.focus();
              }}
              onPaste={(e) => {
                e.preventDefault();
                set(0, e.clipboardData.getData("text"));
              }}
              onFocus={(e) => e.target.select()}
              className={cx(
                "aspect-[4/5] w-full rounded-xl border bg-bg text-center font-mono text-[1.6rem] font-medium outline-none transition-[border-color,box-shadow,transform] duration-200",
                d ? "border-fg/60" : "border-line-strong",
                "focus:border-fg focus:shadow-[0_0_0_4px_rgb(255_255_255/0.07)]",
                i === 2 && "mr-1 sm:mr-2",
              )}
            />
          ))}
        </fieldset>
        {state.error && <ErrorLine text={state.error} />}
        <button type="submit" disabled={pending || code.length !== 6} className={cx(btn.primary, "mt-5 h-12 w-full text-[15px]")}>
          {pending ? <Loader2 size={17} className="motion-safe:animate-spin" /> : "Zaloguj się"}
        </button>
      </form>

      <form action={action} className="mt-4 text-center">
        <input type="hidden" name="intent" value="send" />
        <input type="hidden" name="resend" value="1" />
        <input type="hidden" name="email" value={state.email ?? ""} />
        {next && <input type="hidden" name="next" value={next} />}
        <button type="submit" disabled={wait > 0 || pending} className="text-[13px] text-muted transition-colors hover:text-fg disabled:hover:text-muted">
          {wait > 0 ? (
            <>
              Nie doszedł? Wyślij ponownie za <span className="tabular font-mono">{wait}s</span>
            </>
          ) : (
            "Wyślij kod ponownie"
          )}
        </button>
      </form>
    </div>
  );
}

function ErrorLine({ text }: { text: string }) {
  return (
    <p role="alert" className="mt-3 flex motion-safe:animate-fade-up items-center gap-2 text-[13px] text-fg">
      <span className="grid size-4 place-items-center rounded-full border border-fg text-[10px] font-bold">!</span>
      {text}
    </p>
  );
}
