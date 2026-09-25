export type SeedProduct = {
  slug: string;
  name: string;
  category: string;
  description: string;
  unit: string;
  retailPrice: number;
  wholesalePrice?: number;
  wholesaleMinQty?: number;
  featured?: boolean;
  onSale?: boolean;
  originalPrice?: number;
};

/**
 * Catálogo de arranque con productos de ejemplo (categorías y algunos ítems
 * vistos en el Instagram del local). Los precios son placeholders.
 *
 * Esto solo se usa para poblar la base de datos la primera vez que corre la
 * app. Una vez sembrado, el catálogo real se administra desde /admin —
 * editar este archivo después no tiene efecto.
 */
export const seedProducts: SeedProduct[] = [
  {
    slug: "combo-fiambrero-1",
    name: "SuperDrugstore Combo Fiambrero 1",
    category: "combos",
    description: "100g cantimpalo, 100g salame Milán y 150g queso barra. Calidad gourmet.",
    unit: "combo",
    retailPrice: 6900,
    featured: true,
  },
  {
    slug: "pollo-al-asador",
    name: "Pollo al Asador + Guarniciones",
    category: "comida",
    description: "Pollo entero al asador acompañado de guarniciones a elección.",
    unit: "unidad",
    retailPrice: 19900,
    featured: true,
  },
  {
    slug: "promo-fernet-branca-coca",
    name: "Promo Fernet Branca 750ml + Coca-Cola 2,25L + Hielo",
    category: "bebidas",
    description: "Fernet Branca 750ml, Coca-Cola 2,25L y bolsa de hielo.",
    unit: "combo",
    retailPrice: 29500,
    featured: true,
  },
  {
    slug: "promo-manaos-vino-hielo",
    name: "Promo Manaos 3L + Vino Viñas de Balbo + Hielo",
    category: "bebidas",
    description: "Manaos 3L, vino Viñas de Balbo y bolsa de hielo.",
    unit: "combo",
    retailPrice: 10500,
  },
  {
    slug: "leche-entera-apostoles-x12",
    name: "Pack Leche Entera Apóstoles x12 unidades",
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
    category: "descartables",
    description: "Bolsas de consorcio resistentes, 40x90cm aprox., paquete x10.",
    unit: "paquete",
    retailPrice: 1900,
    wholesalePrice: 1600,
    wholesaleMinQty: 10,
  },
  {
    slug: "envases-termicos-descartables",
    name: "Envases Térmicos Descartables",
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
    category: "helados",
    description: "Pote de helado artesanal 1kg, gustos a elección.",
    unit: "unidad",
    retailPrice: 8500,
  },
  {
    slug: "chocolates-surtidos",
    name: "Chocolates Surtidos",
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
    category: "limpieza",
    description: "Lavandina de uso general, 1 litro.",
    unit: "unidad",
    retailPrice: 1300,
    wholesalePrice: 1050,
    wholesaleMinQty: 6,
  },
];
