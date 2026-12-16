import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { btn, cx } from "@/components/ui";

export default function NotFound() {
  return (
    <main id="tresc" className="relative grid min-h-dvh place-items-center overflow-hidden px-4">
      <div aria-hidden className="line-grid absolute inset-0 [mask-image:radial-gradient(50%_50%_at_50%_50%,#000,transparent)]" />
      <div className="relative text-center">
        <p
          aria-hidden
          className="fancy select-none text-[clamp(9rem,30vw,20rem)] leading-none text-transparent"
          style={{ WebkitTextStroke: "1.5px rgb(255 255 255 / 0.35)" }}
        >
          404
        </p>
        <h1 className="-mt-4 text-2xl font-semibold tracking-[-0.03em] sm:text-3xl">
          Tej strony <span className="fancy text-[1.1em] text-muted">tu nie ma.</span>
        </h1>
        <p className="mt-3 text-muted">Może link jest stary albo projekt został ukryty.</p>
        <Link href="/" className={cx(btn.primary, "mt-8")}>
          <ArrowLeft size={16} /> Strona główna
        </Link>
      </div>
    </main>
  );
}
