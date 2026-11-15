"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { ShieldCheck } from "lucide-react";

export type NexaBadgeVariant =
  | "brand"
  | "secondary"
  | "success"
  | "warning"
  | "danger"
  | "neutral"
  | "verified";

export interface NexaBadgeProps {
  variant?: NexaBadgeVariant;
  dot?: boolean;
  size?: "sm" | "md";
  children: React.ReactNode;
  className?: string;
}

export const NexaBadge = ({
  variant = "neutral",
  dot = false,
  size = "md",
  children,
  className,
}: NexaBadgeProps) => {
  const variants: Record<string, string> = {
    brand: "bg-[#0069FF]/10 text-[#0069FF] border border-[#0069FF]/20",
    secondary: "bg-[var(--nexa-bg-surface)] text-[var(--nexa-text-primary)] border border-[var(--nexa-border)]",
    success: "bg-[#0E9F6E]/10 text-[#0E9F6E] border border-[#0E9F6E]/20",
    warning: "bg-[#D97706]/10 text-[#D97706] border border-[#D97706]/20",
    danger: "bg-[#E02424]/10 text-[#E02424] border border-[#E02424]/20",
    neutral: "bg-[var(--nexa-bg-base)] text-[var(--nexa-text-secondary)] border border-[var(--nexa-border)]",
    verified: "bg-[#FEF9C3] text-[#A16207] dark:bg-[#A16207]/20 dark:text-[#FDE047] border border-[#FEF08A]/30 flex items-center gap-1",
  };

  const dotColors: Record<string, string> = {
    brand: "bg-[#0069FF]",
    secondary: "bg-[var(--nexa-text-secondary)]",
    success: "bg-[#0E9F6E]",
    warning: "bg-[#D97706]",
    danger: "bg-[#E02424]",
    neutral: "bg-neutral-400",
    verified: "bg-[#A16207]",
  };

  const sizeClasses = {
    sm: "px-2 py-0.5 text-[10px]",
    md: "px-2.5 py-0.5 text-xs font-semibold",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full relative overflow-hidden shrink-0",
        sizeClasses[size],
        variants[variant] || variants.neutral,
        className
      )}
    >
      {dot && (
        <span className={cn("w-1.5 h-1.5 rounded-full shrink-0 animate-pulse", dotColors[variant] || dotColors.neutral)} />
      )}
      {variant === "verified" && (
        <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
      )}
      {children}
    </span>
  );
};
