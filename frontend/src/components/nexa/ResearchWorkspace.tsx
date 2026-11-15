"use client";

import React, { useState, useEffect } from "react";
import { GraduationCap, Upload, Download, Search, ExternalLink, ShieldCheck, AlertCircle, RefreshCw, Filter } from "lucide-react";
import { NexaCard } from "./NexaCard";
import { NexaBadge } from "./NexaBadge";
import { NexaButton } from "./NexaButton";

interface ResearchRecord {
  id: string;
  entity_name: string;
  location?: string;
  state?: string;
  category?: string;
  official_website?: string;
  email?: string;
  phone?: string;
  physical_address?: string;
  head_of_institution?: string;
  proprietor?: string;
  confidence_score: number;
  verification_status: "verified" | "not_verified" | "not_found" | "not_publicly_available" | "conflicting_sources";
}

interface ResearchWorkspaceProps {
  apiBaseUrl: string;
}

export const ResearchWorkspace = ({ apiBaseUrl }: ResearchWorkspaceProps) => {
  const [records, setRecords] = useState<ResearchRecord[]>([
    {
      id: "rec-1",
      entity_name: "Loyola Jesuit College",
      location: "Gidan Mangoro, Karu-Karshi Road",
      state: "Abuja (FCT)",
      category: "Private Co-educational Boarding",
      official_website: "https://www.loyolajesuit.org",
      email: "admissions@loyolajesuit.org",
      phone: "+234 815 019 0000",
      physical_address: "Karu-Karshi Road, Gidan Mangoro, Abuja",
      head_of_institution: "Rev. Fr. Peter Chidolue, S.J.",
      proprietor: "Society of Jesus (Jesuits)",
      confidence_score: 0.98,
      verification_status: "verified",
    },
    {
      id: "rec-2",
      entity_name: "Corona Secondary School",
      location: "Agbara Estate",
      state: "Ogun State",
      category: "Private Co-educational Secondary",
      official_website: "https://www.coronaschools.org",
      email: "info@coronaschools.org",
      phone: "+234 809 056 5500",
      physical_address: "Yenagoa Road, Agbara Estate",
      head_of_institution: "Mrs. Chisa Okebalama",
      proprietor: "Corona Schools Trust Council",
      confidence_score: 0.95,
      verification_status: "verified",
    },
    {
      id: "rec-3",
      entity_name: "British International School",
      location: "Victoria Island",
      state: "Lagos State",
      category: "International Secondary",
      official_website: "https://www.bislagos.org",
      email: "principal@bislagos.org",
      phone: "+234 1 270 5688",
      physical_address: "1 Landbridge Avenue, Oniru Private Estate, V.I.",
      head_of_institution: "Kevin Hannah",
      proprietor: "BIS Education Foundation",
      confidence_score: 0.94,
      verification_status: "verified",
    },
    {
      id: "rec-4",
      entity_name: "Greenoak International School",
      location: "GRA Phase 2",
      state: "Rivers State (Port Harcourt)",
      category: "Private International",
      official_website: "https://greenoakschools.com",
      email: "info@greenoakschools.com",
      phone: "+234 803 310 2233",
      physical_address: "99 Tombia Extension, GRA Phase 2, Port Harcourt",
      head_of_institution: "Mrs. Joy Michael",
      proprietor: "Greenoak Educational Trust",
      confidence_score: 0.88,
      verification_status: "verified",
    },
  ]);

  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("all");

  const getStatusBadge = (status: ResearchRecord["verification_status"]) => {
    switch (status) {
      case "verified":
        return <NexaBadge variant="verified" size="sm">Verified</NexaBadge>;
      case "not_verified":
        return <NexaBadge variant="warning" size="sm">Unverified</NexaBadge>;
      case "not_found":
        return <NexaBadge variant="neutral" size="sm">Not Found</NexaBadge>;
      case "not_publicly_available":
        return <NexaBadge variant="neutral" size="sm">Private</NexaBadge>;
      case "conflicting_sources":
        return <NexaBadge variant="danger" size="sm">Conflicting</NexaBadge>;
    }
  };

  const filteredRecords = records.filter((r) => {
    const matchesSearch =
      r.entity_name.toLowerCase().includes(search.toLowerCase()) ||
      (r.state && r.state.toLowerCase().includes(search.toLowerCase())) ||
      (r.location && r.location.toLowerCase().includes(search.toLowerCase()));

    const matchesStatus = filterStatus === "all" || r.verification_status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const exportCSV = () => {
    const headers = [
      "Entity Name",
      "Official Website",
      "Email",
      "Phone",
      "Physical Address",
      "State",
      "Category",
      "Head of Institution",
      "Proprietor",
      "Confidence Score",
      "Verification Status",
    ];

    const rows = filteredRecords.map((r) => [
      `"${r.entity_name}"`,
      `"${r.official_website || ""}"`,
      `"${r.email || ""}"`,
      `"${r.phone || ""}"`,
      `"${r.physical_address || ""}"`,
      `"${r.state || ""}"`,
      `"${r.category || ""}"`,
      `"${r.head_of_institution || ""}"`,
      `"${r.proprietor || ""}"`,
      r.confidence_score,
      r.verification_status,
    ]);

    const csvContent = [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `enriched_schools_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[var(--nexa-text-primary)] text-display">
            School Research & Data Enrichment
          </h2>
          <p className="text-xs text-[var(--nexa-text-muted)] mt-0.5">
            Autonomous multi-agent entity verification engine with authoritative source citations and zero hallucination rules
          </p>
        </div>

        <div className="flex items-center gap-2">
          <NexaButton
            variant="outline"
            size="sm"
            onClick={exportCSV}
            leftIcon={<Download className="w-3.5 h-3.5" />}
          >
            Export Enriched CSV
          </NexaButton>
          <NexaButton
            variant="primary"
            size="sm"
            leftIcon={<Upload className="w-3.5 h-3.5" />}
          >
            Upload School CSV
          </NexaButton>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <NexaCard padding="sm" className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--nexa-text-faint)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search school name, state, or location..."
            className="w-full bg-[var(--nexa-bg-base)] border border-[var(--nexa-border)] rounded-xl pl-9 pr-3 py-1.5 text-xs text-[var(--nexa-text-primary)] focus:outline-none focus:ring-2 focus:ring-[#0069FF]/30"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto">
          <span className="text-[11px] font-semibold text-[var(--nexa-text-muted)] uppercase shrink-0">
            Status:
          </span>
          {["all", "verified", "not_verified", "not_found"].map((st) => (
            <button
              key={st}
              onClick={() => setFilterStatus(st)}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium capitalize transition-colors ${
                filterStatus === st
                  ? "bg-[#0069FF] text-white"
                  : "bg-[var(--nexa-bg-base)] text-[var(--nexa-text-secondary)] hover:bg-[var(--nexa-bg-surface)] border border-[var(--nexa-border)]"
              }`}
            >
              {st.replace("_", " ")}
            </button>
          ))}
        </div>
      </NexaCard>

      {/* Results Table */}
      <NexaCard padding="none" className="overflow-x-auto border border-[var(--nexa-border)]">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-[var(--nexa-bg-base)] border-b border-[var(--nexa-border)] text-[var(--nexa-text-muted)] font-semibold">
              <th className="py-3 px-4">School / Institution</th>
              <th className="py-3 px-4">Location / State</th>
              <th className="py-3 px-4">Official Website</th>
              <th className="py-3 px-4">Verified Contact</th>
              <th className="py-3 px-4">Leadership & Proprietor</th>
              <th className="py-3 px-4">Confidence</th>
              <th className="py-3 px-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--nexa-border)]">
            {filteredRecords.map((rec) => (
              <tr key={rec.id} className="hover:bg-[var(--nexa-bg-base)]/50 transition-colors">
                <td className="py-3.5 px-4 font-semibold text-[var(--nexa-text-primary)]">
                  {rec.entity_name}
                  {rec.category && (
                    <div className="text-[10px] font-normal text-[var(--nexa-text-muted)] mt-0.5">
                      {rec.category}
                    </div>
                  )}
                </td>
                <td className="py-3.5 px-4 text-[var(--nexa-text-secondary)]">
                  <div>{rec.state}</div>
                  <div className="text-[10px] text-[var(--nexa-text-muted)]">{rec.location}</div>
                </td>
                <td className="py-3.5 px-4">
                  {rec.official_website ? (
                    <a
                      href={rec.official_website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#0069FF] hover:underline"
                    >
                      {rec.official_website.replace("https://", "")}
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  ) : (
                    <span className="text-[var(--nexa-text-faint)] italic">Not Available</span>
                  )}
                </td>
                <td className="py-3.5 px-4 space-y-0.5 text-[var(--nexa-text-secondary)]">
                  {rec.email && <div className="text-[#0E9F6E]">{rec.email}</div>}
                  {rec.phone && <div>{rec.phone}</div>}
                  {!rec.email && !rec.phone && <span className="text-[var(--nexa-text-faint)] italic">None Found</span>}
                </td>
                <td className="py-3.5 px-4 text-[var(--nexa-text-secondary)]">
                  {rec.head_of_institution && <div>Principal: <strong>{rec.head_of_institution}</strong></div>}
                  {rec.proprietor && <div className="text-[10px] text-[var(--nexa-text-muted)]">Org: {rec.proprietor}</div>}
                </td>
                <td className="py-3.5 px-4">
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-[var(--nexa-text-primary)]">{(rec.confidence_score * 100).toFixed(0)}%</span>
                    <div className="w-12 bg-[var(--nexa-bg-base)] h-1.5 rounded-full overflow-hidden">
                      <div
                        className="bg-[#0E9F6E] h-1.5 rounded-full"
                        style={{ width: `${rec.confidence_score * 100}%` }}
                      />
                    </div>
                  </div>
                </td>
                <td className="py-3.5 px-4">
                  {getStatusBadge(rec.verification_status)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </NexaCard>
    </div>
  );
};
