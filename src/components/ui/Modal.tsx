"use client";

import * as React from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "./dialog";
import { cn } from "@/lib/utils";

interface ModalProps {
  isOpen?: boolean;
  open?: boolean;
  onClose: () => void;
  title: React.ReactNode;
  children: React.ReactNode;
  maxWidth?: string;
  size?: "sm" | "md" | "lg" | "xl";
}

const sizeMap = {
  sm: "sm:max-w-md",
  md: "sm:max-w-lg",
  lg: "sm:max-w-3xl",
  xl: "sm:max-w-5xl",
};

// Static lookup keeps Tailwind v4 JIT aware of every sm:max-w-* class.
const maxWidthMap: Record<string, string> = {
  "max-w-xs": "sm:max-w-xs",
  "max-w-sm": "sm:max-w-sm",
  "max-w-md": "sm:max-w-md",
  "max-w-lg": "sm:max-w-lg",
  "max-w-xl": "sm:max-w-xl",
  "max-w-2xl": "sm:max-w-2xl",
  "max-w-3xl": "sm:max-w-3xl",
  "max-w-4xl": "sm:max-w-4xl",
  "max-w-5xl": "sm:max-w-5xl",
};

export function Modal({
  isOpen,
  open,
  onClose,
  title,
  children,
  maxWidth,
  size = "md",
}: ModalProps) {
  const visible = isOpen ?? open ?? false;
  const widthClass = maxWidth ? (maxWidthMap[maxWidth] ?? maxWidth) : sizeMap[size];

  return (
    <Dialog
      open={visible}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose();
      }}
    >
      <DialogContent
        className={cn(
          "max-h-[90vh] gap-0 overflow-hidden p-0 bg-white dark:bg-slate-900",
          widthClass
        )}
      >
        <DialogHeader className="shrink-0 border-b border-border p-5 pr-12">
          <DialogTitle className="text-lg font-bold text-slate-800 dark:text-slate-100">
            {title}
          </DialogTitle>
          <DialogDescription className="sr-only">
            {typeof title === "string" ? title : "Pencere içeriği"}
          </DialogDescription>
        </DialogHeader>
        <div className="overflow-y-auto p-5 custom-scrollbar">{children}</div>
      </DialogContent>
    </Dialog>
  );
}
