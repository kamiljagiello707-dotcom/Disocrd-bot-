/* Szkielet treści na czas ładowania strony panelu (menu boczne zostaje na miejscu). */
export default function Loading() {
  const bar = "rounded-xl bg-white/[0.05] motion-safe:animate-pulse";
  return (
    <div aria-busy="true" aria-label="Ładowanie" className="space-y-4">
      <div className={`${bar} h-4 w-24`} />
      <div className={`${bar} h-11 w-72 max-w-full`} />
      <div className="grid grid-cols-3 gap-3 pt-6">
        {[0, 1, 2].map((i) => (
          <div key={i} className={`${bar} h-24`} />
        ))}
      </div>
      {[0, 1, 2].map((i) => (
        <div key={i} className={`${bar} h-24`} />
      ))}
    </div>
  );
}
