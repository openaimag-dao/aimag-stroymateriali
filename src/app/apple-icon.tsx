import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** Значок на экране телефона («Добавить на главный экран»). */
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#0E1622" }}>
        <svg width="140" height="140" viewBox="8 8 48 48" fill="none" stroke="#FFB300" strokeWidth="3.4">
          <circle cx="32" cy="32" r="21" />
          <ellipse cx="32" cy="32" rx="9.5" ry="21" />
          <path d="M11 32H53" />
        </svg>
      </div>
    ),
    size,
  );
}
