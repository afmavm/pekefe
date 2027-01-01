import React from "react";
import { getPublishedProductsServer } from "@/lib/category-server";
import { getShowcaseScenesServer } from "@/lib/showcase-scenes-server";
import HybridHomeClient from "@/components/home-hybrid/HybridHomeClient";

export const dynamic = "force-dynamic";

export const metadata = {
  alternates: {
    canonical: "https://www.pekefe.com",
  },
};

export default async function HomePage() {
  const [initialProducts, initialScenes] = await Promise.all([
    getPublishedProductsServer(),
    getShowcaseScenesServer(),
  ]);
  return <HybridHomeClient initialProducts={initialProducts} initialScenes={initialScenes} />;
}
