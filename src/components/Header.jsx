"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useEffect, useRef } from "react";
import { Drawer } from "@/components/ui/Drawer";
import { Button } from "@/components/ui/Button";
import Image from "next/image";
import { getCart, updateCartQty, removeFromCart } from "@/utils/cartStorage";
import { useSession, signOut } from "next-auth/react";
import GlobalSearchModal from "@/components/GlobalSearchModal";
import { useCMS } from "@/context/CMSContext";
import { PEKEFE_DEFAULT_CATEGORIES } from "@/lib/category-utils";
import {
  CategoryMiniIcon,
  HomeEstateIcon,
  HeritageBookIcon,
  ArtisanSearchIcon,
  ArtisanBagIcon,
} from "@/components/ui/PekefeArtisanIcons";

const NAV_SHORT_LABELS = {
  "yoresel-urunler": "Yöresel Ürünler",
};

// Her ana kategori için mega menüde kullanılan gerçek İspir üretim görselleri ve kadraj odakları
const MEGA_MENU_PRODUCTION_MEDIA = {
  "pestil-cesitleri": {
    src: "/ispir-pestil-kurutma-gercek.png",
    imgClass: "object-cover object-center group-hover:scale-105",
    badge: "Keten Bezde Güneş Kurutma",
    originNote: "İspir · Katkısız Dut Şırası",
  },
  "pekmez-cesitleri": {
    src: "/pekefe-dut-pekmezi-kavanoz-tr.jpg",
    imgClass: "object-cover object-center group-hover:scale-105",
    badge: "Cam Kavanoz Seçkisi",
    originNote: "İlave Şekersiz & Glikozsuz",
  },
  "kome-cesitleri": {
    src: "/ispir-kome-sira-dizim.jpg",
    imgClass: "object-cover object-center group-hover:scale-105",
    badge: "Pamuk İpe Dizili Yerli Ceviz",
    originNote: "Tek & Çift Çekim Zanaat",
  },
  "yoresel-urunler": {
    src: "/uploads/ispir-saf-beyaz-dut-toplama.webp",
    imgClass: "object-cover object-center group-hover:scale-105",
    badge: "Çoruh Vadisi & Yayla Hasadı",
    originNote: "Horis · Fasulye · Dağ Reyhanı",
  },
  "hediyelik-lezzetler": {
    src: "/ispir-pestil-kome-kompozisyon.png",
    imgClass: "object-cover object-center group-hover:scale-105",
    badge: "Özenli İkram & Hediye Kutusu",
    originNote: "Kurumsal & Özel Seçkiler",
  },
};

// Alt kategoriler için Marka Anayasası & Product Truth uyumlu kısa açıklamalar ve mikro etiketler
const MEGA_MENU_SUB_DESCRIPTIONS = {
  "sade-dut-pestili": "İspir beyaz dut şırasından ince tabaka, katkısız lezzet.",
  "cevizli-dut-pestili": "Yerli İspir ceviz içi ile katmanlanan besleyici dut pestili.",
  "geleneksel-dut-pestili": "El emeği muska ve sarma formunda dut pestili çeşitleri.",
  "dut-pekmezi": "İlave şekersiz, saf İspir beyaz dutundan yoğun pekmez.",
  "karadut-pekmezi": "Yabani karadut özünden katkısız, derin yakut aroma.",
  "dut-gun-pekmezi": "Yüksek ateşe girmeden İspir güneşinde kıvam alan özel seri.",
  "cevizli-kome": "Pamuk ipe dizili yerli İspir cevizi ve saf dut herlesi.",
  "geleneksel-kome": "Asırlık İspir reçetesine sadık kalınarak kurutulan köme.",
  "kuru-dut": "Kükürt ve şeker eklenmeden güneşte kurutulmuş İspir dutu.",
  "diger-ispir-lezzetleri": "Horis, şeker fasulyesi, dağ reyhanı ve kuru kaymak seçkisi.",
  "pekefe-hediye-setleri": "Özel günler için hazırlanmış PEKEFE lezzet armağanları.",
  "yoresel-lezzet-kutulari": "Kurumsal ve aile sofralarına İspir yöresel seçki kutuları.",
};

const MEGA_MENU_SUB_TAGS = {
  "sade-dut-pestili": "%100 Saf Dut",
  "cevizli-dut-pestili": "Yerli Ceviz",
  "geleneksel-dut-pestili": "El Yapımı",
  "dut-pekmezi": "Şeker İlavesiz",
  "karadut-pekmezi": "Yabani Özüt",
  "dut-gun-pekmezi": "Güneş Serisi",
  "cevizli-kome": "İpe Dizili",
  "geleneksel-kome": "Yayla Kurusu",
  "kuru-dut": "Kükürtsüz",
  "diger-ispir-lezzetleri": "Yöresel Seçki",
  "pekefe-hediye-setleri": "Özel Sunum",
  "yoresel-lezzet-kutulari": "Kurumsal Seçki",
};

const MEGA_MENU_SUB_FALLBACK_IMAGES = {
  "sade-dut-pestili": "/ispir-vakum-sade-pestil.jpg",
  "cevizli-dut-pestili": "/ispir-vakum-cevizli-pestil.jpg",
  "geleneksel-dut-pestili": "/sarma-pestil-tatlisi.jpg",
  "dut-pekmezi": "/pekefe-dut-pekmezi-kavanoz-tr.jpg",
  "karadut-pekmezi": "/geleneksel-pekmez.jpg",
  "dut-gun-pekmezi": "/premium-pekefe-kavanoz-tr.png",
  "cevizli-kome": "/ispir-kome-sira-dizim.jpg",
  "geleneksel-kome": "/ispir-kome-gercek-hasat.jpg",
  "kuru-dut": "/ispir-meyve-kurutma.jpg",
  "diger-ispir-lezzetleri": "/ispir-dut-hasadi.png",
  "pekefe-hediye-setleri": "/premium-pekefe-kavanoz-tr.png",
  "yoresel-lezzet-kutulari": "/ispir-pestil-kome-kompozisyon.png",
};

const stripHtml = (str) => {
  if (!str || typeof str !== "string") return "";
  return str
    .replace(/<[^>]*>?/gm, " ")
    .replace(/\s+/g, " ")
    .trim();
};

const translateImage = (url) => {
  if (!url) return url;
  if (url.includes("/pekefe-dut-pekmezi-kavanoz.jpg") || url.includes("/geleneksel-pekmez.jpg") || url.includes("/geleneksel-pekmez.png")) {
    return "/pekefe-dut-pekmezi-kavanoz-tr.jpg";
  }
  if (url.includes("/premium-pekefe-kavanoz.png")) {
    return "/premium-pekefe-kavanoz-tr.png";
  }
  return url;
};

