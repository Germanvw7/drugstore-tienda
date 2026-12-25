/** Abre el WhatsApp del cliente con el mensaje escrito, sin mandarlo. */
export default function WhatsAppLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="block w-full rounded-full border border-green-500 px-4 py-3 text-center font-semibold text-green-400 light:border-green-700 light:text-green-700"
    >
      {children}
    </a>
  );
}
