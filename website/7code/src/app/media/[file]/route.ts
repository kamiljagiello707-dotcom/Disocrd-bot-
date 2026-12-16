import fs from "node:fs/promises";
import path from "node:path";
import { UPLOAD_DIR } from "@/lib/db";

/* Wgrane okładki z data/uploads. Nazwy plików nadaje serwer (losowy hex + rozszerzenie),
   więc wszystko inne odrzucamy, zanim dotkniemy dysku. */
const types: Record<string, string> = { png: "image/png", jpg: "image/jpeg", webp: "image/webp" };
const NAME = /^[a-f0-9]{16,64}\.(png|jpg|webp)$/;

export async function GET(_req: Request, ctx: RouteContext<"/media/[file]">) {
  const { file } = await ctx.params;
  const m = NAME.exec(file);
  if (!m) return new Response("Nie znaleziono", { status: 404 });
  try {
    const buf = await fs.readFile(path.join(UPLOAD_DIR, file));
    return new Response(new Uint8Array(buf), {
      headers: {
        "Content-Type": types[m[1]],
        "Content-Length": String(buf.length),
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("Nie znaleziono", { status: 404 });
  }
}
