import { Metadata } from "next";
import TastingRoomClient from "@/modules/tasting/components/TastingRoomClient";

export const metadata: Metadata = {
  title: "Özel Tadım Odası Rezervasyonu",
  description: "PEKEFE İstanbul Bebek, Londra Mayfair ve Paris Le Marais özel tadım salonlarında bal uzmanlarımız eşliğinde hasat ve lezzet tadım seansı rezervasyonu.",
  alternates: {
    canonical: "https://www.pekefe.com/tadim-odasi",
  },
};

export default function TadimOdasiPage() {
  return <TastingRoomClient />;
}
