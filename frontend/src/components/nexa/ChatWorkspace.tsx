"use client";

import React, { useState, useRef, useEffect } from "react";
import { Send, Bot, User, Sparkles, Mic, Clock, Cpu, RefreshCw, AlertCircle, RotateCcw } from "lucide-react";
import { NexaCard } from "./NexaCard";
import { NexaBadge } from "./NexaBadge";
import { NexaButton } from "./NexaButton";
import { MarkdownRenderer } from "./MarkdownRenderer";

interface Agent {
  id: string;
  name: string;
  role: string;
  description: string;
}

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  agentId?: string;
  durationMs?: number;
  timestamp: string;
}

interface ChatWorkspaceProps {
  agents: Agent[];
  selectedAgent: string;
  setSelectedAgent: (id: string) => void;
  activeModel: string;
  apiBaseUrl: string;
  onOpenVoice: () => void;
}

export const ChatWorkspace = ({
  agents,
  selectedAgent,
  setSelectedAgent,
  activeModel,
  apiBaseUrl,
  onOpenVoice,
}: ChatWorkspaceProps) => {
  const STORAGE_KEY = "nexa_chat_messages_history";

  const [messages, setMessages] = useState<Message[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("nexa_chat_messages_history");
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) {
            return parsed;
          }
        }
      } catch (e) {
        console.warn("Failed to load chat history from localStorage", e);
      }
    }
    return [
      {
        id: "initial-1",
        role: "assistant",
        agentId: "research_coordinator",
        content:
          "Welcome to the Local AI Multi-Agent Platform. I am your Research Coordinator. How can we direct our specialist agents today? You can instruct me to trigger school enrichment sweeps, draft NERDC curriculum lesson notes, or manage background research tasks.",
        timestamp: "Just now",
      },
    ];
  });
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [activeDatasetCount, setActiveDatasetCount] = useState<number>(0);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Check dataset count on mount and window focus
  useEffect(() => {
    const checkDataset = () => {
      try {
        const saved = localStorage.getItem("nexa_school_research_records");
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) {
            setActiveDatasetCount(parsed.length);
          }
        }
      } catch (e) {
        // ignore
      }
    };
    checkDataset();
    window.addEventListener("focus", checkDataset);
    return () => window.removeEventListener("focus", checkDataset);
  }, []);

  // Save chat messages to localStorage on change
  useEffect(() => {
    try {
      if (messages.length > 0) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
      }
    } catch (e) {
      console.warn("Failed to save chat history to localStorage", e);
    }
  }, [messages]);

  const handleClearHistory = () => {
    if (confirm("Start a new conversation session? Previous messages will be cleared.")) {
      const initialMsg: Message = {
        id: "initial-" + Date.now(),
        role: "assistant",
        agentId: selectedAgent,
        content: `New session started with ${agents.find((a) => a.id === selectedAgent)?.name || "Assistant"}. How can I assist you?`,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      setMessages([initialMsg]);
      localStorage.setItem(STORAGE_KEY, JSON.stringify([initialMsg]));
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMsg: Message = {
      id: "msg-" + Date.now(),
      role: "user",
      content: input.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsLoading(true);

    const startTime = Date.now();

    const assistantId = "resp-" + Date.now();
    let accumulatedText = "";

    // Build rich context from uploaded CSV school records if present
    let enrichmentContext = "";
    try {
      const savedSchools = localStorage.getItem("nexa_school_research_records");
      if (savedSchools) {
        const parsed: any[] = JSON.parse(savedSchools);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const totalCount = parsed.length;
          const query = userMsg.content.toLowerCase();
          
          // Match relevant records based on user's query
          const matches = parsed.filter(
            (s) =>
              (s.entity_name && query.includes(s.entity_name.toLowerCase())) ||
              (s.state && query.includes(s.state.toLowerCase())) ||
              (s.location && query.includes(s.location.toLowerCase())) ||
              (s.category && query.includes(s.category.toLowerCase()))
          );

          const samplePool = matches.length > 0 ? matches.slice(0, 10) : parsed.slice(0, 6);
          const sampleLines = samplePool
            .map(
              (s, idx) =>
                `  ${idx + 1}. [${s.entity_name}] | State: ${s.state || "N/A"} | Location: ${s.location || "N/A"} | Category: ${s.category || "N/A"} | Website: ${s.official_website || "None"} | Verification: ${s.verification_status}`
            )
            .join("\n");

          enrichmentContext = `ACTIVE ENRICHMENT DATASET:\n- Total Records Ingested: ${totalCount.toLocaleString()} schools\n- Matching / Sample Rows:\n${sampleLines}`;
        }
      }
    } catch (err) {
      console.warn("Could not parse school context for chat", err);
    }

    try {
      const response = await fetch(`${apiBaseUrl}/api/chat/stream`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          agent_id: selectedAgent,
          message: userMsg.content,
          model: activeModel,
          think: false,
          context: enrichmentContext,
        }),
      });

      if (!response.ok || !response.body) {
        throw new Error(`Server returned HTTP ${response.status}`);
      }

      // Initialize assistant message container
      setMessages((prev) => [
        ...prev,
        {
          id: assistantId,
          role: "assistant",
          agentId: selectedAgent,
          content: "",
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        },
      ]);

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed.startsWith("data:")) continue;
          const jsonStr = trimmed.slice(5).trim();
          if (jsonStr === "[DONE]") break;

          try {
            const parsed = JSON.parse(jsonStr);
            if (parsed.error) {
              throw new Error(parsed.error);
            }
            if (parsed.chunk) {
              accumulatedText += parsed.chunk;
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId ? { ...m, content: accumulatedText } : m
                )
              );
            }
          } catch (streamErr: any) {
            if (streamErr.message && !streamErr.message.includes("JSON")) {
              throw streamErr;
            }
          }
        }
      }

      const durationMs = Date.now() - startTime;
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId
            ? {
                ...m,
                content: accumulatedText || "No response received.",
                durationMs,
              }
            : m
        )
      );
    } catch (err: any) {
      const errorMsg: Message = {
        id: "err-" + Date.now(),
        role: "assistant",
        agentId: selectedAgent,
        content: `Error: Unable to complete inference request (${err.message}). Ensure the Go backend and Ollama are active.`,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      setMessages((prev) => [
        ...prev.filter((m) => m.id !== assistantId),
        errorMsg,
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const currentAgent = agents.find((a) => a.id === selectedAgent) || agents[0];

  return (
    <div className="flex flex-col h-[calc(100vh-8.5rem)] max-w-5xl mx-auto px-4 py-4 gap-4">
      {/* Agent Selection Header Bar */}
      <NexaCard padding="sm" className="flex items-center justify-between gap-3 overflow-x-auto shrink-0">
        <div className="flex items-center gap-2 overflow-x-auto py-1">
          <span className="text-[11px] font-semibold text-[var(--nexa-text-muted)] uppercase shrink-0 pl-1">
            Specialist Agent:
          </span>
          {agents.map((ag) => {
            const isSelected = ag.id === selectedAgent;
            return (
              <button
                key={ag.id}
                onClick={() => setSelectedAgent(ag.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all shrink-0 flex items-center gap-1.5 ${
                  isSelected
                    ? "bg-[#0069FF] text-white shadow-sm font-semibold"
                    : "bg-[var(--nexa-bg-base)] text-[var(--nexa-text-secondary)] hover:bg-[var(--nexa-bg-surface)] hover:text-[var(--nexa-text-primary)] border border-[var(--nexa-border)]"
                }`}
              >
                <Bot className="w-3.5 h-3.5" />
                {ag.name}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0 pr-1">
          {activeDatasetCount > 0 && (
            <NexaBadge variant="verified" size="sm" className="hidden md:inline-flex">
              <Sparkles className="w-3 h-3 mr-1" />
              {activeDatasetCount.toLocaleString()} schools attached
            </NexaBadge>
          )}
          <NexaBadge variant="brand" size="sm" className="hidden sm:inline-flex">
            <Cpu className="w-3 h-3 mr-1" />
            {activeModel}
          </NexaBadge>
          <button
            onClick={handleClearHistory}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-full border border-[var(--nexa-border)] text-[var(--nexa-text-muted)] hover:text-[#E02424] hover:border-[#E02424]/30 hover:bg-[#E02424]/10 transition-colors"
            title="Start new conversation session"
          >
            <RotateCcw className="w-3 h-3" />
            <span className="hidden sm:inline">New Session</span>
          </button>
        </div>
      </NexaCard>

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto space-y-4 pr-1">
        {messages.map((msg) => {
          const isUser = msg.role === "user";
          return (
            <div
              key={msg.id}
              className={`flex items-start gap-3 ${isUser ? "flex-row-reverse" : "flex-row"}`}
            >
              {/* Avatar */}
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                  isUser
                    ? "bg-[var(--nexa-text-primary)] text-[var(--nexa-bg-surface)]"
                    : "bg-gradient-to-tr from-[#0069FF] to-[#257CFF] text-white shadow-sm"
                }`}
              >
                {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
              </div>

              {/* Message Bubble */}
              <div
                className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-3 shadow-sm text-sm ${
                  isUser
                    ? "bg-[#0069FF] text-white rounded-tr-none"
                    : "bg-[var(--nexa-bg-surface)] border border-[var(--nexa-border)] rounded-tl-none text-[var(--nexa-text-primary)]"
                }`}
              >
                {!isUser && (
                  <div className="flex items-center justify-between pb-1.5 mb-1.5 border-b border-[var(--nexa-border)]/50 text-[11px] text-[var(--nexa-text-muted)]">
                    <span className="font-semibold text-[#0069FF]">
                      {agents.find((a) => a.id === msg.agentId)?.name || "Assistant"}
                    </span>
                    {msg.durationMs !== undefined && (
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {(msg.durationMs / 1000).toFixed(1)}s
                      </span>
                    )}
                  </div>
                )}
                <MarkdownRenderer content={msg.content} isUser={isUser} />
                <div
                  suppressHydrationWarning
                  className={`text-[10px] mt-1.5 text-right ${
                    isUser ? "text-white/70" : "text-[var(--nexa-text-faint)]"
                  }`}
                >
                  {msg.timestamp}
                </div>
              </div>
            </div>
          );
        })}

        {isLoading && (
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#0069FF] to-[#257CFF] text-white flex items-center justify-center shrink-0">
              <Bot className="w-4 h-4 animate-spin" />
            </div>
            <div className="bg-[var(--nexa-bg-surface)] border border-[var(--nexa-border)] rounded-2xl rounded-tl-none px-4 py-3 text-sm text-[var(--nexa-text-muted)] flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#0069FF] animate-ping" />
              <span>{currentAgent?.name || "Agent"} is reasoning locally ({activeModel})...</span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Bar */}
      <form onSubmit={handleSend} className="shrink-0 flex items-center gap-2">
        <div className="relative flex-1">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`Message ${currentAgent?.name || "Assistant"}...`}
            className="w-full bg-[var(--nexa-bg-surface)] border border-[var(--nexa-border)] rounded-full px-5 py-3.5 pr-12 text-sm text-[var(--nexa-text-primary)] placeholder-[var(--nexa-text-faint)] focus:outline-none focus:ring-2 focus:ring-[#0069FF]/30 transition-all shadow-sm"
          />
          <button
            type="button"
            onClick={onOpenVoice}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-full text-[var(--nexa-text-muted)] hover:text-[#0069FF] hover:bg-[#0069FF]/10 transition-colors"
            title="Push to Talk"
          >
            <Mic className="w-4 h-4" />
          </button>
        </div>

        <NexaButton
          type="submit"
          disabled={!input.trim() || isLoading}
          isLoading={isLoading}
          className="h-12 px-6 rounded-full"
        >
          <Send className="w-4 h-4" />
        </NexaButton>
      </form>
    </div>
  );
};
