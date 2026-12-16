import "server-only";
import { siteUrl } from "./mail";

/* Powiadomienie na kanał Discorda przez webhook (opcjonalne). */
export async function discordNotify(title: string, description: string, path: string, fields: { name: string; value: string }[] = []) {
  const url = process.env.DISCORD_WEBHOOK_URL;
  if (!url) return;
  try {
    await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        username: "7code",
        allowed_mentions: { parse: [] },
        embeds: [
          {
            title: title.slice(0, 250),
            description: description.slice(0, 1500),
            url: `${siteUrl()}${path}`,
            color: 0xfafafa,
            fields: fields.slice(0, 10).map((f) => ({ name: f.name.slice(0, 250), value: f.value.slice(0, 1000) || "-", inline: true })),
            timestamp: new Date().toISOString(),
          },
        ],
      }),
      signal: AbortSignal.timeout(5000),
    });
  } catch (e) {
    console.error("[discord webhook]", e);
  }
}
