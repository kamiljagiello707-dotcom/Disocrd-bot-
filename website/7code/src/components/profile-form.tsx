"use client";

import { useActionState, useEffect } from "react";
import { LoaderCircle } from "lucide-react";
import { updateProfile, type ProfileState } from "@/actions/orders";
import { useToast } from "./toast";
import { btn, cx, field, label } from "./ui";

export function ProfileForm({ email, name, discord }: { email: string; name: string; discord: string }) {
  const [state, action, pending] = useActionState<ProfileState, FormData>(updateProfile, {});
  const toast = useToast();
  useEffect(() => {
    if (state.ok) toast("Zapisano profil");
    if (state.error) toast(state.error, "error");
  }, [state, toast]);
  return (
    <form action={action} className="grid gap-5 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <label className={label} htmlFor="p-email">
          E-mail
        </label>
        <input id="p-email" value={email} readOnly disabled className={cx(field, "cursor-not-allowed opacity-60")} />
        <p className="mt-1.5 text-[12px] text-dim">Na ten adres przychodzą kody logowania i powiadomienia.</p>
      </div>
      <div>
        <label className={label} htmlFor="p-name">
          Imię lub nick
        </label>
        <input id="p-name" name="name" defaultValue={name} maxLength={60} autoComplete="nickname" className={field} placeholder="Jak mam się do ciebie zwracać?" />
      </div>
      <div>
        <label className={label} htmlFor="p-discord">
          Nick na Discordzie
        </label>
        <input id="p-discord" name="discord" defaultValue={discord} maxLength={40} className={field} placeholder="np. kowalski" />
      </div>
      <div className="sm:col-span-2">
        <button disabled={pending} className={btn.primary}>
          {pending && <LoaderCircle size={15} className="motion-safe:animate-spin" />} Zapisz zmiany
        </button>
      </div>
    </form>
  );
}
