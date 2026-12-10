/**
 * Уведомления менеджеру в Telegram через бота. Без TELEGRAM_BOT_TOKEN и TELEGRAM_CHAT_ID
 * ничего не отправляется, сайт работает как раньше. Несколько чатов — через запятую.
 */
const MAX_LEN = 4000; // предел Telegram — 4096 символов

export function telegramChatIds(): string[] {
  return (process.env.TELEGRAM_CHAT_ID ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter((s) => /^-?\d+$/.test(s));
}

export function isTelegramConfigured(): boolean {
  return Boolean(process.env.TELEGRAM_BOT_TOKEN) && telegramChatIds().length > 0;
}

/** Экранирование для parse_mode=HTML. */
export function tgEscape(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export type TgMessage = { title: string; lines: (string | null | undefined | false)[]; url?: string; urlLabel?: string };

/** Текст сообщения: жирный заголовок, строки, ссылка в конце. Входные строки экранируются. */
export function formatTgMessage(m: TgMessage): string {
  const body = [
    `<b>${tgEscape(m.title)}</b>`,
    ...m.lines.filter((l): l is string => Boolean(l)).map(tgEscape),
    m.url ? `<a href="${tgEscape(m.url)}">${tgEscape(m.urlLabel ?? "Открыть")}</a>` : "",
  ]
    .filter(Boolean)
    .join("\n");
  return body.length > MAX_LEN ? body.slice(0, MAX_LEN - 1) + "…" : body;
}

export async function sendTelegram(m: TgMessage): Promise<boolean> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chats = telegramChatIds();
  if (!token || chats.length === 0) return false;
  const text = formatTgMessage(m);
  const results = await Promise.all(
    chats.map(async (chat_id) => {
      try {
        const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ chat_id, text, parse_mode: "HTML", disable_web_page_preview: true }),
          signal: AbortSignal.timeout(10_000),
        });
        if (!res.ok) console.error("telegram", res.status, (await res.text()).slice(0, 200));
        return res.ok;
      } catch (e) {
        console.error("telegram", e);
        return false;
      }
    }),
  );
  return results.some(Boolean);
}
