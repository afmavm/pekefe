"use client";

import { useEffect } from "react";

/**
 * Global Admin Numeric UX Enhancer:
 * Whenever any <input type="number"> inside /admin receives focus or mouse click
 * while its value is "0" (or "0.00" / "0,00"), automatically clears/selects it
 * so the operator can type a new number immediately without hitting Backspace.
 */
export default function AdminNumericInputEnhancer() {
  useEffect(() => {
    const clearIfZero = (target: EventTarget | null) => {
      if (!(target instanceof HTMLInputElement)) return;
      if (target.type !== "number" || target.readOnly || target.disabled) return;
      const val = target.value.trim();
      if (val === "0" || val === "0.0" || val === "0.00" || val === "0,00") {
        // Use native setter so React controlled inputs also receive the cleared state cleanly
        const nativeSetter = Object.getOwnPropertyDescriptor(
          window.HTMLInputElement.prototype,
          "value"
        )?.set;
        if (nativeSetter) {
          nativeSetter.call(target, "");
          target.dispatchEvent(new Event("input", { bubbles: true }));
        } else {
          target.select();
        }
      }
    };

    const handleFocusIn = (e: FocusEvent) => clearIfZero(e.target);
    const handleMouseUp = (e: MouseEvent) => {
      if (e.target instanceof HTMLInputElement && e.target.type === "number") {
        clearIfZero(e.target);
      }
    };

    document.addEventListener("focusin", handleFocusIn, true);
    document.addEventListener("mouseup", handleMouseUp, true);
    return () => {
      document.removeEventListener("focusin", handleFocusIn, true);
      document.removeEventListener("mouseup", handleMouseUp, true);
    };
  }, []);

  return null;
}
