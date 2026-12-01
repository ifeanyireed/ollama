"use client";

import React, { useState, useEffect } from "react";
import { Cpu, Database, HardDrive, Network, Shield, RefreshCw, CheckCircle2, AlertTriangle } from "lucide-react";
import { NexaCard } from "./NexaCard";
import { NexaBadge } from "./NexaBadge";
import { NexaButton } from "./NexaButton";

interface SystemTelemetryProps {
  apiBaseUrl: string;
}

export const SystemTelemetry = ({ apiBaseUrl }: SystemTelemetryProps) => {
  const [healthData, setHealthData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchHealth = async () => {
    try {
      const res = await fetch(`${apiBaseUrl}/health`);
      if (res.ok) {
        const data = await res.json();
        setHealthData(data);
      }
    } catch (err) {
      console.error("Health fetch failed", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchHealth();
    const interval = setInterval(fetchHealth, 5000);
    return () => clearInterval(interval);
  }, [apiBaseUrl]);

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-[var(--nexa-text-primary)] text-display">
            System Telemetry & Host Diagnostics
          </h2>
          <p className="text-xs text-[var(--nexa-text-muted)] mt-0.5">
            Real-time status of local database, Ollama runtime, memory usage, and private networking
          </p>
        </div>

        <NexaButton
          variant="outline"
          size="sm"
          onClick={fetchHealth}
          leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />}
        >
          Refresh Ping
        </NexaButton>
      </div>

      {/* Grid of Diagnostics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Host Hardware */}
        <NexaCard padding="md" className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--nexa-text-secondary)]">Host Computer</span>
            <NexaBadge variant="brand" size="sm">MacBookPro16,1</NexaBadge>
          </div>
          <div className="space-y-1.5 text-xs text-[var(--nexa-text-secondary)]">
            <div className="flex justify-between">
              <span className="text-[var(--nexa-text-muted)]">Processor:</span>
              <strong className="text-[var(--nexa-text-primary)]">Intel Core i9-9980HK (8C/16T)</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--nexa-text-muted)]">Physical RAM:</span>
              <strong className="text-[var(--nexa-text-primary)]">16 GB Unified Memory</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--nexa-text-muted)]">Operating System:</span>
              <span>macOS Tahoe 26 (Darwin x86_64)</span>
            </div>
          </div>
        </NexaCard>

        {/* PostgreSQL Database */}
        <NexaCard padding="md" className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--nexa-text-secondary)] flex items-center gap-1.5">
              <Database className="w-4 h-4 text-[#0069FF]" /> PostgreSQL 14
            </span>
            <NexaBadge variant={healthData?.database === "ok" ? "success" : "warning"} dot size="sm">
              {healthData?.database === "ok" ? "Connected" : "Offline"}
            </NexaBadge>
          </div>
          <div className="space-y-1.5 text-xs text-[var(--nexa-text-secondary)]">
            <div className="flex justify-between">
              <span className="text-[var(--nexa-text-muted)]">Endpoint:</span>
              <span>localhost:5432</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--nexa-text-muted)]">Database Name:</span>
              <strong className="text-[var(--nexa-text-primary)]">local_ai</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--nexa-text-muted)]">Connection Driver:</span>
              <span>pgx/v5 (Connection Pool)</span>
            </div>
          </div>
        </NexaCard>

        {/* Ollama Runtime */}
        <NexaCard padding="md" className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--nexa-text-secondary)] flex items-center gap-1.5">
              <Cpu className="w-4 h-4 text-[#0E9F6E]" /> Ollama AI Runtime
            </span>
            <NexaBadge variant={healthData?.ollama === "ok" ? "success" : "warning"} dot size="sm">
              {healthData?.ollama === "ok" ? "Online" : "Offline"}
            </NexaBadge>
          </div>
          <div className="space-y-1.5 text-xs text-[var(--nexa-text-secondary)]">
            <div className="flex justify-between">
              <span className="text-[var(--nexa-text-muted)]">Endpoint:</span>
              <span>127.0.0.1:11434</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--nexa-text-muted)]">Installed Model:</span>
              <strong className="text-[#0069FF]">{healthData?.default_model || "qwen3.5:9b"}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--nexa-text-muted)]">Concurrency Gate:</span>
              <span>1 generation locked</span>
            </div>
          </div>
        </NexaCard>

        {/* Storage */}
        <NexaCard padding="md" className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--nexa-text-secondary)] flex items-center gap-1.5">
              <HardDrive className="w-4 h-4 text-[#D97706]" /> APFS Internal Disk
            </span>
            <NexaBadge variant="secondary" size="sm">104 GiB Free</NexaBadge>
          </div>
          <div className="space-y-1.5 text-xs text-[var(--nexa-text-secondary)]">
            <div className="flex justify-between">
              <span className="text-[var(--nexa-text-muted)]">Project Root:</span>
              <span>~/Desktop/ReedBreedCC/ollama</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--nexa-text-muted)]">Backup Directory:</span>
              <span>./backups</span>
            </div>
          </div>
        </NexaCard>

        {/* Local Network */}
        <NexaCard padding="md" className="space-y-3 sm:col-span-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--nexa-text-secondary)] flex items-center gap-1.5">
              <Network className="w-4 h-4 text-[#0069FF]" /> Multi-Device Safari Access (Wi-Fi / Tailscale)
            </span>
            <NexaBadge variant="verified" size="sm">Private LAN</NexaBadge>
          </div>
          <p className="text-xs text-[var(--nexa-text-muted)]">
            To connect from your 2015 MacBook Air (macOS Monterey) or iPhone without terminal access, ensure both devices are on the same local Wi-Fi, then visit:
          </p>
          <div className="p-2.5 rounded-full px-5 bg-[var(--nexa-bg-base)] border border-[var(--nexa-border)] font-mono text-xs text-[#0069FF] select-all text-center">
            http://&lt;YOUR-MACBOOK-LOCAL-IP&gt;:3000
          </div>
        </NexaCard>
      </div>
    </div>
  );
};
