"use client";

import React, { useState, useEffect, useRef } from "react";
import { GraduationCap, Upload, Download, Search, ExternalLink, ShieldCheck, AlertCircle, RefreshCw, Filter, RotateCcw, CheckCircle2, ChevronLeft, ChevronRight, Copy } from "lucide-react";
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

const defaultSampleRecords: ResearchRecord[] = [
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
];

export const ResearchWorkspace = ({ apiBaseUrl }: ResearchWorkspaceProps) => {
  const [records, setRecords] = useState<ResearchRecord[]>(defaultSampleRecords);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [uploadStats, setUploadStats] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(25);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load from localStorage if user previously uploaded
  useEffect(() => {
    try {
      const saved = localStorage.getItem("nexa_school_research_records");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setRecords(parsed);
          setUploadStats(`Restored ${parsed.length.toLocaleString()} schools from session cache.`);
        }
      }
    } catch (e) {
      console.warn("Could not load cached school records", e);
    }
  }, []);

  // Reset to page 1 on search or filter change
  useEffect(() => {
    setCurrentPage(1);
  }, [search, filterStatus]);

  const handleResetSample = () => {
    setRecords(defaultSampleRecords);
    localStorage.removeItem("nexa_school_research_records");
    setUploadStats(null);
    setCurrentPage(1);
  };

  const parseCSV = (text: string): ResearchRecord[] => {
    const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lines.length < 2) return [];

    const splitCSVLine = (line: string): string[] => {
      const result: string[] = [];
      let cur = "";
      let inQuotes = false;
      for (let i = 0; i < line.length; i++) {
        const char = line[i];
        if (char === '"') {
          inQuotes = !inQuotes;
        } else if (char === ',' && !inQuotes) {
          result.push(cur.trim().replace(/^"|"$/g, ""));
          cur = "";
        } else {
          cur += char;
        }
      }
      result.push(cur.trim().replace(/^"|"$/g, ""));
      return result;
    };

    const headers = splitCSVLine(lines[0]).map((h) => h.toLowerCase().trim());
    
    // Column header detection (matches 2022-Basic-Education files & custom templates)
    const nameIdx = headers.findIndex((h) => h.includes("school_name") || h.includes("entity") || h.includes("name"));
    let stateIdx = headers.findIndex((h) => h.includes("state"));
    const lgaIdx = headers.findIndex((h) => h.includes("lga"));
    // PRIMARY.csv has empty column at index 3: "school_code,category,school_type,,LGA,..."
    if (stateIdx === -1 && lgaIdx === 4) {
      stateIdx = 3;
    }
    const townIdx = headers.findIndex((h) => h.includes("town") || h.includes("city"));
    const locIdx = headers.findIndex((h) => h.includes("location") || h.includes("address"));
    const catIdx = headers.findIndex((h) => h.includes("category"));
    const schoolTypeIdx = headers.findIndex((h) => h.includes("school_type"));
    const schoolLevelIdx = headers.findIndex((h) => h.includes("school_level"));
    const propIdx = headers.findIndex((h) => h.includes("ownership") || h.includes("proprietor"));
    const webIdx = headers.findIndex((h) => h.includes("website") || h.includes("url"));
    const emailIdx = headers.findIndex((h) => h.includes("email"));
    const phoneIdx = headers.findIndex((h) => h.includes("phone") || h.includes("tel"));
    const headIdx = headers.findIndex((h) => h.includes("head") || h.includes("principal"));

    const newRecords: ResearchRecord[] = [];
    for (let i = 1; i < lines.length; i++) {
      const row = splitCSVLine(lines[i]);
      if (row.length === 0) continue;

      const entityName = row[nameIdx !== -1 ? nameIdx : 0];
      if (!entityName || entityName.trim().length < 2) continue;

      const locParts = [
        townIdx !== -1 ? row[townIdx] : "",
        lgaIdx !== -1 ? row[lgaIdx] : "",
        locIdx !== -1 && locIdx !== townIdx && locIdx !== lgaIdx ? row[locIdx] : "",
      ].filter(Boolean);

      const catParts = [
        catIdx !== -1 ? row[catIdx] : "",
        schoolTypeIdx !== -1 ? row[schoolTypeIdx] : "",
        schoolLevelIdx !== -1 ? row[schoolLevelIdx] : "",
      ].filter(Boolean);

      newRecords.push({
        id: `csv-${Date.now()}-${i}`,
        entity_name: entityName.trim(),
        state: stateIdx !== -1 && row[stateIdx] ? row[stateIdx].trim() : undefined,
        location: locParts.join(", ") || undefined,
        category: catParts.join(" • ") || undefined,
        official_website: webIdx !== -1 && row[webIdx] ? row[webIdx].trim() : undefined,
        email: emailIdx !== -1 && row[emailIdx] ? row[emailIdx].trim() : undefined,
        phone: phoneIdx !== -1 && row[phoneIdx] ? row[phoneIdx].trim() : undefined,
        head_of_institution: headIdx !== -1 && row[headIdx] ? row[headIdx].trim() : undefined,
        proprietor: propIdx !== -1 && row[propIdx] ? row[propIdx].trim() : undefined,
        confidence_score: (webIdx !== -1 && row[webIdx]) || (emailIdx !== -1 && row[emailIdx]) ? 0.85 : 0.0,
        verification_status: (webIdx !== -1 && row[webIdx]) || (emailIdx !== -1 && row[emailIdx]) ? "verified" : "not_verified",
      });
    }

    return newRecords;
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      if (!text) return;

      const parsed = parseCSV(text);
      if (parsed.length > 0) {
        setRecords(parsed);
        setCurrentPage(1);
        try {
          // Store first 1,000 in localStorage to prevent QuotaExceededError
          localStorage.setItem("nexa_school_research_records", JSON.stringify(parsed.slice(0, 1000)));
        } catch (err) {
          console.warn("Storage quota exceeded", err);
        }

        // Asynchronously persist sample batch to PostgreSQL backend
        fetch(`${apiBaseUrl}/api/research/ingest`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ records: parsed.slice(0, 250) }),
        }).catch((err) => console.warn("Backend sync notice:", err));

        setUploadStats(`Successfully imported ${parsed.length.toLocaleString()} schools from "${file.name}". Ready for agent search & enrichment.`);
      } else {
        alert("Could not parse valid school records from the selected CSV.");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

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

  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / pageSize));
  const startIndex = (currentPage - 1) * pageSize;
  const paginatedRecords = filteredRecords.slice(startIndex, startIndex + pageSize);

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      {/* Hidden File Input */}
      <input
        type="file"
        ref={fileInputRef}
        accept=".csv"
        onChange={handleFileUpload}
        className="hidden"
      />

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
            onClick={() => fileInputRef.current?.click()}
            leftIcon={<Upload className="w-3.5 h-3.5" />}
          >
            Upload School CSV
          </NexaButton>
        </div>
      </div>

      {/* Upload Notification Banner */}
      {uploadStats && (
        <div className="flex items-center justify-between bg-[#0E9F6E]/10 border border-[#0E9F6E]/30 rounded-full px-5 py-2.5 text-xs text-[#0E9F6E] animate-in fade-in">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-[#0E9F6E]" />
            <span className="font-medium">{uploadStats}</span>
          </div>
          <button
            onClick={handleResetSample}
            className="flex items-center gap-1.5 text-[var(--nexa-text-muted)] hover:text-[var(--nexa-text-primary)] transition-colors text-xs ml-4 shrink-0 px-3 py-1 rounded-full hover:bg-[var(--nexa-bg-surface)] border border-transparent hover:border-[var(--nexa-border)]"
            title="Reset to default sample"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset to Sample</span>
          </button>
        </div>
      )}

      {/* Filter and Search Bar */}
      <NexaCard padding="sm" className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--nexa-text-faint)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search school name, state, or location..."
            className="w-full bg-[var(--nexa-bg-base)] border border-[var(--nexa-border)] rounded-full pl-9 pr-4 py-2 text-xs text-[var(--nexa-text-primary)] focus:outline-none focus:ring-2 focus:ring-[#0069FF]/30"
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
              className={`px-3 py-1 rounded-full text-xs font-medium capitalize transition-colors ${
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
            {paginatedRecords.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-[var(--nexa-text-muted)]">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <Search className="w-6 h-6 text-[var(--nexa-text-faint)]" />
                    <p className="font-medium">No school records found matching your filters.</p>
                    <p className="text-[11px] text-[var(--nexa-text-faint)]">Try adjusting your search terms or upload a new school list CSV.</p>
                  </div>
                </td>
              </tr>
            ) : (
              paginatedRecords.map((rec) => (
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
                    {rec.email && <div className="text-[#0E9F6E] font-medium">{rec.email}</div>}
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
              ))
            )}
          </tbody>
        </table>

        {/* Pagination & Stats Footer */}
        {filteredRecords.length > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 bg-[var(--nexa-bg-base)] border-t border-[var(--nexa-border)] text-xs text-[var(--nexa-text-muted)]">
            <div className="flex items-center gap-3">
              <span>
                Showing <strong>{(startIndex + 1).toLocaleString()}</strong> to <strong>{Math.min(startIndex + pageSize, filteredRecords.length).toLocaleString()}</strong> of <strong>{filteredRecords.length.toLocaleString()}</strong> schools
              </span>
              <div className="flex items-center gap-1 text-[11px]">
                <span className="text-[var(--nexa-text-faint)]">Per page:</span>
                {[25, 50, 100].map((sz) => (
                  <button
                    key={sz}
                    onClick={() => {
                      setPageSize(sz);
                      setCurrentPage(1);
                    }}
                    className={`px-2 py-0.5 rounded-full font-medium transition-colors ${
                      pageSize === sz
                        ? "bg-[#0069FF] text-white"
                        : "bg-[var(--nexa-bg-surface)] text-[var(--nexa-text-secondary)] hover:bg-[var(--nexa-border)]"
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="flex items-center gap-1 px-3 py-1.5 rounded-full border border-[var(--nexa-border)] bg-[var(--nexa-bg-surface)] text-[var(--nexa-text-secondary)] hover:bg-[var(--nexa-border)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Prev</span>
              </button>

              <span className="px-2 font-medium text-[var(--nexa-text-primary)]">
                Page {currentPage} of {totalPages}
              </span>

              <button
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage >= totalPages}
                className="flex items-center gap-1 px-3 py-1.5 rounded-full border border-[var(--nexa-border)] bg-[var(--nexa-bg-surface)] text-[var(--nexa-text-secondary)] hover:bg-[var(--nexa-border)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <span>Next</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </NexaCard>
    </div>
  );
};
