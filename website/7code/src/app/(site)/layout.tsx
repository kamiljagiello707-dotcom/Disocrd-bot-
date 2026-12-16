import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { displayName, getUser } from "@/lib/auth";
import { initials } from "@/lib/format";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const user = await getUser();
  const headerUser = user ? { initials: initials(displayName(user)), name: displayName(user), admin: user.role === "admin" } : null;
  return (
    <>
      <a
        href="#tresc"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-xl focus:bg-fg focus:px-5 focus:py-2.5 focus:font-semibold focus:text-ink"
      >
        Przejdź do treści
      </a>
      <Header user={headerUser} />
      <main id="tresc">{children}</main>
      <Footer />
    </>
  );
}