export default function Header() {
  const { cmsData } = useCMS();
  const [failedLogoUrl, setFailedLogoUrl] = useState(null);
  const logoSrc = cmsData?.logoUrl && cmsData.logoUrl !== failedLogoUrl ? cmsData.logoUrl : "/logo.png";

  const pathname = usePathname();
  const pathnameRef = useRef(pathname);
  const router = useRouter();
  const [cartOpen, setCartOpen] = useState(false);
  const [cartItems, setCartItems] = useState([]);
  const [profileOpenPath, setProfileOpenPath] = useState(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpenPath, setMobileMenuOpenPath] = useState(null);
  const [categories, setCategories] = useState(PEKEFE_DEFAULT_CATEGORIES);
  const [dropdownState, setDropdownState] = useState({ path: null, slug: null });
  const [expandedMobileSlug, setExpandedMobileSlug] = useState(null);
  const [isScrolled, setIsScrolled] = useState(false);
  const profileRef = useRef(null);
  const navRef = useRef(null);
  const closeTimeoutRef = useRef(null);
  const switchTimeoutRef = useRef(null);
  const openedByHoverAtRef = useRef(0);

  useEffect(() => {
    pathnameRef.current = pathname;
  }, [pathname]);

  const profileOpen = profileOpenPath === pathname;
  const mobileMenuOpen = mobileMenuOpenPath === pathname;
  const openDropdownSlug = dropdownState.path === pathname ? dropdownState.slug : null;

  const setProfileOpen = (next) => {
    setProfileOpenPath((prev) => {
      const isOpen = typeof next === "function" ? next(prev === pathnameRef.current) : next;
      return isOpen ? pathnameRef.current : null;
    });
  };
  const setMobileMenuOpen = (next) => {
    setMobileMenuOpenPath((prev) => {
      const isOpen = typeof next === "function" ? next(prev === pathnameRef.current) : next;
      return isOpen ? pathnameRef.current : null;
    });
  };
  const setOpenDropdownSlug = (slug) => {
    setDropdownState(slug ? { path: pathnameRef.current, slug } : { path: null, slug: null });
  };

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const clearMenuTimers = () => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
    if (switchTimeoutRef.current) {
      clearTimeout(switchTimeoutRef.current);
      switchTimeoutRef.current = null;
    }
  };

  const handleDropdownEnter = (slug) => {
    clearMenuTimers();
    // Eğer zaten aynı menü açıksa anında açık tut; başka bir menü açıksa çapraz fare geçişinde yanlışlıkla değişmemesi için kısa bir intent gecikmesi uygula
    if (openDropdownSlug && openDropdownSlug !== slug) {
      switchTimeoutRef.current = setTimeout(() => {
        openedByHoverAtRef.current = Date.now();
        setOpenDropdownSlug(slug);
      }, 90);
    } else {
      if (!openDropdownSlug) {
        openedByHoverAtRef.current = Date.now();
      }
      setOpenDropdownSlug(slug);
    }
  };

  const handleDropdownLeave = () => {
    clearMenuTimers();
    closeTimeoutRef.current = setTimeout(() => {
      setOpenDropdownSlug(null);
    }, 320);
  };

  useEffect(() => {
    return () => clearMenuTimers();
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/categories?activeOnly=true")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && Array.isArray(data) && data.length > 0) {
          setCategories(data);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const mainCategories = categories
    .filter((c) => !c.parentId && c.isActive !== false)
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

  const getSubCategories = (parentId) =>
    categories
      .filter((c) => c.parentId === parentId && c.isActive !== false)
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

  useEffect(() => {
    const handleOpenSearch = () => setSearchOpen(true);
    window.addEventListener("open_global_search", handleOpenSearch);
    return () => window.removeEventListener("open_global_search", handleOpenSearch);
  }, []);

  const sessionResult = useSession() || {};
  const session = sessionResult.data;
  const isLoggedIn = !!session?.user;
  const isAdmin = [
    "admin", "ADMIN", "SUPER_ADMIN", "STOCK_MANAGER", "ORDER_MANAGER",
    "ACCOUNTANT", "PRODUCTION_MANAGER", "CONTENT_EDITOR", "SUPPORT_AGENT"
  ].includes(session?.user?.role);
  const userName = session?.user?.name || session?.user?.email?.split("@")[0] || "Hesabım";
  const userInitial = userName.charAt(0).toUpperCase();
  const [b2bApiStatus, setB2bApiStatus] = useState({ email: null, isB2B: false });
  const isB2BDealer =
    Boolean(session?.user?.email) &&
    ((session?.user?.role === "DEALER" && session?.user?.isApproved !== false) ||
      (b2bApiStatus.email === session?.user?.email && b2bApiStatus.isB2B));

  useEffect(() => {
    const email = session?.user?.email;
    if (!email) return;
    let active = true;
    fetch(`/api/b2b/limits?t=${Date.now()}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && data && typeof data.isB2B === "boolean") {
          setB2bApiStatus({ email, isB2B: data.isB2B });
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [session?.user?.email]);

  useEffect(() => {
    const handleCartChange = () => {
      const updated = getCart();
      setCartItems(Array.isArray(updated) ? updated : []);
    };
    const handleOpenDrawer = () => {
      handleCartChange();
      setCartOpen(true);
    };
    const syncTimer = window.setTimeout(handleCartChange, 0);
    window.addEventListener("pekefe_cart_changed", handleCartChange);
    window.addEventListener("pekefe_open_cart_drawer", handleOpenDrawer);
    return () => {
      window.clearTimeout(syncTimer);
      window.removeEventListener("pekefe_cart_changed", handleCartChange);
      window.removeEventListener("pekefe_open_cart_drawer", handleOpenDrawer);
    };
  }, []);

  // Close profile and category dropdowns on outside click or Escape
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpenPath(null);
      }
      if (navRef.current && !navRef.current.contains(e.target)) {
        setDropdownState({ path: null, slug: null });
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setDropdownState({ path: null, slug: null });
        setProfileOpenPath(null);
        setMobileMenuOpenPath(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const updateQty = (id, delta) => {
    updateCartQty(id, delta);
    setCartItems(getCart());
  };
  const removeItem = (id) => {
    removeFromCart(id);
    setCartItems(getCart());
  };

  const safeItems = Array.isArray(cartItems) ? cartItems : [];
  const subtotal = safeItems.reduce((acc, item) => acc + item.price * (item.quantity || 1), 0);
  const cartCount = safeItems.reduce((acc, item) => acc + (item.quantity || 1), 0);

  const isLinkActive = (path, isMenuOpen = false) => {
    const isActive = path === "/" ? pathname === "/" : pathname.startsWith(path);
    const hasAnotherMenuOpen = Boolean(openDropdownSlug) && !isMenuOpen;
    return isMenuOpen || (isActive && !hasAnotherMenuOpen);
  };

  const getLinkClass = (path, isMenuOpen = false) => {
    const base =
      "group relative inline-flex items-center gap-1.5 xl:gap-2 whitespace-nowrap shrink-0 px-2.5 xl:px-3 py-1.5 rounded-full text-[12px] xl:text-[13px] 2xl:text-[13.5px] font-sans font-semibold tracking-[0.01em] transition-all duration-200 border";
    const active = isLinkActive(path, isMenuOpen);

    if (active) {
      return `${base} bg-gradient-to-b from-[#FAF3E6] to-[#F3E7D2] text-[#6B1D2F] border-[#C58B32]/42 font-bold shadow-[0_2px_10px_rgba(107,29,47,0.07)]`;
    }
    return `${base} bg-transparent text-[#2A1F1B] border-transparent hover:bg-[#FAF4EA] hover:border-[#8B5E3C]/22 hover:text-[#6B1D2F]`;
  };

  const renderResponsiveLabel = (label) => {
    if (label.endsWith(" Çeşitleri")) {
      const baseWord = label.slice(0, -" Çeşitleri".length);
      return (
        <>
          {baseWord}
          <span className="hidden 2xl:inline"> Çeşitleri</span>
        </>
      );
    }
    if (label.endsWith(" Ürünleri")) {
      const baseWord = label.slice(0, -" Ürünleri".length);
      return (
        <>
          {baseWord}
          <span className="hidden 2xl:inline"> Ürünleri</span>
        </>
      );
    }
    if (label.startsWith("Doğal ")) {
      const rest = label.slice("Doğal ".length);
      return (
        <>
          <span className="hidden 2xl:inline">Doğal </span>
          {rest}
        </>
      );
    }
    return label;
  };

  const handleSignOut = async () => {
    setProfileOpen(false);
    await signOut({ callbackUrl: "/" });
  };

  // Masaüstü üst çubuğunda ferahlık için "Hediyelik Lezzetler"i ve alt setlerini "Yöresel Ürünler" mega menüsü altında grupla
  const desktopNavCategories = mainCategories.filter(
    (c) => c.slug !== "hediyelik-lezzetler"
  );
  const giftCategory = mainCategories.find((c) => c.slug === "hediyelik-lezzetler");
  const giftSubCategories = giftCategory ? getSubCategories(giftCategory.id) : [];

  return (
    <>
      <nav
        className={`sticky top-0 z-50 transition-all duration-300 border-b ${
          isScrolled
            ? "bg-[#FDFBF7]/98 backdrop-blur-lg shadow-[0_8px_28px_rgba(42,31,27,0.08)] border-[#8B5E3C]/22"
            : "bg-[#FDFBF7]/94 backdrop-blur-md shadow-[0_4px_20px_rgba(97,0,0,0.04)] border-[#8B5E3C]/14"
        }`}
        aria-label="Ana Navigasyon"
      >
        <div className="max-w-[1400px] mx-auto px-3 sm:px-4 lg:px-6 h-16 md:h-[76px] flex items-center justify-between gap-2 xl:gap-4 w-full">

          {/* Brand Logo — Beyaz sticker kutusunu karıştırmadan doğrudan krem zemine oturt */}
          <div className="flex items-center shrink-0 z-10 py-1.5">
            <Link href="/" className="group flex items-center gap-1.5 sm:gap-2.5 tracking-tight hover:opacity-92 transition-opacity whitespace-nowrap">
              <Image
                src={logoSrc}
                onError={() => setFailedLogoUrl(cmsData?.logoUrl || "/logo.png")}
                alt={cmsData?.siteName || "PEKEFE Logo"}
                width={52}
                height={52}
                priority
                className="h-9 sm:h-10 md:h-11 w-auto object-contain mix-blend-multiply group-hover:scale-[1.04] transition-transform duration-300"
              />
              <div className="flex flex-col justify-center">
                <span className="font-serif font-bold text-lg sm:text-xl md:text-[22px] tracking-[0.04em] text-[#6B1D2F] leading-none">
                  {cmsData?.siteName ? cmsData.siteName.split(" ")[0] : "PEKEFE"}
                </span>
                <span className="block text-[8.5px] sm:text-[10px] xl:text-[10.5px] font-sans font-semibold tracking-[0.015em] sm:tracking-[0.04em] text-[#8B5E3C] leading-none mt-0.5 sm:mt-1">
                  İspir Yöresel Ürünler
                </span>
              </div>
            </Link>
          </div>

          {/* Desktop Navigation Links — Editoryal Alt Çizgili Zanaat Menüsü */}
          <ul ref={navRef} className="hidden lg:flex items-center justify-center gap-0.5 xl:gap-1 2xl:gap-1.5 flex-1 min-w-0 h-full list-none m-0 p-0">
            <li className="flex items-center shrink-0">
              <Link href="/" className={getLinkClass("/")}>
                <span
                  className={`hidden xl:flex w-[22px] h-[22px] 2xl:w-6 2xl:h-6 rounded-full items-center justify-center transition-all duration-250 group-hover:scale-105 shrink-0 border ${
                    isLinkActive("/")
                      ? "bg-gradient-to-br from-[#7A1E33] to-[#4A0D1B] border-[#E9C176]/60 shadow-[0_2px_8px_rgba(107,29,47,0.22)]"
                      : "bg-gradient-to-br from-[#FFFDF8] to-[#EFE1C6] border-[#C58B32]/30 shadow-[inset_0_1px_1px_rgba(255,255,255,0.85),0_1px_3px_rgba(73,51,38,0.07)] group-hover:border-[#C58B32]/50"
                  }`}
                >
                  <HomeEstateIcon isActive={isLinkActive("/")} className="w-3 h-3 2xl:w-3.5 2xl:h-3.5" />
                </span>
                <span>Ana Sayfa</span>
              </Link>
            </li>

            <li aria-hidden="true" className="hidden 2xl:block h-4 w-px bg-[#8B5E3C]/20 mx-0.5 shrink-0" />

            {desktopNavCategories.map((cat, idx) => {
              const subs = getSubCategories(cat.id);
              const catHref = `/${cat.slug}`;
              const label = NAV_SHORT_LABELS[cat.slug] || cat.name;
              const isDropdownOpen = openDropdownSlug === cat.slug;
              const isCatActive = isLinkActive(catHref, isDropdownOpen);
              const menuId = `mega-menu-${cat.slug}`;
              const panelAlignClass =
                idx === 0
                  ? "left-0"
                  : idx >= desktopNavCategories.length - 1
                  ? "right-0"
                  : "left-1/2 -translate-x-1/2";
              const mediaConfig = MEGA_MENU_PRODUCTION_MEDIA[cat.slug] || {
                src: cat.image || "/ispir-manzara-hero.png",
                imgClass: "object-cover object-center group-hover:scale-105",
                badge: "Erzurum İspir",
                originNote: "Geleneksel Üretim",
              };
              const isYoresel = cat.slug === "yoresel-urunler";

              if (subs.length === 0) {
                return (
                  <li key={cat.id} className="flex items-center shrink-0">
                    <Link href={catHref} className={getLinkClass(catHref)}>
                      <span
                        className={`hidden xl:flex w-[22px] h-[22px] 2xl:w-6 2xl:h-6 rounded-full items-center justify-center transition-all duration-250 group-hover:scale-105 shrink-0 border ${
                          isCatActive
                            ? "bg-gradient-to-br from-[#7A1E33] to-[#4A0D1B] border-[#E9C176]/60 shadow-[0_2px_8px_rgba(107,29,47,0.22)]"
                            : "bg-gradient-to-br from-[#FFFDF8] to-[#EFE1C6] border-[#C58B32]/30 shadow-[inset_0_1px_1px_rgba(255,255,255,0.85),0_1px_3px_rgba(73,51,38,0.07)] group-hover:border-[#C58B32]/50"
                        }`}
                      >
                        <CategoryMiniIcon name={label} isActive={isCatActive} className="w-3 h-3 2xl:w-3.5 2xl:h-3.5" />
                      </span>
                      <span>{renderResponsiveLabel(label)}</span>
                    </Link>
                  </li>
                );
              }

              return (
                <li
                  key={cat.id}
                  className="relative h-full flex items-center shrink-0"
                  onMouseEnter={() => handleDropdownEnter(cat.slug)}
                  onMouseLeave={handleDropdownLeave}
                  onKeyDown={(e) => {
                    if (e.key === "ArrowDown" && !isDropdownOpen) {
                      e.preventDefault();
                      setOpenDropdownSlug(cat.slug);
                    }
                  }}
                >
                  <div className={getLinkClass(catHref, isDropdownOpen)}>
                    <Link
                      href={catHref}
                      onClick={() => setOpenDropdownSlug(null)}
                      onFocus={() => handleDropdownEnter(cat.slug)}
                      className="relative z-10 inline-flex items-center gap-1.5"
                    >
                      <span
                        className={`hidden xl:flex w-[22px] h-[22px] 2xl:w-6 2xl:h-6 rounded-full items-center justify-center transition-all duration-250 group-hover:scale-105 shrink-0 border ${
                          isCatActive
                            ? "bg-gradient-to-br from-[#7A1E33] to-[#4A0D1B] border-[#E9C176]/60 shadow-[0_2px_8px_rgba(107,29,47,0.22)]"
                            : "bg-gradient-to-br from-[#FFFDF8] to-[#EFE1C6] border-[#C58B32]/30 shadow-[inset_0_1px_1px_rgba(255,255,255,0.85),0_1px_3px_rgba(73,51,38,0.07)] group-hover:border-[#C58B32]/50"
                        }`}
                      >
                        <CategoryMiniIcon name={label} isActive={isCatActive} className="w-3 h-3 2xl:w-3.5 2xl:h-3.5" />
                      </span>
                      <span>{renderResponsiveLabel(label)}</span>
                    </Link>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        clearMenuTimers();
                        // Fareyle gelip hemen oka tıklamada hover'ın açtığı menüyü aynı anda kapatma
                        if (isDropdownOpen && Date.now() - openedByHoverAtRef.current < 400) {
                          openedByHoverAtRef.current = 0;
                          return;
                        }
                        setOpenDropdownSlug(isDropdownOpen ? null : cat.slug);
                      }}
                      aria-label={`${label} alt kategorilerini aç`}
                      aria-controls={menuId}
                      aria-haspopup="true"
                      aria-expanded={isDropdownOpen}
                      className={`relative z-10 p-0.5 rounded-full transition-colors cursor-pointer shrink-0 ${
                        isDropdownOpen
                          ? "text-[#6B1D2F]"
                          : "text-[#8B5E3C]/80 hover:text-[#6B1D2F]"
                      }`}
                    >
                      <svg
                        className={`w-3.5 h-3.5 transition-transform duration-200 ease-out ${isDropdownOpen ? "rotate-180" : ""}`}
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>
                  </div>

                  {/* Kesintisiz Hover Köprüsü + Editoryal 2-Kolon (%42 / %58) Mega Menü */}
                  <div
                    id={menuId}
                    role="region"
                    aria-label={`${label} alt menüsü`}
                    aria-hidden={!isDropdownOpen}
                    onMouseEnter={() => {
                      clearMenuTimers();
                      setOpenDropdownSlug(cat.slug);
                    }}
                    className={`absolute top-full pt-2.5 w-[min(640px,calc(100vw-2rem))] z-50 transition-all duration-200 ease-out before:content-[''] before:absolute before:-top-3 before:inset-x-0 before:h-4 ${panelAlignClass} ${
                      isDropdownOpen
                        ? "visible opacity-100 translate-y-0 pointer-events-auto"
                        : "invisible opacity-0 -translate-y-1.5 pointer-events-none"
                    }`}
                  >
                    <div className="bg-[#FDFBF7] dark:bg-stone-900 rounded-2xl shadow-[0_24px_60px_rgba(33,22,18,0.16)] border border-[#8B5E3C]/20 border-t-2 border-t-[#6B1D2F] overflow-hidden grid grid-cols-[42%_58%]">
                      {/* Sol %42 — Kinfolk Editoryal Üretim Kartı */}
                      <Link
                        href={catHref}
                        onClick={() => setOpenDropdownSlug(null)}
                        tabIndex={isDropdownOpen ? 0 : -1}
                        className="relative group overflow-hidden bg-[#211912] min-h-[290px] flex flex-col justify-between p-5"
                      >
                        <Image
                          src={mediaConfig.src}
                          alt={`${cat.name} — İspir Geleneksel Üretim`}
                          fill
                          sizes="280px"
                          className={`${mediaConfig.imgClass} transition-transform duration-700 ease-out`}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#190A0D]/95 via-[#240E12]/45 to-[#190A0D]/30" />

                        <div className="relative z-10 flex items-center justify-between">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/35 backdrop-blur-md border border-white/15 text-[10px] font-sans font-semibold tracking-wider text-amber-100">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#E5BA6D]" aria-hidden="true" />
                            {mediaConfig.originNote}
                          </span>
                        </div>

                        <div className="relative z-10">
                          <p className="text-[10px] font-sans font-bold uppercase tracking-[0.18em] text-[#E5BA6D] mb-1.5">
                            {mediaConfig.badge}
                          </p>
                          <p className="font-serif text-xl font-bold text-white leading-tight">
                            {cat.name}
                          </p>
                          <div className="w-10 h-0.5 bg-[#C58B32] my-3 rounded-full" />
                          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/14 backdrop-blur-sm border border-white/20 text-xs font-semibold text-white group-hover:bg-white/22 group-hover:translate-x-0.5 transition-all">
                            Koleksiyonu İncele
                            <span aria-hidden="true">→</span>
                          </span>
                        </div>
                      </Link>

                      {/* Sağ %58 — Zengin Görsel & Etiketli Alt Kategoriler */}
                      <div className="p-5 flex flex-col justify-between bg-[#FDFBF7] dark:bg-stone-900">
                        <div>
                          <div className="flex items-center justify-between px-2.5 mb-2.5">
                            <p className="text-[10.5px] font-sans font-bold uppercase tracking-[0.16em] text-[#8B5E3C]">
                              Alt Kategoriler & Seçkiler
                            </p>
                            <span className="text-[10px] font-sans font-semibold text-[#6B1D2F]/80">
                              {subs.length} Başlık
                            </span>
                          </div>

                          <div className="space-y-1.5">
                            {subs.map((sub) => {
                              const subDesc =
                                MEGA_MENU_SUB_DESCRIPTIONS[sub.slug] ||
                                sub.shortDesc ||
                                "";
                              const subTag = MEGA_MENU_SUB_TAGS[sub.slug];
                              const subThumb =
                                MEGA_MENU_SUB_FALLBACK_IMAGES[sub.slug] ||
                                sub.image ||
                                mediaConfig.src;
                              const isSubActive = pathname === `/${cat.slug}/${sub.slug}`;
                              return (
                                <Link
                                  key={sub.id}
                                  href={`/${cat.slug}/${sub.slug}`}
                                  onClick={() => setOpenDropdownSlug(null)}
                                  tabIndex={isDropdownOpen ? 0 : -1}
                                  className={`group/sub flex items-center gap-3 px-2.5 py-2 rounded-xl border transition-all duration-150 ${
                                    isSubActive
                                      ? "bg-[#6B1D2F]/8 border-[#6B1D2F]/25 text-[#6B1D2F]"
                                      : "bg-transparent border-transparent text-[#2A1F1B] dark:text-stone-200 hover:bg-white hover:border-[#8B5E3C]/18 hover:shadow-[0_4px_14px_rgba(33,22,18,0.05)] hover:text-[#6B1D2F]"
                                  }`}
                                >
                                  <div className="relative w-10 h-10 rounded-lg overflow-hidden shrink-0 border border-[#8B5E3C]/20 bg-[#F4ECE0]">
                                    <Image
                                      src={subThumb}
                                      alt={sub.name}
                                      fill
                                      sizes="40px"
                                      className="object-cover object-center group-hover/sub:scale-105 transition-transform duration-300"
                                    />
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <span className="text-[13.5px] font-bold leading-snug">
                                        {sub.name}
                                      </span>
                                      {subTag && (
                                        <span className="text-[9.5px] font-sans font-semibold px-2 py-0.5 rounded-full bg-[#F3E8D6] text-[#784A16] leading-none">
                                          {subTag}
                                        </span>
                                      )}
                                    </div>
                                    {subDesc && (
                                      <span className="block text-[11.5px] text-stone-600 dark:text-stone-400 leading-snug mt-0.5 line-clamp-1">
                                        {subDesc}
                                      </span>
                                    )}
                                  </div>
                                  <span
                                    aria-hidden="true"
                                    className="text-xs font-semibold text-stone-400 group-hover/sub:text-[#6B1D2F] group-hover/sub:translate-x-0.5 transition-all shrink-0"
                                  >
                                    →
                                  </span>
                                </Link>
                              );
                            })}

                            {isYoresel && (
                              <div className="mt-2 pt-2 border-t border-[#8B5E3C]/12">
                                <Link
                                  href="/hediyelik-lezzetler"
                                  onClick={() => setOpenDropdownSlug(null)}
                                  tabIndex={isDropdownOpen ? 0 : -1}
                                  className={`group/sub flex items-center gap-3 px-2.5 py-2 rounded-xl border transition-all duration-150 ${
                                    pathname.startsWith("/hediyelik-lezzetler")
                                      ? "bg-[#6B1D2F]/8 border-[#6B1D2F]/25 text-[#6B1D2F]"
                                      : "bg-white/60 border-[#C58B32]/25 text-[#2A1F1B] dark:text-stone-200 hover:bg-white hover:border-[#6B1D2F]/25 hover:text-[#6B1D2F]"
                                  }`}
                                >
                                  <div className="relative w-10 h-10 rounded-lg overflow-hidden shrink-0 border border-[#C58B32]/30 bg-[#F4ECE0]">
                                    <Image
                                      src="/ispir-pestil-kome-kompozisyon.png"
                                      alt="Hediyelik Lezzetler"
                                      fill
                                      sizes="40px"
                                      className="object-cover object-center group-hover/sub:scale-105 transition-transform duration-300"
                                    />
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-2">
                                      <span className="text-[13.5px] font-bold leading-snug">
                                        Hediyelik Lezzetler
                                      </span>
                                      <span className="text-[9.5px] font-sans font-semibold px-2 py-0.5 rounded-full bg-[#6B1D2F]/10 text-[#6B1D2F] leading-none">
                                        Hediye Seçkisi
                                      </span>
                                    </div>
                                    <span className="block text-[11.5px] text-stone-600 dark:text-stone-400 leading-snug mt-0.5 line-clamp-1">
                                      Özel günler ve kurumsal ikramlara şık İspir kutuları.
                                    </span>
                                  </div>
                                  <span
                                    aria-hidden="true"
                                    className="text-xs font-semibold text-stone-400 group-hover/sub:text-[#6B1D2F] group-hover/sub:translate-x-0.5 transition-all shrink-0"
                                  >
                                    →
                                  </span>
                                </Link>

                                {giftSubCategories.length > 0 && (
                                  <div className="flex flex-wrap gap-1.5 px-2.5 pt-2">
                                    {giftSubCategories.map((gSub) => (
                                      <Link
                                        key={gSub.id}
                                        href={`/hediyelik-lezzetler/${gSub.slug}`}
                                        onClick={() => setOpenDropdownSlug(null)}
                                        tabIndex={isDropdownOpen ? 0 : -1}
                                        className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#F5EBD9]/80 hover:bg-[#6B1D2F] text-[#5C3A24] hover:text-white border border-[#8B5E3C]/18 transition-colors"
                                      >
                                        {gSub.name}
                                      </Link>
                                    ))}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="mt-4 pt-3 border-t border-[#8B5E3C]/15 px-2.5 flex items-center justify-between gap-2">
                          <Link
                            href={catHref}
                            onClick={() => setOpenDropdownSlug(null)}
                            tabIndex={isDropdownOpen ? 0 : -1}
                            className="text-xs font-bold text-[#6B1D2F] hover:underline inline-flex items-center gap-1"
                          >
                            Tüm {cat.name} →
                          </Link>
                          <Link
                            href="/kategoriler"
                            onClick={() => setOpenDropdownSlug(null)}
                            tabIndex={isDropdownOpen ? 0 : -1}
                            className="text-[11px] font-semibold text-stone-500 hover:text-[#6B1D2F] transition-colors"
                          >
                            Tüm Koleksiyon
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}

            <li aria-hidden="true" className="hidden 2xl:block h-4 w-px bg-[#8B5E3C]/20 mx-0.5 shrink-0" />

            <li className="flex items-center shrink-0">
              <Link href="/hikayemiz" className={getLinkClass("/hikayemiz")}>
                <span
                  className={`hidden xl:flex w-[22px] h-[22px] 2xl:w-6 2xl:h-6 rounded-full items-center justify-center transition-all duration-250 group-hover:scale-105 shrink-0 border ${
                    isLinkActive("/hikayemiz")
                      ? "bg-gradient-to-br from-[#7A1E33] to-[#4A0D1B] border-[#E9C176]/60 shadow-[0_2px_8px_rgba(107,29,47,0.22)]"
                      : "bg-gradient-to-br from-[#FFFDF8] to-[#EFE1C6] border-[#C58B32]/30 shadow-[inset_0_1px_1px_rgba(255,255,255,0.85),0_1px_3px_rgba(73,51,38,0.07)] group-hover:border-[#C58B32]/50"
                  }`}
                >
                  <HeritageBookIcon isActive={isLinkActive("/hikayemiz")} className="w-3 h-3 2xl:w-3.5 2xl:h-3.5" />
                </span>
                <span>Hikâyemiz</span>
              </Link>
            </li>
          </ul>

          {/* Trailing Actions — PEKEFE Özel Çift Tonlu Madalyon Aksiyonları */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">

            {/* User Profile Button */}
            <div className="relative" ref={profileRef}>
              <button
                onClick={() => setProfileOpen(!profileOpen)}
                className="group relative overflow-hidden flex items-center gap-1.5 p-1.5 rounded-full bg-[#FAF2E6]/80 border border-[#8B5E3C]/20 hover:border-[#610000]/40 hover:bg-[#FAF0E2] transition-all cursor-pointer active:scale-95"
                aria-label="Kullanıcı Menüsü"
                aria-expanded={profileOpen}
              >
                <span className="pekefe-medallion-sheen" />
                {isLoggedIn ? (
                  <div className="relative z-10 flex items-center gap-1.5 pr-1">
                    <div className="w-7 h-7 md:w-8 md:h-8 rounded-full bg-gradient-to-br from-[#7A1422] to-[#520610] text-[#FFFDF8] text-xs md:text-sm font-bold flex items-center justify-center ring-2 ring-[#FED488]/55 shadow-xs transition-transform duration-300 group-hover:scale-105">
                      {userInitial}
                    </div>
                    <svg className={`w-3 h-3 text-[#610000] transition-transform duration-200 ${profileOpen ? "rotate-180" : ""}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>
                ) : (
                  <span className="relative z-10 w-7 h-7 md:w-8 md:h-8 rounded-full flex items-center justify-center text-[#610000]">
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.9"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="w-[18px] h-[18px] md:w-5 md:h-5"
                    >
                      <circle cx="12" cy="8.5" r="3.5" />
                      <path d="M5.5 19.5c1.3-3.1 3.7-4.5 6.5-4.5s5.2 1.4 6.5 4.5" />
                    </svg>
                  </span>
                )}
              </button>

              {/* Profile Dropdown */}
              {profileOpen && (
                <div className="absolute right-0 top-full mt-2 w-[min(16rem,calc(100vw-2rem))] bg-surface-container-lowest rounded-2xl shadow-xl border border-outline-variant/20 overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-200">
                  {isLoggedIn ? (
                    <>
                      {/* User Info Header */}
                      <div className="px-4 py-4 bg-primary/5 border-b border-outline-variant/10">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-primary text-white text-base font-bold flex items-center justify-center">
                            {userInitial}
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-sm text-on-surface truncate">{userName}</p>
                            <p className="text-xs text-on-surface-variant truncate">{session?.user?.email}</p>
                          </div>
                        </div>
                      </div>

                      {/* Menu Items */}
                      <div className="py-2">
                        <Link href="/hesap" onClick={() => setProfileOpen(false)} className="flex items-center gap-3 px-4 py-3 text-sm text-on-surface hover:bg-surface-container-low transition-colors">
                          <span className="material-symbols-outlined text-[18px] text-primary">person</span>
                          Hesabım
                        </Link>
                        <Link href="/hesap" onClick={() => setProfileOpen(false)} className="flex items-center gap-3 px-4 py-3 text-sm text-on-surface hover:bg-surface-container-low transition-colors">
                          <span className="material-symbols-outlined text-[18px] text-primary">shopping_bag</span>
                          Siparişlerim
                        </Link>
                        {!isB2BDealer && (
                          <Link href="/b2b" onClick={() => setProfileOpen(false)} className="flex items-center gap-3 px-4 py-3 text-sm text-on-surface hover:bg-surface-container-low transition-colors">
                            <span className="material-symbols-outlined text-[18px] text-primary">business</span>
                            B2B Bayilik Başvurusu
                          </Link>
                        )}
                        {isAdmin && (
                          <Link href="/admin" onClick={() => setProfileOpen(false)} className="flex items-center gap-3 px-4 py-3 text-sm text-secondary hover:bg-secondary/5 transition-colors border-t border-outline-variant/10">
                            <span className="material-symbols-outlined text-[18px] text-secondary">admin_panel_settings</span>
                            Yönetim Paneli
                          </Link>
                        )}
                        <div className="border-t border-outline-variant/10 mt-1 pt-1">
                          <button
                            onClick={handleSignOut}
                            className="w-full flex items-center gap-3 px-4 py-3 text-sm text-error hover:bg-error/5 transition-colors cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-[18px]">logout</span>
                            Çıkış Yap
                          </button>
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      {/* Guest View */}
                      <div className="px-4 py-4 bg-primary/5 border-b border-outline-variant/10">
                        <p className="font-bold text-sm text-on-surface">Hesabınıza Giriş Yapın</p>
                        <p className="text-xs text-on-surface-variant mt-0.5">Siparişlerinizi takip edin, özel tekliflerden yararlanın.</p>
                      </div>
                      <div className="p-4 space-y-3">
                        <Link
                          href="/giris"
                          onClick={() => setProfileOpen(false)}
                          className="flex items-center justify-center gap-2 w-full px-4 py-2.5 bg-primary text-white rounded-lg text-sm font-bold hover:bg-primary/90 transition-colors"
                        >
                          <span className="material-symbols-outlined text-[16px]">login</span>
                          Giriş Yap
                        </Link>
                        <Link
                          href="/kayit"
                          onClick={() => setProfileOpen(false)}
                          className="flex items-center justify-center gap-2 w-full px-4 py-2.5 border border-primary text-primary rounded-lg text-sm font-bold hover:bg-primary/5 transition-colors"
                        >
                          <span className="material-symbols-outlined text-[16px]">person_add</span>
                          Üye Ol
                        </Link>
                        <div className="border-t border-outline-variant/10 pt-3 space-y-1">
                          <Link href="/b2b" onClick={() => setProfileOpen(false)} className="flex items-center gap-2 text-xs text-on-surface-variant hover:text-primary transition-colors py-1">
                            <span className="material-symbols-outlined text-[14px]">business</span>
                            B2B Bayilik Başvurusu
                          </Link>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Compact Search Icon Button (opens ⌘K modal) */}
            <button
              onClick={() => setSearchOpen(true)}
              className="group relative overflow-hidden w-9 h-9 md:w-10 md:h-10 rounded-full bg-[#FAF2E6]/85 border border-[#8B5E3C]/25 hover:border-[#610000]/45 hover:bg-[#FAF0E2] hover:-translate-y-0.5 shadow-[0_2px_8px_rgba(97,0,0,0.04)] transition-all cursor-pointer flex items-center justify-center shrink-0 active:scale-95"
              aria-label="Ürün Ara"
              title="Ürün Ara (⌘K)"
            >
              <span className="pekefe-medallion-sheen" />
              <span className="relative z-10 transition-transform duration-300 group-hover:scale-110">
                <ArtisanSearchIcon className="w-[18px] h-[18px] md:w-5 md:h-5" />
              </span>
            </button>

            {/* Cart Button */}
            <button
              onClick={() => setCartOpen(true)}
              className="group relative overflow-visible w-9 h-9 md:w-10 md:h-10 rounded-full bg-[#FAF2E6]/85 border border-[#8B5E3C]/25 hover:border-[#610000]/45 hover:bg-[#FAF0E2] hover:-translate-y-0.5 shadow-[0_2px_8px_rgba(97,0,0,0.04)] transition-all cursor-pointer flex items-center justify-center shrink-0 active:scale-95"
              aria-label="Sepet Çekmecesini Aç"
            >
              <span className="pointer-events-none absolute inset-0 rounded-full overflow-hidden">
                <span className="pekefe-medallion-sheen" />
              </span>
              <span className="relative z-10 transition-transform duration-300 group-hover:scale-110">
                <ArtisanBagIcon className="w-[18px] h-[18px] md:w-5 md:h-5" />
              </span>
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 z-20 bg-gradient-to-br from-[#7A1422] to-[#520610] text-[#FED488] text-[10px] min-w-[18px] h-[18px] px-1 flex items-center justify-center rounded-full font-extrabold shadow-sm border border-[#FDFBF7]">
                  {cartCount}
                </span>
              )}
            </button>

            {/* Mobile Menu Button */}
            <button
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="lg:hidden p-2 rounded-xl bg-surface-container-low hover:bg-surface-container-high transition-all cursor-pointer text-primary flex items-center justify-center w-10 h-10 border border-outline-variant/20"
              aria-label="Menü"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? (
                <svg className="w-6 h-6 stroke-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                </svg>
              ) : (
                <svg className="w-6 h-6 stroke-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              )}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-outline-variant/10 bg-surface-container-lowest/98 dark:bg-stone-950/98 backdrop-blur-xl shadow-2xl max-h-[calc(100dvh-4rem)] overflow-y-auto overscroll-contain">
            <div className="max-w-7xl mx-auto px-4 py-4 space-y-1.5 pb-8">
              <Link
                href="/"
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${
                  pathname === "/"
                    ? "bg-[#FAF0E2] text-[#610000] font-bold"
                    : "text-on-surface hover:bg-[#FAF5EC]"
                }`}
              >
                <span className={`w-8 h-8 rounded-full flex items-center justify-center ${pathname === "/" ? "bg-gradient-to-br from-[#7A1422] to-[#520610]" : "bg-[#F6ECDD]"}`}>
                  <HomeEstateIcon isActive={pathname === "/"} className="w-4 h-4" />
                </span>
                <span>Ana Sayfa</span>
              </Link>

              <Link
                href="/kategoriler"
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${
                  pathname.startsWith("/kategoriler")
                    ? "bg-[#FAF0E2] text-[#610000] font-bold"
                    : "text-on-surface hover:bg-[#FAF5EC]"
                }`}
              >
                <span className={`w-8 h-8 rounded-full flex items-center justify-center ${pathname.startsWith("/kategoriler") ? "bg-gradient-to-br from-[#7A1422] to-[#520610]" : "bg-[#F6ECDD]"}`}>
                  <CategoryMiniIcon name="Tümü" isActive={pathname.startsWith("/kategoriler")} className="w-4 h-4" />
                </span>
                <span>Tüm Ürünler</span>
              </Link>

              {/* Dinamik Ana ve Alt Kategoriler (Görsel + Tam Cümle Alt Açıklamalar) */}
              <div className="py-2 border-y border-outline-variant/15 my-2 space-y-1.5">
                <p className="px-4 text-[10px] font-bold uppercase tracking-[0.2em] text-[#8B5E3C] mb-1">
                  Kategoriler
                </p>
                {mainCategories.map((cat) => {
                  const subs = getSubCategories(cat.id);
                  const catHref = `/${cat.slug}`;
                  const label = NAV_SHORT_LABELS[cat.slug] || cat.name;
                  const isExpanded = expandedMobileSlug === cat.slug;
                  const isActive = pathname.startsWith(catHref);
                  const mediaConfig = MEGA_MENU_PRODUCTION_MEDIA[cat.slug] || {
                    src: cat.image || "/ispir-manzara-hero.png",
                    badge: "Erzurum İspir",
                  };

                  return (
                    <div
                      key={cat.id}
                      className={`rounded-2xl overflow-hidden border transition-colors ${
                        isExpanded
                          ? "border-[#6b1d2f]/20 bg-[#FAF8F5] dark:bg-stone-900"
                          : "border-transparent"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <Link
                          href={catHref}
                          onClick={() => setMobileMenuOpen(false)}
                          className={`flex-1 flex items-center gap-3 px-3 py-2.5 text-sm font-semibold transition-colors min-w-0 ${
                            isActive || isExpanded
                              ? "text-[#6b1d2f] dark:text-amber-400 font-bold"
                              : "text-on-surface hover:text-[#6b1d2f]"
                          }`}
                        >
                          <div className="relative w-10 h-10 rounded-xl overflow-hidden shrink-0 border border-stone-200/80 bg-stone-100">
                            <Image
                              src={mediaConfig.src}
                              alt={cat.name}
                              fill
                              sizes="40px"
                              className="object-cover object-center"
                            />
                          </div>
                          <div className="min-w-0">
                            <span className="block truncate leading-tight">{label}</span>
                            <span className="block text-[11px] font-normal text-stone-500 truncate mt-0.5">
                              {mediaConfig.badge}
                            </span>
                          </div>
                        </Link>
                        {subs.length > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedMobileSlug(isExpanded ? null : cat.slug)
                            }
                            className="w-11 h-11 flex items-center justify-center text-stone-500 hover:text-[#6b1d2f] cursor-pointer shrink-0"
                            aria-label={`${label} alt kategorilerini ${isExpanded ? "gizle" : "göster"}`}
                            aria-expanded={isExpanded}
                          >
                            <svg
                              className={`w-4 h-4 transition-transform duration-200 ${isExpanded ? "rotate-180 text-[#6b1d2f]" : ""}`}
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                            </svg>
                          </button>
                        )}
                      </div>

                      {subs.length > 0 && isExpanded && (
                        <div className="px-3 pb-3 pt-1 space-y-1.5">
                          {subs.map((sub) => {
                            const subDesc =
                              MEGA_MENU_SUB_DESCRIPTIONS[sub.slug] ||
                              sub.shortDesc ||
                              "";
                            const subTag = MEGA_MENU_SUB_TAGS[sub.slug];
                            const subThumb =
                              MEGA_MENU_SUB_FALLBACK_IMAGES[sub.slug] ||
                              sub.image ||
                              mediaConfig.src;
                            return (
                              <Link
                                key={sub.id}
                                href={`/${cat.slug}/${sub.slug}`}
                                onClick={() => setMobileMenuOpen(false)}
                                className={`flex items-center gap-2.5 py-2 px-2.5 rounded-xl border transition-colors ${
                                  pathname === `/${cat.slug}/${sub.slug}`
                                    ? "bg-[#6B1D2F]/10 border-[#6B1D2F]/25 text-[#6B1D2F]"
                                    : "bg-white dark:bg-stone-950/60 border-[#8B5E3C]/10 text-[#2A1F1B] dark:text-stone-200 hover:text-[#6B1D2F]"
                                }`}
                              >
                                <div className="relative w-9 h-9 rounded-lg overflow-hidden shrink-0 border border-[#8B5E3C]/15 bg-[#F4ECE0]">
                                  <Image
                                    src={subThumb}
                                    alt={sub.name}
                                    fill
                                    sizes="36px"
                                    className="object-cover object-center"
                                  />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className="text-[13px] font-bold leading-snug">
                                      {sub.name}
                                    </span>
                                    {subTag && (
                                      <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded-full bg-[#F3E8D6] text-[#784A16] leading-none">
                                        {subTag}
                                      </span>
                                    )}
                                  </div>
                                  {subDesc && (
                                    <span className="block text-[11px] text-stone-500 dark:text-stone-400 leading-snug mt-0.5 line-clamp-1">
                                      {subDesc}
                                    </span>
                                  )}
                                </div>
                                <span aria-hidden="true" className="text-xs text-stone-400 shrink-0">
                                  →
                                </span>
                              </Link>
                            );
                          })}
                          <Link
                            href={catHref}
                            onClick={() => setMobileMenuOpen(false)}
                            className="block pt-1.5 px-2 text-xs font-bold text-[#6B1D2F]"
                          >
                            Tüm {cat.name} →
                          </Link>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <Link
                href="/hikayemiz"
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${
                  pathname.startsWith("/hikayemiz")
                    ? "bg-[#FAF2E5] text-[#6B1D2F] font-bold"
                    : "text-on-surface hover:bg-[#FAF5EC]"
                }`}
              >
                <span className={`w-8 h-8 rounded-full flex items-center justify-center ${pathname.startsWith("/hikayemiz") ? "bg-gradient-to-br from-[#7A1422] to-[#520610]" : "bg-[#F6ECDD]"}`}>
                  <HeritageBookIcon isActive={pathname.startsWith("/hikayemiz")} className="w-4 h-4" />
                </span>
                <span>Hikâyemiz</span>
              </Link>

              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-outline-variant/10">
                <Link
                  href="/tesisimiz"
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-center py-2 px-2 rounded-lg text-xs font-medium text-on-surface-variant hover:bg-surface-container-low hover:text-primary"
                >
                  Tesisimiz
                </Link>
                <Link
                  href="/blog"
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-center py-2 px-2 rounded-lg text-xs font-medium text-on-surface-variant hover:bg-surface-container-low hover:text-primary"
                >
                  Blog
                </Link>
                {!isB2BDealer && (
                  <Link
                    href="/b2b"
                    onClick={() => setMobileMenuOpen(false)}
                    className="text-center py-2 px-2 rounded-lg text-xs font-medium text-on-surface-variant hover:bg-surface-container-low hover:text-primary"
                  >
                    B2B Bayilik
                  </Link>
                )}
              </div>
            </div>
          </div>
        )}
      </nav>

      {/* Slide-over Premium Shopping Cart Drawer */}
      <Drawer
        isOpen={cartOpen}
        onClose={() => setCartOpen(false)}
        title={`SEPETİNİZ (${cartCount})`}
      >
        <div className="flex flex-col h-full justify-between">
          {safeItems.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center gap-3">
              <span className="material-symbols-outlined text-outline text-4xl">shopping_bag</span>
              <p className="text-on-surface-variant font-light">Sepetiniz boş.</p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setCartOpen(false);
                  router.push("/");
                }}
                className="mt-4"
              >
                Alışverişe Başla
              </Button>
            </div>
          ) : (
            <div className="flex flex-col justify-between flex-1 gap-6">
              {/* Cart Items List */}
              <div className="flex-1 overflow-y-auto space-y-4 pr-1">
                {safeItems.map((item) => (
                  <div key={item.id} className="flex gap-4 items-center border-b border-outline-variant/10 pb-4">
                    <div className="w-16 h-16 rounded-lg bg-surface-container overflow-hidden flex-shrink-0 p-1 flex items-center justify-center relative">
                      <Image
                        className="max-h-full max-w-full object-contain mix-blend-multiply"
                        src={translateImage(item.img || item.image || "/premium-pekefe-kavanoz.png")}
                        alt={item.name}
                        width={64}
                        height={64}
                      />
                    </div>
                    <div className="flex-grow min-w-0">
                      <h4 className="font-bold text-primary text-xs truncate" title={stripHtml(item.name)}>{stripHtml(item.name)}</h4>
                      {item.variantLabel && (
                        <span className="text-[10px] text-[#6b1d2f] font-bold block">{stripHtml(item.variantLabel)}</span>
                      )}
                      <p className="text-[10px] text-on-surface-variant mt-0.5 line-clamp-1">{stripHtml(item.desc || item.meta)}</p>
                      <div className="flex items-center justify-between mt-2">
                        <div className="flex items-center border border-outline-variant/20 rounded bg-white" role="group" aria-label={`${item.name} adedi`}>
                          <button
                            onClick={() => updateQty(item.id, -1)}
                            className="px-2 py-0.5 hover:bg-surface-container text-xs cursor-pointer font-bold"
                            aria-label={`${item.name} adetini azalt`}
                          >
                            −
                          </button>
                          <span className="w-6 text-center text-xs font-bold font-mono" aria-live="polite" aria-atomic="true">{item.quantity}</span>
                          <button
                            onClick={() => updateQty(item.id, 1)}
                            className="px-2 py-0.5 hover:bg-surface-container text-xs cursor-pointer font-bold"
                            aria-label={`${item.name} adetini artır`}
                          >
                            +
                          </button>
                        </div>
                        <span className="text-xs font-bold font-mono text-on-surface">
                          ₺{(item.price * item.quantity).toLocaleString("tr-TR")}
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={() => removeItem(item.id)}
                      className="text-on-surface-variant hover:text-error cursor-pointer p-1 flex-shrink-0 transition-colors"
                      aria-label={`${item.name} ürününü kaldır`}
                    >
                      <span className="material-symbols-outlined text-[18px]">close</span>
                    </button>
                  </div>
                ))}
              </div>

              {/* Drawer Footer Actions */}
              <div className="border-t border-outline-variant/10 pt-4 space-y-4">
                {/* 5.000 TL Ücretsiz Kargo İlerleme Çubuğu (AOV Booster) */}
                {(() => {
                  const FREE_SHIPPING_THRESHOLD = 5000;
                  const remaining = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
                  const pct = Math.min(100, Math.round((subtotal / FREE_SHIPPING_THRESHOLD) * 100));
                  return (
                    <div className={`p-3 rounded-xl border text-xs ${
                      remaining === 0
                        ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                        : "bg-amber-50/80 border-amber-200 text-amber-900"
                    }`}>
                      <div className="flex items-center justify-between font-bold mb-1.5">
                        <span className="flex items-center gap-1.5">
                          <span className="material-symbols-outlined text-[16px]">local_shipping</span>
                          {remaining === 0
                            ? "Tebrikler! Ücretsiz Kargo Kazandınız"
                            : `Ücretsiz Kargoya ₺${remaining.toLocaleString("tr-TR")} Kaldı`}
                        </span>
                        <span className="text-[11px] font-mono">%{pct}</span>
                      </div>
                      <div className="w-full h-1.5 bg-white/80 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            remaining === 0 ? "bg-emerald-500" : "bg-[#b45309]"
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })()}

                <div className="flex justify-between items-center text-sm font-bold text-primary">
                  <span>Toplam Tutar:</span>
                  <span className="font-mono text-base" aria-live="polite">₺{subtotal.toLocaleString("tr-TR")}</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Link href="/sepet" className="w-full" onClick={() => setCartOpen(false)}>
                    <Button variant="outline" className="w-full text-xs" size="sm">
                      Sepeti Gör
                    </Button>
                  </Link>
                  <Link href="/sepet/odeme" className="w-full" onClick={() => setCartOpen(false)}>
                    <Button className="w-full text-xs" size="sm">
                      Ödeme Adımı
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          )}
        </div>
      </Drawer>

      {/* Global Advanced Search Engine Modal */}
      <GlobalSearchModal isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
