"use client";

import React, { useState } from "react";
import { BookOpen, FileText, CheckCircle2, AlertCircle, Download, Sparkles, Send, Award, ShieldCheck } from "lucide-react";
import { NexaCard } from "./NexaCard";
import { NexaBadge } from "./NexaBadge";
import { NexaButton } from "./NexaButton";
import { MarkdownRenderer } from "./MarkdownRenderer";

interface AcademicWorkspaceProps {
  apiBaseUrl: string;
}

export const AcademicWorkspace = ({ apiBaseUrl }: AcademicWorkspaceProps) => {
  const [subject, setSubject] = useState("Mathematics");
  const [gradeLevel, setGradeLevel] = useState("Junior Secondary School 1 (JSS 1)");
  const [topic, setTopic] = useState("Fractions: Addition and Subtraction of Proper Fractions");
  const [term, setTerm] = useState("Term 1");
  const [curriculumStandard, setCurriculumStandard] = useState("NERDC (Nigeria Default)");
  const [activeSubTab, setActiveSubTab] = useState<"brief" | "lesson" | "audit">("lesson");
  const [isGenerating, setIsGenerating] = useState(false);

  const sampleLessonNote = `# TEACHER LESSON NOTE (NERDC STANDARD COMPLIANT)

**Subject:** Mathematics  
**Class:** JSS 1 (Age 11 - 12)  
**Term:** First Term | **Week:** 4 | **Duration:** 40 Minutes  
**Topic:** Fractions  
**Sub-Topic:** Addition and Subtraction of Proper Fractions with Common and Distinct Denominators  
**Curriculum Authority:** Nigerian Educational Research and Development Council (NERDC)

---

### 1. SPECIFIC LEARNING OBJECTIVES
By the end of this 40-minute lesson, pupils should be able to:
1. Identify proper fractions and find the Lowest Common Multiple (LCM) of denominators.
2. Accurately solve addition problems involving two or more proper fractions.
3. Solve subtraction problems involving fractions in real-life word scenarios (e.g. sharing portions of food).

---

### 2. PREVIOUS KNOWLEDGE
Students have previously mastered:
- Factors and multiples.
- Basic parts of a fraction (Numerator and Denominator).
- Equivalent fractions.

---

### 3. INSTRUCTIONAL MATERIALS
- **Visuals:** Fraction discs and rectangular paper strips for folding.
- **Tools:** Chalkboard compass/grid, student workbooks, ruler.

---

### 4. LESSON DEVELOPMENT & PEDAGOGY

#### Step 1: Introduction (5 Minutes)
- **Teacher Activity:** Cut an orange/paper strip into 4 equal quarters. Ask a student: "If Ngozi takes 1 quarter and Emeka takes 2 quarters, what portion of the whole orange is gone?"
- **Student Activity:** Observe the quarters, count (1/4 + 2/4 = 3/4), and answer aloud.

#### Step 2: Adding Fractions with Common Denominators (10 Minutes)
- **Teacher Explanation:** When denominators are identical, add numerators directly and keep denominator intact.
  - *Example 1:* 2/7 + 3/7 = (2 + 3) / 7 = 5/7.
- **Student Activity:** Solve 1/9 + 4/9 individually on mini-whiteboards.

#### Step 3: Different Denominators & LCM Method (15 Minutes)
- **Teacher Explanation:** When denominators differ, convert fractions to equivalent forms using the LCM.
  - *Problem:* Calculate 1/3 + 2/5.
  - Step A: Find LCM of 3 and 5 → LCM = 15.
  - Step B: (15 ÷ 3) × 1 = 5 → 5/15.
  - Step C: (15 ÷ 5) × 2 = 6 → 6/15.
  - Step D: 5/15 + 6/15 = 11/15.
- **Student Activity:** Pair up to work through: 3/4 - 1/6 (LCM = 12).

#### Step 4: Class Evaluation (5 Minutes)
Ask two students to solve at the chalkboard:
1. 2/5 + 1/10
2. 5/8 - 1/4

---

### 5. SUMMARY & ASSIGNMENT
- **Summary:** Emphasize that unlike terms require a common denominator before combining numerators.
- **Take-Home Assignment:**
  1. Solve: 3/7 + 2/14.
  2. Word Problem: Musa spent 1/4 of his pocket money on books and 1/2 on transport. What fraction was spent in total? What fraction remains?
`;

  const downloadMarkdown = () => {
    const blob = new Blob([sampleLessonNote], { type: "text/markdown;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `NERDC_${subject}_${gradeLevel.replace(/\s+/g, "_")}_LessonNote.md`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[var(--nexa-text-primary)] text-display">
            Academic Research & Lesson Notes
          </h2>
          <p className="text-xs text-[var(--nexa-text-muted)] mt-0.5">
            Pedagogical authoring pipeline with Nigerian NERDC curriculum alignment and quality audits
          </p>
        </div>

        <div className="flex items-center gap-2">
          <NexaButton
            variant="outline"
            size="sm"
            onClick={downloadMarkdown}
            leftIcon={<Download className="w-3.5 h-3.5" />}
          >
            Export Markdown
          </NexaButton>
          <NexaButton
            variant="primary"
            size="sm"
            onClick={() => {
              setIsGenerating(true);
              setTimeout(() => setIsGenerating(false), 2000);
            }}
            isLoading={isGenerating}
            leftIcon={<Sparkles className="w-3.5 h-3.5" />}
          >
            Generate Lesson Note
          </NexaButton>
        </div>
      </div>

      {/* Curriculum Form Controls */}
      <NexaCard padding="md" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <label className="text-[11px] font-semibold text-[var(--nexa-text-secondary)] uppercase">Subject</label>
          <input
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="mt-1 w-full bg-[var(--nexa-bg-base)] border border-[var(--nexa-border)] rounded-full px-4 py-2 text-xs text-[var(--nexa-text-primary)] focus:outline-none focus:ring-2 focus:ring-[#0069FF]/30 font-medium"
          />
        </div>

        <div>
          <label className="text-[11px] font-semibold text-[var(--nexa-text-secondary)] uppercase">Class / Grade Level</label>
          <input
            type="text"
            value={gradeLevel}
            onChange={(e) => setGradeLevel(e.target.value)}
            className="mt-1 w-full bg-[var(--nexa-bg-base)] border border-[var(--nexa-border)] rounded-full px-4 py-2 text-xs text-[var(--nexa-text-primary)] focus:outline-none focus:ring-2 focus:ring-[#0069FF]/30 font-medium"
          />
        </div>

        <div>
          <label className="text-[11px] font-semibold text-[var(--nexa-text-secondary)] uppercase">Topic</label>
          <input
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            className="mt-1 w-full bg-[var(--nexa-bg-base)] border border-[var(--nexa-border)] rounded-full px-4 py-2 text-xs text-[var(--nexa-text-primary)] focus:outline-none focus:ring-2 focus:ring-[#0069FF]/30 font-medium"
          />
        </div>

        <div>
          <label className="text-[11px] font-semibold text-[var(--nexa-text-secondary)] uppercase">Curriculum Framework</label>
          <div className="mt-1 flex items-center justify-between bg-[var(--nexa-bg-base)] border border-[var(--nexa-border)] rounded-full px-4 py-2 text-xs font-semibold text-[#0069FF]">
            <span>{curriculumStandard}</span>
            <NexaBadge variant="verified" size="sm">Active</NexaBadge>
          </div>
        </div>
      </NexaCard>

      {/* Sub Tabs: Brief, Draft Lesson Note, Quality Review */}
      <div className="flex items-center gap-2 border-b border-[var(--nexa-border)] pb-2">
        <button
          onClick={() => setActiveSubTab("lesson")}
          className={`flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold transition-colors ${
            activeSubTab === "lesson"
              ? "bg-[#0069FF] text-white"
              : "text-[var(--nexa-text-secondary)] hover:bg-[var(--nexa-bg-base)]"
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          Draft Lesson Note
        </button>
        <button
          onClick={() => setActiveSubTab("audit")}
          className={`flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold transition-colors ${
            activeSubTab === "audit"
              ? "bg-[#0069FF] text-white"
              : "text-[var(--nexa-text-secondary)] hover:bg-[var(--nexa-bg-base)]"
          }`}
        >
          <Award className="w-3.5 h-3.5" />
          Quality Review & Audit
        </button>
      </div>

      {/* Sub Tab Content */}
      {activeSubTab === "lesson" && (
        <NexaCard padding="lg" className="border border-[var(--nexa-border)]">
          <MarkdownRenderer content={sampleLessonNote} />
        </NexaCard>
      )}

      {activeSubTab === "audit" && (
        <NexaCard padding="md" className="space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[var(--nexa-border)]">
            <div>
              <h3 className="text-sm font-bold text-[var(--nexa-text-primary)] flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#0E9F6E]" />
                NERDC Quality Assurance Assessment
              </h3>
              <p className="text-xs text-[var(--nexa-text-muted)]">
                Audited by Quality Review Agent against Nigerian Basic Education Curriculum standard
              </p>
            </div>
            <NexaBadge variant="success" size="md">
              Score: 98% Approved
            </NexaBadge>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 rounded-2xl bg-[var(--nexa-bg-base)] border border-[var(--nexa-border)] flex items-start gap-3">
              <div className="w-7 h-7 rounded-full bg-[#0E9F6E]/10 border border-[#0E9F6E]/20 flex items-center justify-center shrink-0 mt-0.5">
                <CheckCircle2 className="w-4 h-4 text-[#0E9F6E]" />
              </div>
              <div>
                <strong className="text-[var(--nexa-text-primary)]">Curriculum Alignment:</strong>
                <p className="text-[var(--nexa-text-muted)] mt-0.5">Complies fully with JSS 1 Term 1 NERDC scheme of work on fractions and LCM.</p>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-[var(--nexa-bg-base)] border border-[var(--nexa-border)] flex items-start gap-3">
              <div className="w-7 h-7 rounded-full bg-[#0E9F6E]/10 border border-[#0E9F6E]/20 flex items-center justify-center shrink-0 mt-0.5">
                <CheckCircle2 className="w-4 h-4 text-[#0E9F6E]" />
              </div>
              <div>
                <strong className="text-[var(--nexa-text-primary)]">Age Appropriateness:</strong>
                <p className="text-[var(--nexa-text-muted)] mt-0.5">Vocabulary, pacing, and visual aids calibrated for ages 11 - 12.</p>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-[var(--nexa-bg-base)] border border-[var(--nexa-border)] flex items-start gap-3">
              <div className="w-7 h-7 rounded-full bg-[#0E9F6E]/10 border border-[#0E9F6E]/20 flex items-center justify-center shrink-0 mt-0.5">
                <CheckCircle2 className="w-4 h-4 text-[#0E9F6E]" />
              </div>
              <div>
                <strong className="text-[var(--nexa-text-primary)]">Pedagogical Structure:</strong>
                <p className="text-[var(--nexa-text-muted)] mt-0.5">Contains teacher activities, student activities, step-by-step examples, evaluation, and take-home assignment.</p>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-[var(--nexa-bg-base)] border border-[var(--nexa-border)] flex items-start gap-3">
              <div className="w-7 h-7 rounded-full bg-[#0E9F6E]/10 border border-[#0E9F6E]/20 flex items-center justify-center shrink-0 mt-0.5">
                <CheckCircle2 className="w-4 h-4 text-[#0E9F6E]" />
              </div>
              <div>
                <strong className="text-[var(--nexa-text-primary)]">Zero Hallucinations:</strong>
                <p className="text-[var(--nexa-text-muted)] mt-0.5">All mathematical steps and LCM calculations verified accurate.</p>
              </div>
            </div>
          </div>
        </NexaCard>
      )}
    </div>
  );
};
