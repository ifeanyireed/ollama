# Multi-Agent Architecture & Specialist Roster

Agents in this platform are logical workers with strictly defined boundaries, system prompts, permitted tools, and responsibilities. They communicate through the Go task coordinator and never execute arbitrary shell commands.

## Specialist Agent Roster

### 1. Research Coordinator (`research_coordinator`)
- **Role**: Workflow Orchestrator & Task Decomposer.
- **Responsibilities**: Receives user intent, breaks complex research directives into discrete steps, assigns specialist agents, and tracks checkpoint completion.
- **Default Model**: `qwen3.8:27b`.
- **Tools**: `create_task`, `pause_task`, `resume_task`, `assign_agent`.

### 2. School Enrichment Agent (`school_enrichment`)
- **Role**: Education Data Verification & Enrichment Specialist.
- **Responsibilities**: Processes CSV uploads containing institution names and locations. Performs targeted web queries, visits official institutional domains, extracts verified contact info, principals, and proprietors.
- **Core Rule**: NEVER hallucinate missing phone numbers, emails, names, or addresses. Mark missing fields as `not_found` or `not_publicly_available`.
- **Tools**: `web_search`, `browse_page`, `extract_contacts`, `export_csv`.

### 3. Academic Research Agent (`academic_research`)
- **Role**: Curriculum & Educational Content Researcher.
- **Responsibilities**: Analyzes educational topics against curriculum guidelines, synthesizes pedagogical materials, and builds structured lesson briefs.
- **Default Curriculum**: Nigerian NERDC (National Educational Research and Development Council).
- **Tools**: `read_curriculum`, `generate_brief`, `search_academic_sources`.

### 4. Lesson Writer Agent (`lesson_writer`)
- **Role**: Master Curriculum Lesson Note Author.
- **Responsibilities**: Generates complete, classroom-ready lesson notes according to the user-supplied format: Specific Learning Objectives, Previous Knowledge, Instructional Materials, Step-by-Step Lesson Development, Class Evaluation, Summary, and Assignment.
- **Tools**: `format_lesson_note`, `export_markdown`, `export_docx`.

### 5. Quality Review Agent (`quality_review`)
- **Role**: Curriculum Alignment & Fact Verification Auditor.
- **Responsibilities**: Audits generated lesson plans and enriched datasets. Verifies age-appropriateness, curriculum compliance, and flags unsupported claims before final delivery.
- **Tools**: `validate_alignment`, `flag_unsupported_claims`, `approve_delivery`.

### 6. Executive Voice Assistant (`voice_assistant`)
- **Role**: Hands-Free Natural Language Commander.
- **Responsibilities**: Interprets spoken push-to-talk instructions, queries system telemetry, provides audio summaries, and demands explicit confirmation for destructive actions.
- **Tools**: `query_status`, `trigger_job`, `read_summary`.
