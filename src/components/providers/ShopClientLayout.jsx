"use client";

import { CMSProvider } from "@/context/CMSContext";
import MaintenanceGuard from "@/components/MaintenanceGuard";
import TopAnnouncementBar from "@/components/TopAnnouncementBar";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SupportWidget from "@/components/SupportWidget";
import HomePopup from "@/components/HomePopup";
import CookieConsentBanner from "@/components/CookieConsentBanner";
import MobileGlassBottomNav from "@/components/layout/MobileGlassBottomNav";
import GoogleStoreBadge from "@/components/seo/GoogleStoreBadge";

export default function ShopClientLayout({ children }) {
  return (
    <CMSProvider>
      <MaintenanceGuard>
        <div className="min-h-screen flex flex-col bg-surface text-on-surface overflow-x-clip pb-28 md:pb-0">
          <TopAnnouncementBar />
          <Header />
          <main className="flex-1">{children}</main>
          <Footer />
          <MobileGlassBottomNav />
          <SupportWidget />
          <HomePopup />
          <CookieConsentBanner />
          <GoogleStoreBadge />
        </div>
      </MaintenanceGuard>
    </CMSProvider>
  );
}
