import { waLink } from "@/lib/whatsapp";
import { siteUrl } from "@/config/site";

export function AskPrice({ productId, name, className = "btn-signal" }: { productId: string; name: string; className?: string }) {
  return (
    <a href={waLink(`Здравствуйте! Сколько стоит: ${name}? ${siteUrl}/product/${productId}`)} target="_blank" rel="noopener" className={className}>
      Узнать цену в WhatsApp
    </a>
  );
}
