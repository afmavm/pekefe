import { Metadata } from "next";
import AcademyClient from "@/modules/academy/components/AcademyClient";

export const metadata: Metadata = {
  title: { absolute: "PEKEFE Lezzet Akademisi | Geleneksel Yöresel Lezzetler & Doğal Gıda Eğitimi" },
  description: "İspir yaylasında usta arıcılar ve geleneksel pekmez ustaları tarafından verilen sertifikalı gıda ve zanaat akademi programları.",
  alternates: {
    canonical: "https://www.pekefe.com/akademi",
  },
};

export default function AkademiPage() {
  return <AcademyClient />;
}
