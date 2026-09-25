import type { ReactNode } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import CartDrawer from "@/components/CartDrawer";
import WhatsAppFloatButton from "@/components/WhatsAppFloatButton";
import { listActiveProducts } from "@/lib/products";

export default function StoreLayout({ children }: { children: ReactNode }) {
  const products = listActiveProducts();

  return (
    <>
      <Header products={products} />
      <main className="flex-1">{children}</main>
      <Footer />
      <CartDrawer />
      <WhatsAppFloatButton />
    </>
  );
}
