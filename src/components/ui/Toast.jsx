"use client";

import React, { useEffect } from "react";

export function Toast({
  message,
  isOpen,
  type = "success", // success, error, info
  onClose,
  duration = 3000
}) {
  useEffect(() => {
    if (isOpen && duration > 0) {
      const timer = setTimeout(() => {
        onClose();
      }, duration);
      return () => clearTimeout(timer);
    }
  }, [isOpen, duration, onClose]);

  if (!isOpen) return null;

  const bgClasses = {
    success: "bg-emerald-50 border-emerald-200 text-emerald-900",
    error: "bg-rose-50 border-rose-200 text-rose-900",
    info: "bg-white border-slate-200 text-slate-900"
  };

  const iconNames = {
    success: "check_circle",
    error: "error",
    info: "info"
  };

  return (
    <div className="fixed bottom-[86px] inset-x-4 md:inset-x-auto md:bottom-6 md:right-6 z-[60] animate-slide-in-right pointer-events-none">
      <div
        className={`pointer-events-auto flex items-center gap-3 px-4 py-3.5 rounded-xl border shadow-xl font-body-md text-xs font-semibold ${bgClasses[type]}`}
        role="status"
        aria-live="polite"
      >
        <span aria-hidden="true" className="material-symbols-outlined text-[18px]">
          {iconNames[type]}
        </span>
        <span className="flex-1">{message}</span>
        <button
          type="button"
          onClick={onClose}
          className="hover:opacity-80 ml-2 cursor-pointer flex items-center justify-center"
          aria-label="Bildirimi Kapat"
        >
          <span aria-hidden="true" className="material-symbols-outlined text-[16px]">close</span>
        </button>
      </div>
    </div>
  );
}
