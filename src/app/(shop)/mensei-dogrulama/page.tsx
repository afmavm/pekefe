import { Metadata } from "next";
import ProvenanceVerificationClient from "@/modules/blockchain/components/ProvenanceVerificationClient";

export const metadata: Metadata = {
  title: "Blokzincir Menşei & NFT Doğrulama",
  description: "Kavanozunuzdaki benzersiz doğrulama kodunu sorgulayarak laboratuvar analizlerini, GPS rakım verisini ve blokzincir menşei kaydını doğrulayın.",
  alternates: {
    canonical: "https://www.pekefe.com/mensei-dogrulama",
  },
};

export default function MenseiDogrulamaPage() {
  return <ProvenanceVerificationClient />;
}
