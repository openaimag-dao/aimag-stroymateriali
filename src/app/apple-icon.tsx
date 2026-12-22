import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** Значок на экране телефона («Добавить на главный экран»). */
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#FFB300" }}>
        <svg width="120" height="120" viewBox="0 0 24 24" fill="none" stroke="#0E1622" strokeWidth="2" strokeLinejoin="round">
          <rect x="3" y="13" width="8" height="8" />
          <rect x="13" y="13" width="8" height="8" />
          <rect x="8" y="3" width="8" height="8" />
        </svg>
      </div>
    ),
    size,
  );
}
