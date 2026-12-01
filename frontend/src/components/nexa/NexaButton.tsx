"use client";

import React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { Loader2 } from "lucide-react";

interface NexaButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "outline" | "success";
  size?: "sm" | "md" | "lg";
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  children?: React.ReactNode;
}

export const NexaButton = React.forwardRef<HTMLButtonElement, NexaButtonProps>(
  ({ className, variant = "primary", size = "md", isLoading, leftIcon, rightIcon, children, ...props }, ref) => {
    const variants = {
      primary: "bg-[#0069FF] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_2px_4px_rgba(0,0,0,0.1)] border border-[#0069FF]/20 hover:bg-[#0058D6]",
      secondary: "liquid-glass text-[var(--nexa-text-primary)] border border-[var(--nexa-border)] hover:bg-[var(--nexa-bg-base)]",
      ghost: "text-[#0069FF] hover:bg-[#0069FF]/10",
      danger: "bg-[#E02424] text-white shadow-[0_2px_4px_rgba(224,36,36,0.2)] hover:bg-[#C81E1E]",
      outline: "border border-[var(--nexa-border)] bg-transparent text-[var(--nexa-text-secondary)] hover:bg-[var(--nexa-bg-surface)] hover:text-[var(--nexa-text-primary)]",
      success: "bg-[#0E9F6E] text-white shadow-[0_2px_4px_rgba(14,159,110,0.2)] hover:bg-[#087F5B]",
    };

    const sizes = {
      sm: "h-8 px-3 text-xs",
      md: "h-10 px-4 text-sm",
      lg: "h-12 px-6 text-base",
    };

    return (
      <motion.button
        ref={ref as any}
        whileHover={{ y: -1 }}
        whileTap={{ scale: 0.98 }}
        transition={{ duration: 0.15 }}
        className={cn(
          "relative flex items-center justify-center gap-2 rounded-full font-medium transition-all focus:outline-none focus:ring-2 focus:ring-[#0069FF]/30 disabled:opacity-50 disabled:cursor-not-allowed select-none",
          variants[variant],
          sizes[size],
          className
        )}
        disabled={isLoading}
        {...(props as any)}
      >
        {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
        {!isLoading && leftIcon}
        <span className={cn("inline-flex items-center gap-1.5", isLoading && "opacity-0")}>{children}</span>
        {!isLoading && rightIcon}
      </motion.button>
    );
  }
);

NexaButton.displayName = "NexaButton";
