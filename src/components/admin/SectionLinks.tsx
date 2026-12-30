import Link from "next/link";
import { sectionLabel, sectionLinks, sections } from "@/lib/sections";
import type { SectionScreen } from "@/lib/sections";
import { StockSection } from "@/types";

/** Un enlace a cada parte del stock que tenga algo de la lista. */
export default function SectionLinks({
  items,
  screen,
  label,
}: {
  items: { section: StockSection }[];
  screen: SectionScreen;
  label: string;
}) {
  return (
    <div className="mt-3 flex flex-col items-start gap-2">
      {sections.map((section) => {
        const count = items.filter((i) => i.section === section).length;
        if (count === 0) return null;
        return (
          <Link
            key={section}
            href={sectionLinks[section][screen]}
            className="text-sm font-semibold text-brand-yellow hover:underline"
          >
            {label}: {sectionLabel[section]} ({count}) →
          </Link>
        );
      })}
    </div>
  );
}
