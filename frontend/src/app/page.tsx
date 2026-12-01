"use client";

import React, { useState, useEffect } from "react";
import { NexaNav } from "@/components/nexa/NexaNav";
import { ChatWorkspace } from "@/components/nexa/ChatWorkspace";
import { TaskDashboard } from "@/components/nexa/TaskDashboard";
import { ResearchWorkspace } from "@/components/nexa/ResearchWorkspace";
import { AcademicWorkspace } from "@/components/nexa/AcademicWorkspace";
import { SystemTelemetry } from "@/components/nexa/SystemTelemetry";
import { VoiceAssistantHUD } from "@/components/nexa/VoiceAssistantHUD";

export default function Home() {
  const [activeTab, setActiveTab] = useState("assistant");
  const [isVoiceOpen, setIsVoiceOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [agents, setAgents] = useState([
    {
      id: "research_coordinator",
      name: "Research Coordinator",
      role: "Workflow Orchestrator",
      description: "Coordinates specialist agents and task pipelines",
    },
    {
      id: "school_enrichment",
      name: "School Enrichment",
      role: "Entity Verification",
      description: "Researches school websites, contacts, and leadership",
    },
    {
      id: "academic_research",
      name: "Academic Researcher",
      role: "Curriculum Specialist",
      description: "Synthesizes pedagogical curriculum guidelines",
    },
    {
      id: "lesson_writer",
      name: "Lesson Writer",
      role: "Curriculum Note Author",
      description: "Drafts teacher lesson notes according to NERDC",
    },
    {
      id: "quality_review",
      name: "Quality Reviewer",
      role: "Auditor & Fact-Checker",
      description: "Verifies curriculum compliance and flags hallucinations",
    },
  ]);
  const [selectedAgent, setSelectedAgent] = useState("research_coordinator");
  const [activeModel, setActiveModel] = useState("qwen3.5:9b");
  const [systemStatus, setSystemStatus] = useState({
    status: "ok",
    database: "ok",
    ollama: "ok",
    defaultModel: "qwen3.5:9b",
  });

  const [apiBaseUrl, setApiBaseUrl] = useState("http://localhost:8000");

  useEffect(() => {
    if (typeof window !== "undefined" && window.location.hostname) {
      setApiBaseUrl(`http://${window.location.hostname}:8000`);
    }
  }, []);

  useEffect(() => {
    // Initial backend fetch
    const fetchSystemInfo = async () => {
      try {
        const [healthRes, agentsRes, modelsRes] = await Promise.all([
          fetch(`${apiBaseUrl}/health`).catch(() => null),
          fetch(`${apiBaseUrl}/api/agents`).catch(() => null),
          fetch(`${apiBaseUrl}/api/models`).catch(() => null),
        ]);

        if (healthRes && healthRes.ok) {
          const h = await healthRes.json();
          setSystemStatus({
            status: h.status,
            database: h.database,
            ollama: h.ollama,
            defaultModel: h.default_model,
          });
          if (h.default_model) setActiveModel(h.default_model);
        }

        if (agentsRes && agentsRes.ok) {
          const ag = await agentsRes.json();
          if (ag.agents && ag.agents.length > 0) {
            setAgents(ag.agents);
          }
        }

        if (modelsRes && modelsRes.ok) {
          const m = await modelsRes.json();
          if (m.active_model) setActiveModel(m.active_model);
        }
      } catch (err) {
        console.warn("Backend not yet connected:", err);
      }
    };

    fetchSystemInfo();
  }, [apiBaseUrl]);

  return (
    <div className={`min-h-screen ${darkMode ? "dark" : ""}`}>
      <div className="bg-[var(--nexa-bg-base)] text-[var(--nexa-text-primary)] min-h-screen flex flex-col selection:bg-[#0069FF]/20 selection:text-[#0069FF]">
        {/* Navigation Bar */}
        <NexaNav
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          onOpenVoice={() => setIsVoiceOpen(true)}
          systemStatus={systemStatus}
          darkMode={darkMode}
          setDarkMode={setDarkMode}
        />

        {/* Dynamic Workspace Tabs (Persistent DOM across tab switches) */}
        <main className="flex-1">
          <div className={activeTab === "assistant" ? "block" : "hidden"}>
            <ChatWorkspace
              agents={agents}
              selectedAgent={selectedAgent}
              setSelectedAgent={setSelectedAgent}
              activeModel={activeModel}
              apiBaseUrl={apiBaseUrl}
              onOpenVoice={() => setIsVoiceOpen(true)}
            />
          </div>

          <div className={activeTab === "tasks" ? "block" : "hidden"}>
            <TaskDashboard apiBaseUrl={apiBaseUrl} />
          </div>

          <div className={activeTab === "schools" ? "block" : "hidden"}>
            <ResearchWorkspace apiBaseUrl={apiBaseUrl} />
          </div>

          <div className={activeTab === "academic" ? "block" : "hidden"}>
            <AcademicWorkspace apiBaseUrl={apiBaseUrl} />
          </div>

          <div className={activeTab === "system" ? "block" : "hidden"}>
            <SystemTelemetry apiBaseUrl={apiBaseUrl} />
          </div>
        </main>

        {/* Executive Voice Assistant Floating HUD */}
        <VoiceAssistantHUD
          isOpen={isVoiceOpen}
          onClose={() => setIsVoiceOpen(false)}
          apiBaseUrl={apiBaseUrl}
          onTaskTriggered={(taskId) => {
            setActiveTab("tasks");
          }}
        />
      </div>
    </div>
  );
}
