import React from "react";
import { getPublishedProductsServer } from "@/lib/category-server";
import HomeClient from "@/components/home/HomeClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const initialProducts = await getPublishedProductsServer();
  return <HomeClient initialProducts={initialProducts} />;
}
