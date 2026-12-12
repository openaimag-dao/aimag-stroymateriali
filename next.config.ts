import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Для своего сервера в Казахстане (deploy/Dockerfile): NEXT_OUTPUT=standalone собирает
  // самодостаточный server.js. На Vercel переменная не задана, сборка прежняя.
  output: process.env.NEXT_OUTPUT === "standalone" ? "standalone" : undefined,
  poweredByHeader: false,
  // спецификации до 20 МБ загружаются через Server Action (по умолчанию лимит 1 МБ)
  experimental: { serverActions: { bodySizeLimit: "21mb" } },
  // PDF КП и счетов: библиотека рендерится на сервере, шрифты Inter читаются с диска
  serverExternalPackages: ["@react-pdf/renderer"],
  // PDF собирается не только в /api/documents, но и в Server Actions корзины, кабинета,
  // заявок и админки (письма с КП и счётом). pdfkit подгружает стандартные шрифты
  // (Helvetica.cjs) динамически, поэтому трассировка их не видит: добавляем явно.
  outputFileTracingIncludes: Object.fromEntries(
    ["/api/documents/**", "/cart", "/account/**", "/spec", "/admin/**"].map((route) => [
      route,
      ["./src/assets/fonts/**", "./node_modules/pdfkit/js/standard-fonts/**", "./node_modules/pdfkit/js/data/**"],
    ]),
  ),
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
