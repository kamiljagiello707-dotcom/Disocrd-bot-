import type { Metadata } from "next";
import { AppShell, type NavItem } from "@/components/app-shell";
import { displayName, requireUser } from "@/lib/auth";
import { ordersForUser } from "@/lib/data";
import { initials } from "@/lib/format";

export const metadata: Metadata = { title: { template: "%s · Panel 7code", default: "Panel" }, robots: { index: false } };

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser("/panel");
  const unread = ordersForUser(user.id).reduce((s, o) => s + (o.unread ?? 0), 0);
  const nav: NavItem[] = [
    { href: "/panel", label: "Zamówienia", icon: "orders", exact: true, badge: unread },
    { href: "/panel/ustawienia", label: "Ustawienia", icon: "settings" },
  ];
  const name = displayName(user);
  return (
    <AppShell
      area="Panel"
      nav={nav}
      user={{ name, email: user.email, initials: initials(name) }}
      cta={{ href: "/zamow", label: "Nowe zamówienie" }}
      switchTo={user.role === "admin" ? { href: "/admin", label: "Panel admina" } : undefined}
    >
      {children}
    </AppShell>
  );
}
