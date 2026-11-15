"use client";

import React from "react";
import { motion, HTMLMotionProps } from "framer-motion";
import { cn } from "@/lib/utils";

export interface NexaCardProps extends HTMLMotionProps<"div"> {
  variant?: "glass" | "default" | "interactive";
  padding?: "none" | "sm" | "md" | "lg";
  children?: React.ReactNode;
}

export const NexaCard = React.forwardRef<HTMLDivElement, NexaCardProps>(
  ({ className, variant = "glass", padding = "md", children, ...props }, ref) => {
    const variants = {
      glass: "liquid-glass rounded-2xl border border-[var(--nexa-border)]",
      default: "bg-[var(--nexa-bg-surface)] rounded-2xl border border-[var(--nexa-border)] shadow-sm",
      interactive: "liquid-glass rounded-2xl border border-[var(--nexa-border)] cursor-pointer hover:border-[#0069FF]/40 transition-colors shadow-sm hover:shadow-md",
    };

    const paddings = {
      none: "p-0",
      sm: "p-3",
      md: "p-5",
      lg: "p-7",
    };

    return (
      <motion.div
        ref={ref}
        className={cn(variants[variant], paddings[padding], className)}
        {...props}
      >
        {children}
      </motion.div>
    );
  }
);

NexaCard.displayName = "NexaCard";
