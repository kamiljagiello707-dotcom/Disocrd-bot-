import { ViewTransition } from "react";

/* Każda strona wjeżdża z lekkim rozmyciem, stara znika w górę.
   Wrapper musi być w page.tsx, bo layouty nie odmontowują się przy nawigacji. */
export function Page({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <ViewTransition enter="page-enter" exit="page-exit" default="none">
      <div className={className}>{children}</div>
    </ViewTransition>
  );
}
