"use client";

import React, { useState, useEffect, useRef } from "react";

export interface CurrencyInputProps
  extends Omit<
    React.InputHTMLAttributes<HTMLInputElement>,
    "value" | "onChange" | "type"
  > {
  value: number | string | null | undefined;
  onValueChange: (value: number) => void;
  /** Number of decimal digits to show on blur (default: 2, e.g. 1.200,00) */
  decimals?: number;
  /** Allow negative numbers (default: false) */
  allowNegative?: boolean;
}

/**
 * Formats a finite number into Turkish currency number notation:
 * 1200 -> "1.200,00" (when decimals=2) or "1.200" (when decimals=0)
 */
export function formatTrCurrencyNumber(
  num: number,
  decimals = 2,
  stripZeroDecimals = false
): string {
  if (!Number.isFinite(num)) return "";
  const isNeg = num < 0;
  const abs = Math.abs(num);

  const hasFraction = Math.abs(abs - Math.round(abs)) > 1e-9;
  const minFrac = stripZeroDecimals && !hasFraction ? 0 : decimals;
  const maxFrac = decimals;

  const formatted = abs.toLocaleString("tr-TR", {
    minimumFractionDigits: minFrac,
    maximumFractionDigits: maxFrac,
  });

  return isNeg ? `-${formatted}` : formatted;
}

/**
 * Parses a Turkish formatted numeric string ("1.250,75" or "1250.75") into a JS number.
 */
export function parseTrCurrencyNumber(raw: string, allowNegative = false): number {
  if (!raw) return 0;
  let cleaned = String(raw).trim();
  const isNeg = allowNegative && cleaned.startsWith("-");
  cleaned = cleaned.replace(/[^\d.,]/g, "");
  if (!cleaned) return 0;

  // If string contains comma, comma is the decimal separator and dots are thousands separators
  if (cleaned.includes(",")) {
    cleaned = cleaned.replace(/\./g, "").replace(",", ".");
  } else if (cleaned.includes(".")) {
    // Only dots: if there is a single dot with 1-2 digits after it (e.g. pasted "1200.50"), treat as decimal
    const parts = cleaned.split(".");
    if (parts.length === 2 && parts[1].length <= 2) {
      cleaned = `${parts[0]}.${parts[1]}`;
    } else {
      cleaned = cleaned.replace(/\./g, "");
    }
  }

  const parsed = parseFloat(cleaned);
  if (!Number.isFinite(parsed)) return 0;
  return isNeg ? -Math.abs(parsed) : Math.abs(parsed);
}

/**
 * Live-formats user input as they type in Turkish notation:
 * "1200" -> "1.200", "1200,5" -> "1.200,5", "1200,50" -> "1.200,50"
 */
function formatLiveInput(
  raw: string,
  maxDecimals: number,
  allowNegative: boolean
): { display: string; numeric: number } {
  if (!raw) return { display: "", numeric: 0 };

  const isNeg = allowNegative && raw.trim().startsWith("-");
  // Keep digits, comma, dot
  let s = raw.replace(/[^\d.,]/g, "");
  if (!s) return { display: isNeg ? "-" : "", numeric: 0 };

  // Convert trailing/single dot with <=2 digits after it if no comma yet (convenience when typing numpad dot)
  const hasComma = s.includes(",");
  let intRaw = "";
  let decRaw = "";
  let trailingComma = false;

  if (hasComma) {
    const firstComma = s.indexOf(",");
    intRaw = s.slice(0, firstComma).replace(/\./g, "");
    decRaw = s.slice(firstComma + 1).replace(/[.,]/g, "").slice(0, maxDecimals);
    trailingComma = true;
  } else {
    intRaw = s.replace(/\./g, "");
  }

  // Strip leading zeros on integer part (keep single "0" if decimals follow or value is just "0")
  if (intRaw.length > 1) {
    intRaw = intRaw.replace(/^0+/, "") || "0";
  }

  const formattedInt = intRaw
    ? Number(intRaw).toLocaleString("tr-TR", { maximumFractionDigits: 0 })
    : trailingComma
    ? "0"
    : "";

  let display = isNeg ? `-${formattedInt}` : formattedInt;
  if (trailingComma && maxDecimals > 0) {
    display += `,${decRaw}`;
  }

  const numericStr = `${isNeg ? "-" : ""}${intRaw || "0"}${
    decRaw ? `.${decRaw}` : ""
  }`;
  const numeric = parseFloat(numericStr);

  return {
    display,
    numeric: Number.isFinite(numeric) ? numeric : 0,
  };
}

/**
 * Reusable Turkish Currency Input:
 * - Formats numbers in Turkish currency notation (1.200,00) while typing and on blur.
 * - Automatically clears "0" / "0,00" on mouse click / focus so the user can type immediately.
 */
export const CurrencyInput: React.FC<CurrencyInputProps> = ({
  value,
  onValueChange,
  decimals = 2,
  allowNegative = false,
  className = "",
  placeholder = "0,00",
  onFocus,
  onBlur,
  onClick,
  disabled,
  readOnly,
  ...rest
}) => {
  const numericProp =
    value === null || value === undefined || value === ""
      ? 0
      : typeof value === "number"
      ? Number.isFinite(value)
        ? value
        : 0
      : parseTrCurrencyNumber(String(value), allowNegative);

  const [isFocused, setIsFocused] = useState(false);
  const [text, setText] = useState<string>(() =>
    formatTrCurrencyNumber(numericProp, decimals, false)
  );
  const lastEmittedRef = useRef<number>(numericProp);

  // Sync external value changes when not actively typing (or when value changes externally e.g. AI/auto-calc)
  useEffect(() => {
    if (!isFocused) {
      setText(formatTrCurrencyNumber(numericProp, decimals, false));
      lastEmittedRef.current = numericProp;
    } else if (Math.abs(numericProp - lastEmittedRef.current) > 1e-9) {
      setText(
        numericProp === 0
          ? ""
          : formatTrCurrencyNumber(numericProp, decimals, true)
      );
      lastEmittedRef.current = numericProp;
    }
  }, [numericProp, decimals, isFocused]);

  const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    setIsFocused(true);
    if (!readOnly && !disabled) {
      if (numericProp === 0) {
        setText("");
      } else {
        // Strip trailing ",00" while editing so typing is effortless
        setText(formatTrCurrencyNumber(numericProp, decimals, true));
      }
    }
    onFocus?.(e);
  };

  const handleClick = (e: React.MouseEvent<HTMLInputElement>) => {
    if (!readOnly && !disabled && numericProp === 0 && text !== "") {
      setText("");
    }
    onClick?.(e);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    if (raw.trim() === "") {
      setText("");
      lastEmittedRef.current = 0;
      onValueChange(0);
      return;
    }

    const { display, numeric } = formatLiveInput(raw, decimals, allowNegative);
    setText(display);
    lastEmittedRef.current = numeric;
    onValueChange(numeric);
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    setIsFocused(false);
    const parsed = parseTrCurrencyNumber(text, allowNegative);
    lastEmittedRef.current = parsed;
    setText(formatTrCurrencyNumber(parsed, decimals, false));
    if (Math.abs(parsed - numericProp) > 1e-9) {
      onValueChange(parsed);
    }
    onBlur?.(e);
  };

  return (
    <input
      {...rest}
      type="text"
      inputMode="decimal"
      disabled={disabled}
      readOnly={readOnly}
      value={text}
      placeholder={placeholder}
      onFocus={handleFocus}
      onClick={handleClick}
      onChange={handleChange}
      onBlur={handleBlur}
      className={className}
    />
  );
};

export default CurrencyInput;
