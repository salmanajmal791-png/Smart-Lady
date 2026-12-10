import { MessageCircle } from 'lucide-react';
import { WHATSAPP_LINK } from '../utils/format.ts';

export function FloatingWhatsApp() {
  const defaultMsg = encodeURIComponent(
    'Assalam-o-Alaikum Smart Lady! I would like sizing or styling assistance with your ladies footwear collection.'
  );

  return (
    <a
      href={`${WHATSAPP_LINK}?text=${defaultMsg}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with Smart Lady on WhatsApp Business"
      className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2.5 rounded-full bg-[#181615] text-[#FAF7F4] px-4 py-3 shadow-[0_10px_28px_rgba(24,22,21,0.22)] hover:bg-[#2F2A28] transition-all duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C97B84]"
    >
      <MessageCircle className="w-5 h-5 text-[#E9C6C9] shrink-0" />
      <span className="hidden sm:inline text-xs font-medium tracking-wide whitespace-nowrap shrink-0">
        WhatsApp Stylist
      </span>
    </a>
  );
}
