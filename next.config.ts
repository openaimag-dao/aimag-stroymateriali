import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const CANONICAL = "https://aimag-stroy.store";
const LEGACY_HOST = "aimag-stroymateriali.vercel.app";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // спецификации до 20 МБ загружаются через Server Action (по умолчанию лимит 1 МБ)
  experimental: { serverActions: { bodySizeLimit: "21mb" } },
  // PDF КП и счетов: библиотека рендерится на сервере, шрифты Inter читаются с диска
  serverExternalPackages: ["@react-pdf/renderer"],
  // PDF собирается не только в /api/documents, но и в Server Actions корзины, кабинета,
  // заявок и админки (письма с КП и счётом). pdfkit подгружает стандартные шрифты
  // (Helvetica) динамически, поэтому трассировка их не видит: добавляем явно.
  outputFileTracingIncludes: Object.fromEntries(
    ["/api/documents/**", "/cart", "/account/**", "/spec", "/admin/**"].map((route) => [
      route,
      ["./src/assets/fonts/**", "./node_modules/pdfkit/js/standard-fonts/**", "./node_modules/pdfkit/js/data/**"],
    ]),
  ),
  // Старый адрес *.vercel.app — постоянный редирект на домен, чтобы поисковики не видели дубль сайта.
  // /auth и /api не трогаем: ссылки входа, уже отправленные на старый адрес, и cron должны работать.
  async redirects() {
    const has = [{ type: "host" as const, value: LEGACY_HOST }];
    return [
      { source: "/", has, destination: `${CANONICAL}/`, permanent: true },
      { source: "/:path((?!auth/|api/).+)", has, destination: `${CANONICAL}/:path`, permanent: true },
    ];
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
