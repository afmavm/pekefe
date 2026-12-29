"use client";

import { useCallback, useEffect } from "react";
import Script from "next/script";

declare global {
  interface Window {
    merchantwidget?: {
      start: (config: {
        merchant_id: number;
        position?: "LEFT_BOTTOM" | "RIGHT_BOTTOM";
        region?: string;
        sideMargin?: number;
        bottomMargin?: number;
        mobileSideMargin?: number;
        mobileBottomMargin?: number;
      }) => void;
    };
    __PEKEFE_MERCHANT_WIDGET_STARTED__?: boolean;
  }
}

const MERCHANT_ID = 5915162806;

/**
 * Google Müşteri Yorumları / Mağaza Puanı Rozeti (`merchantwidget.js`).
 * Sağ alt köşedeki Pekefe Destek & Yukarı Çık butonlarıyla çakışmaması için
 * sol alt köşede (`LEFT_BOTTOM`) ve mobil alt navigasyonun üzerinde konumlandırılır.
 */
export default function GoogleStoreBadge() {
  const startWidget = useCallback(() => {
    if (typeof window === "undefined") return;
    if (window.__PEKEFE_MERCHANT_WIDGET_STARTED__) return;
    const mw = window.merchantwidget;
    if (!mw || typeof mw.start !== "function") return;

    try {
      window.__PEKEFE_MERCHANT_WIDGET_STARTED__ = true;
      mw.start({
        merchant_id: MERCHANT_ID,
        position: "LEFT_BOTTOM",
        region: "TR",
        sideMargin: 20,
        bottomMargin: 20,
        mobileSideMargin: 12,
        mobileBottomMargin: 86,
      });
    } catch {
      window.__PEKEFE_MERCHANT_WIDGET_STARTED__ = false;
    }
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined" && window.merchantwidget) {
      startWidget();
    }
  }, [startWidget]);

  return (
    <Script
      id="merchantWidgetScript"
      src="https://www.gstatic.com/shopping/merchant/merchantwidget.js"
      strategy="afterInteractive"
      onLoad={startWidget}
    />
  );
}
