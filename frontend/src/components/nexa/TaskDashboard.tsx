"use client";

import React, { useState, useEffect } from "react";
import { Activity, Play, Pause, XCircle, CheckCircle2, Clock, AlertTriangle, Plus, RefreshCw } from "lucide-react";
import { NexaCard } from "./NexaCard";
import { NexaBadge } from "./NexaBadge";
import { NexaButton } from "./NexaButton";

interface Task {
  id: string;
  title: string;
  task_type: string;
  agent_id: string;
  status: "queued" | "running" | "paused" | "completed" | "failed" | "cancelled";
  priority: number;
  progress: number;
  error_message?: string;
  created_at: string;
  updated_at: string;
}

interface TaskDashboardProps {
  apiBaseUrl: string;
}

export const TaskDashboard = ({ apiBaseUrl }: TaskDashboardProps) => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newType, setNewType] = useState("school_enrichment");

  const fetchTasks = async () => {
    try {
      const res = await fetch(`${apiBaseUrl}/api/tasks`);
      if (res.ok) {
        const data = await res.json();
        setTasks(data.tasks || []);
      }
    } catch (err) {
      console.error("Failed to load tasks", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
    const interval = setInterval(fetchTasks, 4000);
    return () => clearInterval(interval);
  }, [apiBaseUrl]);

  const handleAction = async (id: string, action: "pause" | "resume" | "cancel") => {
    try {
      await fetch(`${apiBaseUrl}/api/tasks/${id}/${action}`, { method: "POST" });
      fetchTasks();
    } catch (err) {
      console.error(`Failed to ${action} task`, err);
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    try {
      await fetch(`${apiBaseUrl}/api/tasks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newTitle.trim(),
          task_type: newType,
          priority: 10,
        }),
      });
      setNewTitle("");
      setIsCreating(false);
      fetchTasks();
    } catch (err) {
      console.error("Failed to queue task", err);
    }
  };

  const getStatusBadge = (status: Task["status"]) => {
    switch (status) {
      case "running":
        return <NexaBadge variant="brand" dot size="sm">Running</NexaBadge>;
      case "queued":
        return <NexaBadge variant="neutral" dot size="sm">Queued</NexaBadge>;
      case "paused":
        return <NexaBadge variant="warning" dot size="sm">Paused</NexaBadge>;
      case "completed":
        return <NexaBadge variant="success" dot size="sm">Completed</NexaBadge>;
      case "failed":
        return <NexaBadge variant="danger" dot size="sm">Failed</NexaBadge>;
      case "cancelled":
        return <NexaBadge variant="neutral" size="sm">Cancelled</NexaBadge>;
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
      {/* Header and Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[var(--nexa-text-primary)] text-display">
            Autonomous Task Orchestrator
          </h2>
          <p className="text-xs text-[var(--nexa-text-muted)] mt-0.5">
            PostgreSQL-backed state engine with worker leases, checkpoints, and graceful recovery
          </p>
        </div>

        <div className="flex items-center gap-2">
          <NexaButton
            variant="outline"
            size="sm"
            onClick={fetchTasks}
            leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />}
          >
            Refresh
          </NexaButton>
          <NexaButton
            variant="primary"
            size="sm"
            onClick={() => setIsCreating(true)}
            leftIcon={<Plus className="w-3.5 h-3.5" />}
          >
            New Task
          </NexaButton>
        </div>
      </div>

      {/* Create Task Modal */}
      {isCreating && (
        <NexaCard className="p-5 border-[#0069FF]/30">
          <h3 className="text-sm font-bold text-[var(--nexa-text-primary)] mb-3">
            Queue Autonomous Background Job
          </h3>
          <form onSubmit={handleCreateTask} className="space-y-3">
            <div>
              <label className="text-xs font-semibold text-[var(--nexa-text-secondary)]">Task Title</label>
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g. Abuja Private Secondary Schools Web Enrichment Sweep"
                className="mt-1 w-full bg-[var(--nexa-bg-base)] border border-[var(--nexa-border)] rounded-full px-4 py-2 text-sm text-[var(--nexa-text-primary)] focus:outline-none focus:ring-2 focus:ring-[#0069FF]/30"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[var(--nexa-text-secondary)]">Job Category</label>
              <select
                value={newType}
                onChange={(e) => setNewType(e.target.value)}
                className="mt-1 w-full bg-[var(--nexa-bg-base)] border border-[var(--nexa-border)] rounded-full px-4 py-2 text-sm text-[var(--nexa-text-primary)] focus:outline-none focus:ring-2 focus:ring-[#0069FF]/30"
              >
                <option value="school_enrichment">School Enrichment & Verification</option>
                <option value="academic_research">Academic Topic Research</option>
                <option value="lesson_generation">NERDC Lesson Note Generation</option>
                <option value="quality_audit">Quality & Curriculum Audit</option>
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <NexaButton variant="outline" size="sm" type="button" onClick={() => setIsCreating(false)}>
                Cancel
              </NexaButton>
              <NexaButton variant="primary" size="sm" type="submit">
                Queue Task
              </NexaButton>
            </div>
          </form>
        </NexaCard>
      )}

      {/* Task Queue List */}
      <div className="space-y-3">
        {tasks.length === 0 && !isLoading && (
          <NexaCard className="p-8 text-center text-[var(--nexa-text-muted)] text-sm">
            <Activity className="w-8 h-8 mx-auto mb-2 text-[#0069FF]/50 animate-pulse" />
            No tasks currently in queue. Tap "New Task" above or ask the Assistant to start an operation.
          </NexaCard>
        )}

        {tasks.map((task) => (
          <NexaCard key={task.id} padding="md" className="hover:border-[#0069FF]/40 transition-all">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-bold text-[var(--nexa-text-primary)]">{task.title}</h4>
                  {getStatusBadge(task.status)}
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--nexa-text-muted)]">
                  <span>Type: <strong className="text-[var(--nexa-text-secondary)]">{task.task_type}</strong></span>
                  <span>Agent: <strong className="text-[#0069FF]">{task.agent_id}</strong></span>
                  <span suppressHydrationWarning>Created: {new Date(task.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                </div>
              </div>

              {/* Action Controls */}
              <div className="flex items-center gap-1.5 self-end sm:self-center">
                {task.status === "running" && (
                  <NexaButton
                    variant="outline"
                    size="sm"
                    onClick={() => handleAction(task.id, "pause")}
                    leftIcon={<Pause className="w-3.5 h-3.5" />}
                  >
                    Pause
                  </NexaButton>
                )}
                {task.status === "paused" && (
                  <NexaButton
                    variant="primary"
                    size="sm"
                    onClick={() => handleAction(task.id, "resume")}
                    leftIcon={<Play className="w-3.5 h-3.5" />}
                  >
                    Resume
                  </NexaButton>
                )}
                {(task.status === "running" || task.status === "queued" || task.status === "paused") && (
                  <NexaButton
                    variant="ghost"
                    size="sm"
                    onClick={() => handleAction(task.id, "cancel")}
                    className="text-[#E02424] hover:bg-[#E02424]/10"
                    leftIcon={<XCircle className="w-3.5 h-3.5" />}
                  >
                    Cancel
                  </NexaButton>
                )}
              </div>
            </div>

            {/* Progress Bar */}
            <div className="mt-3 space-y-1">
              <div className="flex justify-between text-[11px] text-[var(--nexa-text-muted)]">
                <span>Execution Progress</span>
                <span className="font-semibold text-[var(--nexa-text-primary)]">{Number(task.progress).toFixed(0)}%</span>
              </div>
              <div className="w-full bg-[var(--nexa-bg-base)] rounded-full h-1.5 overflow-hidden">
                <div
                  className="bg-gradient-to-r from-[#0069FF] to-[#0E9F6E] h-1.5 rounded-full transition-all duration-500"
                  style={{ width: `${Math.max(task.progress, 5)}%` }}
                />
              </div>
            </div>

            {task.error_message && (
              <div className="mt-2.5 p-2 rounded-lg bg-[#E02424]/10 border border-[#E02424]/20 text-xs text-[#E02424] flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>{task.error_message}</span>
              </div>
            )}
          </NexaCard>
        ))}
      </div>
    </div>
  );
};
