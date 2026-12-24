"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, LayoutGrid, ShoppingBag, Search, User } from "lucide-react";
import { getCart } from "@/utils/cartStorage";

export default function MobileGlassBottomNav() {
  const pathname = usePathname();
  const [cartCount, setCartCount] = useState(0);

  useEffect(() => {
    const syncCart = () => {
      try {
        const items = getCart();
        const total = Array.isArray(items)
          ? items.reduce((sum, item) => sum + (Number(item?.quantity) || 1), 0)
          : 0;
        setCartCount(total);
      } catch {
        setCartCount(0);
      }
    };

    syncCart();
    window.addEventListener("pekefe_cart_changed", syncCart);
    window.addEventListener("pekefe_cart_updated", syncCart);
    window.addEventListener("storage", syncCart);
    return () => {
      window.removeEventListener("pekefe_cart_changed", syncCart);
      window.removeEventListener("pekefe_cart_updated", syncCart);
      window.removeEventListener("storage", syncCart);
    };
  }, [pathname]);

  // Urun detay (alt yapiskan Sepete Ekle bari var), odeme ve siparis onay ekranlarinda cakismayi onlemek icin gizle
  if (
    pathname?.startsWith("/urun/") ||
    pathname?.startsWith("/sepet/odeme") ||
    pathname?.startsWith("/sepet/onay")
  ) {
    return null;
  }

  const isHome = pathname === "/";
  const isCatalog =
    pathname === "/kategoriler" ||
    pathname?.startsWith("/urun/") ||
    pathname?.startsWith("/pekmez") ||
    pathname?.startsWith("/pestil") ||
    pathname?.startsWith("/kome") ||
    pathname?.startsWith("/yoresel") ||
    pathname?.startsWith("/bal") ||
    pathname?.startsWith("/sut");
  const isCart = pathname === "/sepet";
  const isAccount = pathname?.startsWith("/hesap") || pathname?.startsWith("/giris") || pathname?.startsWith("/kayit");

  const openSearch = () => {
    window.dispatchEvent(new CustomEvent("open_global_search"));
  };

  return (
    <nav
      aria-label="Mobil Hızlı Menü"
      className="md:hidden fixed bottom-3 left-3 right-3 z-40 pointer-events-none"
      style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
    >
      <div className="pointer-events-auto max-w-md mx-auto bg-[#FFFDF9]/95 dark:bg-slate-900/95 backdrop-blur-md border border-[#8B5E3C]/20 dark:border-white/10 shadow-[0_10px_28px_rgba(93,25,36,0.12)] rounded-full px-2 py-1.5 grid grid-cols-5 items-center">
        {/* 1. Ana Sayfa */}
        <Link
          href="/"
          className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-full transition-all duration-200 ${
            isHome
              ? "bg-[#610000]/10 text-[#610000] font-bold"
              : "text-slate-600 hover:text-[#610000]"
          }`}
        >
          <Home className="w-[19px] h-[19px]" strokeWidth={isHome ? 2.4 : 2} />
          <span className="text-[10px] leading-none">Ana Sayfa</span>
        </Link>

        {/* 2. Ürünler / Kategoriler */}
        <Link
          href="/kategoriler"
          className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-full transition-all duration-200 ${
            isCatalog
              ? "bg-[#610000]/10 text-[#610000] font-bold"
              : "text-slate-600 hover:text-[#610000]"
          }`}
        >
          <LayoutGrid className="w-[19px] h-[19px]" strokeWidth={isCatalog ? 2.4 : 2} />
          <span className="text-[10px] leading-none">Ürünler</span>
        </Link>

        {/* 3. Ortada Yükselen Floating Sepet Butonu */}
        <div className="flex flex-col items-center justify-center -mt-4">
          <Link
            href="/sepet"
            aria-label="Sepetim"
            className={`relative w-12 h-12 rounded-full flex items-center justify-center text-white transition-transform duration-200 active:scale-95 ring-4 ring-white/95 dark:ring-slate-900 ${
              isCart
                ? "bg-gradient-to-br from-[#b45309] to-[#d97706] shadow-[0_10px_24px_rgba(180,83,9,0.42)] scale-105"
                : "bg-gradient-to-br from-[#610000] via-[#7a1626] to-[#8b0000] shadow-[0_10px_24px_rgba(97,0,0,0.36)]"
            }`}
          >
            <ShoppingBag className="w-[18px] h-[18px]" strokeWidth={2.3} />
            {cartCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[20px] h-5 px-1 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black flex items-center justify-center shadow-sm ring-2 ring-white">
                {cartCount > 99 ? "99+" : cartCount}
              </span>
            )}
          </Link>
          <span className={`text-[10px] mt-0.5 leading-none font-bold ${isCart ? "text-[#b45309]" : "text-[#610000]"}`}>
            Sepet
          </span>
        </div>

        {/* 4. Hızlı Arama */}
        <button
          type="button"
          onClick={openSearch}
          className="flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-full text-slate-600 hover:text-[#610000] transition-all duration-200 cursor-pointer"
        >
          <Search className="w-[19px] h-[19px]" strokeWidth={2} />
          <span className="text-[10px] leading-none">Ara</span>
        </button>

        {/* 5. Hesabım */}
        <Link
          href="/hesap"
          className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-full transition-all duration-200 ${
            isAccount
              ? "bg-[#610000]/10 text-[#610000] font-bold"
              : "text-slate-600 hover:text-[#610000]"
          }`}
        >
          <User className="w-[19px] h-[19px]" strokeWidth={isAccount ? 2.4 : 2} />
          <span className="text-[10px] leading-none">Hesabım</span>
        </Link>
      </div>
    </nav>
  );
}
