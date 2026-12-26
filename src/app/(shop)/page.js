import React from "react";
import { getPublishedProductsServer } from "@/lib/category-server";
import HybridHomeClient from "@/components/home-hybrid/HybridHomeClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const initialProducts = await getPublishedProductsServer();
  return <HybridHomeClient initialProducts={initialProducts} />;
}
