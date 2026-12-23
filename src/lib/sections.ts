import { StockSection } from "@/types";

export const sectionLabel: Record<StockSection, string> = {
  mercaderia: "Mercadería",
  descartables: "Descartables",
};

export const sections: StockSection[] = ["mercaderia", "descartables"];

export function sectionOf(category: string): StockSection {
  return category === "descartables" ? "descartables" : "mercaderia";
}
