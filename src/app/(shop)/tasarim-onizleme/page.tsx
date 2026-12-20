import type { Metadata } from "next";
import { getPublishedProductsServer } from "@/lib/category-server";
import HybridHomeClient from "@/components/home-hybrid/HybridHomeClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Hibrit Ana Sayfa Önizlemesi | PEKEFE",
  description: "PEKEFE Hibrit Vitrin + Editoryal Zanaat Ana Sayfa Tasarım Önizlemesi.",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function TasarimOnizlemePage() {
  const initialProducts = await getPublishedProductsServer();
  return <HybridHomeClient initialProducts={initialProducts} />;
}
