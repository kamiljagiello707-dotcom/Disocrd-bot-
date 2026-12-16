import type { Metadata } from "next";
import { AppShell, type NavItem } from "@/components/app-shell";
import { displayName, requireAdmin } from "@/lib/auth";
import { allOrders } from "@/lib/data";
import { initials } from "@/lib/format";

export const metadata: Metadata = { title: { template: "%s · Admin 7code", default: "Admin" }, robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  const attention = allOrders({ status: "aktywne" }).filter((o) => o.status === "nowe" || (o.unread ?? 0) > 0).length;
  const nav: NavItem[] = [
    { href: "/admin", label: "Pulpit", icon: "dashboard", exact: true },
    { href: "/admin/zamowienia", label: "Zamówienia", icon: "orders", badge: attention },
    { href: "/admin/portfolio", label: "Portfolio", icon: "portfolio" },
    { href: "/admin/uzytkownicy", label: "Klienci", icon: "users" },
  ];
  const name = displayName(user);
  return (
    <AppShell
      area="Admin"
      nav={nav}
      user={{ name, email: user.email, initials: initials(name) }}
      cta={{ href: "/admin/portfolio/nowy", label: "Dodaj projekt" }}
      switchTo={{ href: "/panel", label: "Widok klienta" }}
    >
      {children}
    </AppShell>
  );
}
