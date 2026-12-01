"use client";

import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Mic, MicOff, Volume2, Sparkles, X, Play, RefreshCw, Activity } from "lucide-react";
import { NexaButton } from "./NexaButton";
import { NexaBadge } from "./NexaBadge";

interface VoiceAssistantHUDProps {
  isOpen: boolean;
  onClose: () => void;
  apiBaseUrl?: string;
  onTaskTriggered?: (taskId: string) => void;
}

export const VoiceAssistantHUD = ({
  isOpen,
  onClose,
  apiBaseUrl = "http://localhost:8000",
  onTaskTriggered,
}: VoiceAssistantHUDProps) => {
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [response, setResponse] = useState("");
  const [activeTaskID, setActiveTaskID] = useState<string | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const currentAudioRef = useRef<HTMLAudioElement | null>(null);

  const samplePrompts = [
    "What is the system status and RAM usage?",
    "Enrich schools in Abuja",
    "Generate NERDC JSS1 Mathematics lesson note",
    "Pause current background task",
    "Resume paused task",
  ];

  useEffect(() => {
    if (isOpen) {
      setTranscript("");
      setResponse("Executive Voice Assistant active. Tap the microphone to speak or select a quick directive.");
      setActiveTaskID(null);
      setAudioUrl(null);
    } else {
      if (currentAudioRef.current) {
        currentAudioRef.current.pause();
      }
    }
  }, [isOpen]);

  const playAudioReply = (url: string) => {
    if (currentAudioRef.current) {
      currentAudioRef.current.pause();
    }
    const fullUrl = url.startsWith("http") ? url : `${apiBaseUrl}${url}`;
    const audio = new Audio(fullUrl);
    currentAudioRef.current = audio;
    setIsSpeaking(true);

    audio.onended = () => {
      setIsSpeaking(false);
    };
    audio.onerror = () => {
      setIsSpeaking(false);
    };

    audio.play().catch((err) => {
      console.warn("Audio autoplay blocked by browser policy:", err);
      setIsSpeaking(false);
    });
  };

  const executeCommand = async (commandText: string, audioBlob?: Blob) => {
    setIsProcessing(true);
    setIsListening(false);
    setIsSpeaking(false);

    try {
      let fetchRes: Response;

      if (audioBlob) {
        const formData = new FormData();
        formData.append("audio", audioBlob, "voice_input.wav");
        if (commandText) formData.append("command", commandText);

        fetchRes = await fetch(`${apiBaseUrl}/api/voice/command`, {
          method: "POST",
          body: formData,
        });
      } else {
        fetchRes = await fetch(`${apiBaseUrl}/api/voice/command`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ command: commandText }),
        });
      }

      if (!fetchRes.ok) {
        throw new Error(`Server returned HTTP ${fetchRes.status}`);
      }

      const data = await fetchRes.json();
      setTranscript(data.transcript || commandText);
      setResponse(data.spoken_response || "Command processed.");
      if (data.task_id) {
        setActiveTaskID(data.task_id);
        if (onTaskTriggered) onTaskTriggered(data.task_id);
      }

      if (data.audio_url) {
        setAudioUrl(data.audio_url);
        playAudioReply(data.audio_url);
      }
    } catch (err: any) {
      setResponse(`Voice processing error: ${err.message}. Ensure the local Go backend is running.`);
    } finally {
      setIsProcessing(false);
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: "audio/wav" });
        executeCommand("", audioBlob);
        stream.getTracks().forEach((track) => track.stop());
      };

      recorder.start();
      setIsListening(true);
      setTranscript("Listening... speak your instruction.");
      setResponse("");
    } catch (err: any) {
      console.warn("Microphone access error:", err);
      setIsListening(false);
      setTranscript("Microphone permission required. You can also tap the directives below.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isListening) {
      mediaRecorderRef.current.stop();
      setIsListening(false);
    }
  };

  const toggleRecording = () => {
    if (isListening) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-hidden">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-md"
          />

          {/* Voice HUD Dialog */}
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 15 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className="relative w-full max-w-xl liquid-glass rounded-3xl p-6 sm:p-7 shadow-2xl border border-[var(--glass-border)] z-10 overflow-hidden bg-[var(--nexa-bg-surface)]/95"
          >
            {/* Header */}
            <div className="flex items-center justify-between pb-3.5 border-b border-[var(--nexa-border)]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-[#0069FF]/10 flex items-center justify-center text-[#0069FF]">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[var(--nexa-text-primary)] text-display">
                    Executive Voice Commander (whisper.cpp / Piper)
                  </h3>
                  <p className="text-[11px] text-[var(--nexa-text-muted)]">
                    Push-to-talk speech synthesis and autonomous multi-agent task execution
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="w-8 h-8 flex items-center justify-center rounded-full text-[var(--nexa-text-faint)] hover:text-[var(--nexa-text-primary)] hover:bg-[var(--nexa-bg-base)] border border-[var(--nexa-border)] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Visual Waveform / Orb */}
            <div className="py-7 flex flex-col items-center justify-center">
              <div className="relative flex items-center justify-center">
                {/* Glowing Outer Rings */}
                <motion.div
                  animate={{
                    scale: isListening ? [1, 1.35, 1] : isSpeaking ? [1, 1.25, 1] : 1,
                    opacity: isListening ? [0.3, 0.7, 0.3] : isSpeaking ? [0.2, 0.6, 0.2] : 0.15,
                  }}
                  transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                  className="absolute w-24 h-24 rounded-full bg-[#0069FF]/30 blur-xl pointer-events-none"
                />

                {/* Center Mic Action Button */}
                <motion.button
                  whileTap={{ scale: 0.94 }}
                  onClick={toggleRecording}
                  disabled={isProcessing}
                  className={`relative w-16 h-16 rounded-full flex items-center justify-center shadow-lg transition-all duration-300 ${
                    isListening
                      ? "bg-[#E02424] text-white shadow-[#E02424]/40 animate-pulse"
                      : isSpeaking
                      ? "bg-[#0E9F6E] text-white shadow-[#0E9F6E]/40"
                      : isProcessing
                      ? "bg-[#D97706] text-white"
                      : "bg-[#0069FF] text-white shadow-[#0069FF]/30 hover:scale-105"
                  }`}
                >
                  {isListening ? (
                    <Mic className="w-7 h-7" />
                  ) : isSpeaking ? (
                    <Volume2 className="w-7 h-7 animate-bounce" />
                  ) : isProcessing ? (
                    <RefreshCw className="w-6 h-6 animate-spin" />
                  ) : (
                    <Mic className="w-7 h-7" />
                  )}
                </motion.button>
              </div>

              <div className="mt-4 flex items-center gap-2">
                <NexaBadge
                  variant={isListening ? "danger" : isSpeaking ? "success" : isProcessing ? "warning" : "brand"}
                  dot
                  size="sm"
                >
                  {isListening
                    ? "Recording Voice Audio (Tap to Send)"
                    : isProcessing
                    ? "Processing Intent..."
                    : isSpeaking
                    ? "Speaking Voice Response"
                    : "Ready (Push to Talk)"}
                </NexaBadge>

                {activeTaskID && (
                  <NexaBadge variant="secondary" size="sm">
                    <Activity className="w-3 h-3 mr-1 text-[#0069FF]" />
                    Task Queued
                  </NexaBadge>
                )}
              </div>
            </div>

            {/* Transcript & Spoken Response Card */}
            <div className="space-y-2.5 bg-[var(--nexa-bg-base)] rounded-xl p-3.5 border border-[var(--nexa-border)] text-xs">
              <div>
                <span className="font-semibold text-[var(--nexa-text-muted)] text-[10px] uppercase tracking-wider">
                  Recognized Transcript:
                </span>
                <p className="text-[var(--nexa-text-primary)] font-medium mt-0.5 min-h-[1.2rem]">
                  {transcript || "Tap the microphone to speak or click any suggested directive below."}
                </p>
              </div>

              {response && (
                <div className="pt-2 border-t border-[var(--nexa-border)]">
                  <div className="flex items-center justify-between pb-0.5">
                    <span className="font-semibold text-[#0069FF] text-[10px] uppercase tracking-wider flex items-center gap-1">
                      <Sparkles className="w-3 h-3" /> Voice Response:
                    </span>
                    {audioUrl && (
                      <button
                        onClick={() => playAudioReply(audioUrl)}
                        className="text-[10px] text-[#0069FF] hover:underline flex items-center gap-1"
                      >
                        <Volume2 className="w-3 h-3" /> Replay Speech
                      </button>
                    )}
                  </div>
                  <p className="text-[var(--nexa-text-primary)] mt-0.5 leading-relaxed font-normal">
                    {response}
                  </p>
                </div>
              )}
            </div>

            {/* Quick Directive Suggestions */}
            <div className="mt-3.5">
              <span className="text-[10px] text-[var(--nexa-text-faint)] uppercase font-semibold">
                Instant Voice Directives:
              </span>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {samplePrompts.map((p, idx) => (
                  <button
                    key={idx}
                    disabled={isProcessing}
                    onClick={() => executeCommand(p)}
                    className="text-[11px] px-3 py-1 rounded-full bg-[var(--nexa-bg-base)] hover:bg-[#0069FF]/10 hover:text-[#0069FF] text-[var(--nexa-text-secondary)] border border-[var(--nexa-border)] transition-colors text-left"
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
