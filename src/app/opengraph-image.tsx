import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { siteConfig } from "@/config/site";

export const alt = `${siteConfig.name} — оптом для ТОО и ИП`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Картинка, которую показывают WhatsApp и соцсети, когда отправляют ссылку на сайт. */
export default async function OpengraphImage() {
  const bold = await readFile(path.join(process.cwd(), "src/assets/fonts/Inter-Bold.ttf"));
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 80, background: "#121D2B", color: "#fff", fontFamily: "Inter" }}>
        <div style={{ display: "flex", fontSize: 40, color: "#FFB300" }}>{siteConfig.name}</div>
        <div style={{ display: "flex", fontSize: 76, lineHeight: 1.15 }}>Стройматериалы оптом для ТОО и ИП</div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 34 }}>
          <div style={{ display: "flex" }}>{`${siteConfig.city} · доставка по Казахстану`}</div>
          <div style={{ display: "flex", color: "#FFB300" }}>{siteConfig.phone}</div>
        </div>
      </div>
    ),
    { ...size, fonts: [{ name: "Inter", data: bold, weight: 700, style: "normal" }] },
  );
}
