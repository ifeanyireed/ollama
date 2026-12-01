"use client";

import React from "react";
import { Sparkles, Activity, Database, Cpu, Mic, Layers, BookOpen, GraduationCap, Moon, Sun } from "lucide-react";
import { NexaBadge } from "./NexaBadge";
import { NexaButton } from "./NexaButton";

interface NexaNavProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onOpenVoice: () => void;
  systemStatus: {
    status: string;
    database: string;
    ollama: string;
    defaultModel: string;
  };
  darkMode: boolean;
  setDarkMode: (val: boolean) => void;
}

export const NexaNav = ({
  activeTab,
  setActiveTab,
  onOpenVoice,
  systemStatus,
  darkMode,
  setDarkMode,
}: NexaNavProps) => {
  const tabs = [
    { id: "assistant", label: "Assistant", icon: Sparkles },
    { id: "tasks", label: "Task Monitor", icon: Activity },
    { id: "schools", label: "School Enrichment", icon: GraduationCap },
    { id: "academic", label: "Academic & NERDC", icon: BookOpen },
    { id: "system", label: "System Telemetry", icon: Cpu },
  ];

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[var(--nexa-border)] bg-[var(--nexa-bg-surface)]/80 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Brand & Status */}
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-[#0069FF] to-[#257CFF] flex items-center justify-center text-white shadow-md shadow-[#0069FF]/20">
            <Cpu className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-bold text-[var(--nexa-text-primary)] text-display tracking-tight">
                Local AI Platform
              </h1>
              <NexaBadge
                variant={systemStatus.status === "ok" ? "success" : "warning"}
                dot
                size="sm"
              >
                {systemStatus.status === "ok" ? "Local 100%" : "Degraded"}
              </NexaBadge>
            </div>
            <p className="text-[10px] text-[var(--nexa-text-muted)] hidden sm:block">
              Intel Core i9 • 16GB Host • Ollama ({systemStatus.defaultModel || "Qwen"})
            </p>
          </div>
        </div>

        {/* Tab Navigation */}
        <nav className="hidden md:flex items-center gap-1 bg-[var(--nexa-bg-base)] p-1 rounded-full border border-[var(--nexa-border)]">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
                  isActive
                    ? "bg-[var(--nexa-bg-surface)] text-[#0069FF] shadow-sm font-semibold"
                    : "text-[var(--nexa-text-secondary)] hover:text-[var(--nexa-text-primary)] hover:bg-[var(--nexa-bg-surface)]/50"
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? "text-[#0069FF]" : ""}`} />
                {tab.label}
              </button>
            );
          })}
        </nav>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          <NexaButton
            variant="primary"
            size="sm"
            onClick={onOpenVoice}
            leftIcon={<Mic className="w-3.5 h-3.5" />}
          >
            <span className="hidden sm:inline">Voice Assistant</span>
          </NexaButton>

          <button
            onClick={() => setDarkMode(!darkMode)}
            className="w-9 h-9 flex items-center justify-center rounded-full text-[var(--nexa-text-muted)] hover:text-[var(--nexa-text-primary)] hover:bg-[var(--nexa-bg-base)] border border-[var(--nexa-border)] transition-colors"
            title="Toggle Theme"
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Tab Row */}
      <div className="md:hidden flex items-center justify-around px-2 py-1.5 border-t border-[var(--nexa-border)] bg-[var(--nexa-bg-base)] overflow-x-auto">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-full text-[10px] ${
                isActive ? "text-[#0069FF] font-bold" : "text-[var(--nexa-text-muted)]"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label.split(" ")[0]}</span>
            </button>
          );
        })}
      </div>
    </header>
  );
};
