import { slugify } from "@/lib/slug";

export type SeedProduct = {
  slug: string;
  name: string;
  alertName?: string; // en plural, para el aviso de stock
  category: string;
  description: string;
  unit: string;
  retailPrice: number; // 0 = falta el precio: queda oculto en la tienda
  wholesalePrice?: number;
  wholesaleMinQty?: number;
  featured?: boolean;
  onSale?: boolean;
  originalPrice?: number;
  alcohol?: boolean;
  since?: number; // versión del catálogo en que se agregó (ver products.ts)
};

/** Producto visto en el local, a la espera de la lista de precios. */
function photoProduct(
  name: string,
  category: string,
  unit: string,
  alertName: string
): SeedProduct {
  return {
    slug: slugify(name),
    name,
    alertName,
    category,
    description: "",
    unit,
    retailPrice: 0,
    since: 1,
  };
}

/**
 * Catálogo de arranque con productos de ejemplo (categorías y algunos ítems
 * vistos en el Instagram del local). Los precios son placeholders.
 *
 * Se usa para poblar la base la primera vez que corre la app. Después, el
 * catálogo real se administra desde /admin y editar un producto acá no tiene
 * efecto. Los que llevan `since` también se agregan, una sola vez, a las bases
 * que ya existían.
 */
export const seedProducts: SeedProduct[] = [
  {
    slug: "combo-fiambrero-1",
    name: "SuperDrugstore Combo Fiambrero 1",
    alertName: "combos fiambreros",
    category: "combos",
    description:
      "100g cantimpalo, 100g salame Milán y 150g queso barra. Calidad gourmet.",
    unit: "combo",
    retailPrice: 6900,
    featured: true,
  },
  {
    slug: "pollo-al-asador",
    name: "Pollo al Asador + Guarniciones",
    alertName: "pollos al asador",
    category: "comida",
    description:
      "Pollo entero al asador acompañado de guarniciones a elección.",
    unit: "unidad",
    retailPrice: 19900,
    featured: true,
  },
  {
    slug: "promo-fernet-branca-coca",
    name: "Promo Fernet Branca 750ml + Coca-Cola 2,25L + Hielo",
    alertName: "promos de Fernet con Coca",
    category: "bebidas",
    description: "Fernet Branca 750ml, Coca-Cola 2,25L y bolsa de hielo.",
    unit: "combo",
    retailPrice: 29500,
    alcohol: true,
    featured: true,
  },
  {
    slug: "promo-manaos-vino-hielo",
    name: "Promo Manaos 3L + Vino Viñas de Balbo + Hielo",
    alertName: "promos de Manaos con vino",
    category: "bebidas",
    description: "Manaos 3L, vino Viñas de Balbo y bolsa de hielo.",
    unit: "combo",
    retailPrice: 10500,
    alcohol: true,
  },
  {
    slug: "leche-entera-apostoles-x12",
    name: "Pack Leche Entera Apóstoles x12 unidades",
    alertName: "packs de leche Apóstoles",
    category: "almacen",
    description: "Pack de leche entera clásica Apóstoles, 12 unidades.",
    unit: "pack x12",
    retailPrice: 30900,
    wholesalePrice: 27900,
    wholesaleMinQty: 3,
  },
  {
    slug: "arvejas-marolio",
    name: "Arvejas Marolio 340g",
    alertName: "latas de arvejas",
    category: "almacen",
    description: "Lata de arvejas Marolio 340g.",
    unit: "unidad",
    retailPrice: 700,
    wholesalePrice: 550,
    wholesaleMinQty: 12,
    onSale: true,
    originalPrice: 900,
  },
  {
    slug: "bolsas-camiseta-40x50",
    name: "Bolsas Camiseta 40x50",
    alertName: "paquetes de bolsas camiseta",
    category: "descartables",
    description: "Paquete de bolsas camiseta reforzadas, 40x50cm.",
    unit: "paquete",
    retailPrice: 2200,
    wholesalePrice: 1800,
    wholesaleMinQty: 10,
  },
  {
    slug: "bolsas-consorcio-x10",
    name: "Bolsas Consorcio N°8 x10 unidades",
    alertName: "paquetes de bolsas de consorcio",
    category: "descartables",
    description:
      "Bolsas de consorcio resistentes, 40x90cm aprox., paquete x10.",
    unit: "paquete",
    retailPrice: 1900,
    wholesalePrice: 1600,
    wholesaleMinQty: 10,
  },
  {
    slug: "envases-termicos-descartables",
    name: "Envases Térmicos Descartables",
    alertName: "envases térmicos",
    category: "descartables",
    description: "Envases térmicos para viandas, ideales para delivery.",
    unit: "unidad",
    retailPrice: 350,
    wholesalePrice: 260,
    wholesaleMinQty: 20,
  },
  {
    slug: "caja-pizza-descartable",
    name: "Caja de Pizza Descartable",
    alertName: "cajas de pizza",
    category: "descartables",
    description: "Caja de cartón para pizza, tamaño estándar.",
    unit: "unidad",
    retailPrice: 900,
    wholesalePrice: 700,
    wholesaleMinQty: 20,
  },
  {
    slug: "helado-pote-1kg",
    name: "Helado Artesanal Pote 1kg",
    alertName: "potes de helado de 1 kg",
    category: "helados",
    description: "Pote de helado artesanal 1kg, gustos a elección.",
    unit: "unidad",
    retailPrice: 8500,
  },
  {
    slug: "chocolates-surtidos",
    name: "Chocolates Surtidos",
    alertName: "chocolates surtidos",
    category: "golosinas",
    description: "Selección de chocolates y golosinas surtidas.",
    unit: "unidad",
    retailPrice: 1200,
    wholesalePrice: 950,
    wholesaleMinQty: 24,
  },
  {
    slug: "gaseosa-lata-354ml",
    name: "Gaseosa en Lata 354ml",
    alertName: "latas de gaseosa",
    category: "bebidas",
    description: "Gaseosa en lata, sabor a elección.",
    unit: "unidad",
    retailPrice: 1100,
    wholesalePrice: 900,
    wholesaleMinQty: 24,
    onSale: true,
    originalPrice: 1400,
  },
  {
    slug: "detergente-750ml",
    name: "Detergente 750ml",
    alertName: "detergentes",
    category: "limpieza",
    description: "Detergente concentrado para vajilla, 750ml.",
    unit: "unidad",
    retailPrice: 2400,
    wholesalePrice: 2000,
    wholesaleMinQty: 6,
    onSale: true,
    originalPrice: 2900,
  },
  {
    slug: "lavandina-1l",
    name: "Lavandina 1L",
    alertName: "lavandinas",
    category: "limpieza",
    description: "Lavandina de uso general, 1 litro.",
    unit: "unidad",
    retailPrice: 1300,
    wholesalePrice: 1050,
    wholesaleMinQty: 6,
  },
  // Vistos en las fotos del local (diciembre 2026).
  photoProduct(
    "Galletitas Trío Tartelette de Frutilla",
    "galletitas",
    "paquete",
    "paquetes de Tartelette"
  ),
  photoProduct(
    "Galletitas Trío Surtidas Variette",
    "galletitas",
    "paquete",
    "paquetes de Surtidas Variette"
  ),
  photoProduct(
    "Galletitas Trío Pepas 320g",
    "galletitas",
    "paquete",
    "paquetes de Pepas Trío"
  ),
  photoProduct(
    "Galletitas Trío Frolitas de Membrillo",
    "galletitas",
    "paquete",
    "paquetes de Frolitas"
  ),
  photoProduct(
    "Galletitas Trío Pepas Chocotrío",
    "galletitas",
    "paquete",
    "paquetes de Pepas Chocotrío"
  ),
  photoProduct(
    "Galletitas Trío Chocolatina 300g",
    "galletitas",
    "paquete",
    "paquetes de Chocolatina"
  ),
  photoProduct(
    "Galletitas Trío Oskito",
    "galletitas",
    "paquete",
    "paquetes de Oskito"
  ),
  photoProduct(
    "Galletitas Melengadas",
    "galletitas",
    "paquete",
    "paquetes de Melengadas"
  ),
  photoProduct(
    "Galletitas Sonrisas",
    "galletitas",
    "paquete",
    "paquetes de Sonrisas"
  ),
  photoProduct("Galletitas Amor", "galletitas", "paquete", "paquetes de Amor"),
  photoProduct(
    "Bizcochos 9 de Oro Clásicos",
    "galletitas",
    "paquete",
    "paquetes de 9 de Oro Clásicos"
  ),
  photoProduct(
    "Bizcochos 9 de Oro Agridulces Chicos",
    "galletitas",
    "paquete",
    "paquetes de 9 de Oro Agridulces chicos"
  ),
  photoProduct(
    "Bizcochos 9 de Oro Agridulces Grandes",
    "galletitas",
    "paquete",
    "paquetes de 9 de Oro Agridulces grandes"
  ),
  photoProduct("Tutucas", "snacks", "bolsa", "bolsas de tutucas"),
  photoProduct(
    "Bolitas de Colores",
    "snacks",
    "bolsa",
    "bolsas de bolitas de colores"
  ),
  photoProduct(
    "Barrita Cereal Mix",
    "golosinas",
    "unidad",
    "barritas Cereal Mix"
  ),
  photoProduct(
    "Barrita Cereal Fort",
    "golosinas",
    "unidad",
    "barritas Cereal Fort"
  ),
  photoProduct(
    "Alfajor Guaymallén Simple",
    "golosinas",
    "unidad",
    "alfajores Guaymallén simples"
  ),
  photoProduct(
    "Alfajor Guaymallén Triple",
    "golosinas",
    "unidad",
    "alfajores Guaymallén triples"
  ),
  photoProduct("Hamlet", "golosinas", "unidad", "Hamlet"),
  photoProduct(
    "Gomitas Misky Fantasía (bolsa grande)",
    "golosinas",
    "bolsa",
    "bolsas de Misky Fantasía"
  ),
  photoProduct(
    "Gomitas Misky Fantasía Eucaliptus (bolsa grande)",
    "golosinas",
    "bolsa",
    "bolsas de Misky Eucaliptus"
  ),
  photoProduct(
    "Gomitas Mogul Extreme (caja)",
    "golosinas",
    "caja",
    "cajas de Mogul Extreme"
  ),
  photoProduct(
    "Gomitas Mogul Monstruitos (caja)",
    "golosinas",
    "caja",
    "cajas de Mogul Monstruitos"
  ),
  photoProduct(
    "Combo Escolar (turrón, alfajor y jugo)",
    "combos",
    "combo",
    "combos escolares"
  ),
  photoProduct("Combo Cumpleañero", "combos", "combo", "combos cumpleañeros"),
  photoProduct(
    "Helado Artesanal Pote 1/4 kg",
    "helados",
    "unidad",
    "potes de helado de 1/4 kg"
  ),
  photoProduct(
    "Helado Artesanal Pote 1/2 kg",
    "helados",
    "unidad",
    "potes de helado de 1/2 kg"
  ),
];
