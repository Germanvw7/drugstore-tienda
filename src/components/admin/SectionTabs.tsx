"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** Las secciones de una parte del panel. */
export default function SectionTabs({
  label,
  tabs,
}: {
  label: string;
  tabs: { href: string; label: string }[];
}) {
  const pathname = usePathname();
  return (
    <nav
      aria-label={label}
      className="mt-4 flex flex-wrap gap-x-5 gap-y-2 border-b border-brand-yellow/15"
    >
      {tabs.map(({ href, label: name }) => (
        <Link
          key={href}
          href={href}
          aria-current={pathname === href ? "page" : undefined}
          className={`border-b-2 pb-2 font-semibold ${
            pathname === href
              ? "border-brand-yellow text-brand-yellow"
              : "border-transparent text-brand-cream/70 hover:text-brand-cream"
          }`}
        >
          {name}
        </Link>
      ))}
    </nav>
  );
}
