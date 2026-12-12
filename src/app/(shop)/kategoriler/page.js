import React from "react";
import {
  getAllCategoriesServer,
  getPublishedProductsServer,
} from "@/lib/category-server";
import AllProductsClient from "@/components/category/AllProductsClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Tüm Ürünler | İspir Dut Pekmezi, Pestil, Köme, Horis & Fasulye",
  description:
    "Erzurum İspir'in güneşte yoğunlaşan dut gün pekmezi, yaprak dut pestili, cevizli köme, Horis (peynir helvası), kuru kaymak ve Coğrafi İşaretli İspir fasulyesini PEKEFE güvencesiyle keşfedin.",
  alternates: {
    canonical: "https://www.pekefe.com/kategoriler",
  },
};

export default async function KategorilerPage() {
  const [allCategories, products] = await Promise.all([
    getAllCategoriesServer({ activeOnly: true }),
    getPublishedProductsServer(),
  ]);

  const mainCategories = allCategories
    .filter((c) => !c.parentId)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <AllProductsClient
      initialProducts={products}
      allCategories={allCategories}
      mainCategories={mainCategories}
    />
  );
}
