import { Metadata } from "next";
import HarvestClubClient from "@/modules/harvest/components/HarvestClubClient";

export const metadata: Metadata = {
  title: "Sınırlı Hasat Rekolte Kulübü",
  description: "PEKEFE 2026 İspir Yaylası ve Kaçkar Etekleri sınırlı rekolte ham dut pekmezi ve ham çiçek balı ön sipariş ve rezervasyon kulübü.",
  alternates: {
    canonical: "https://www.pekefe.com/rekolte-kulubu",
  },
};

export default function RekolteKulubuPage() {
  return <HarvestClubClient />;
}
