import { ChatIcon } from "@/components/icons";
import { storeInfo } from "@/data/store-info";

export default function WhatsAppFloatButton() {
  const message = encodeURIComponent(
    "Hola! Quería hacer una consulta sobre un pedido."
  );

  return (
    <a
      href={`https://wa.me/${storeInfo.whatsappNumber}?text=${message}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Escribir por WhatsApp"
      className="fixed bottom-5 right-5 z-30 flex h-13 w-13 items-center justify-center rounded-full bg-[#25D366] text-2xl text-white shadow-lg transition-transform hover:scale-110"
    >
      <ChatIcon />
    </a>
  );
}
