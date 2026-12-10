import { afterEach, describe, expect, it } from "vitest";
import { formatTgMessage, isTelegramConfigured, telegramChatIds, tgEscape } from "./telegram";

afterEach(() => {
  delete process.env.TELEGRAM_BOT_TOKEN;
  delete process.env.TELEGRAM_CHAT_ID;
});

describe("telegram", () => {
  it("экранирует HTML", () => {
    expect(tgEscape('ТОО «A&B» <script>')).toBe("ТОО «A&amp;B» &lt;script&gt;");
  });

  it("собирает сообщение без пустых строк", () => {
    expect(
      formatTgMessage({ title: "Новое КП № 12", lines: ["ТОО «Строй»", null, false, "Сумма: 100 ₸"], url: "https://x.kz/a?b=1&c=2", urlLabel: "В админку" }),
    ).toBe('<b>Новое КП № 12</b>\nТОО «Строй»\nСумма: 100 ₸\n<a href="https://x.kz/a?b=1&amp;c=2">В админку</a>');
  });

  it("обрезает длинный текст", () => {
    expect(formatTgMessage({ title: "x", lines: ["я".repeat(5000)] }).length).toBe(4000);
  });

  it("чаты из env, только числа", () => {
    process.env.TELEGRAM_CHAT_ID = "123, -100456 ,abc,";
    expect(telegramChatIds()).toEqual(["123", "-100456"]);
    expect(isTelegramConfigured()).toBe(false);
    process.env.TELEGRAM_BOT_TOKEN = "t";
    expect(isTelegramConfigured()).toBe(true);
  });
});
