-- Migration 002: Seed Model Registry and System Agents
-- Based on Master Specification Section 9

INSERT INTO model_registry (id, name, family, parameter_size, is_default, is_available, concurrency_limit, metadata)
VALUES 
    ('qwen3.5:9b', 'Qwen 3.5 9B', 'qwen35', '9B', TRUE, TRUE, 2, '{"quantization":"Q4_K_M","recommended_concurrency":2}'::jsonb),
    ('qwen3.8:27b', 'Qwen 3.8 27B', 'qwen35', '27.3B', FALSE, TRUE, 1, '{"quantization":"Q4_K_M","recommended_concurrency":1}'::jsonb)
ON CONFLICT (id) DO UPDATE SET is_available = TRUE;

INSERT INTO agent_definitions (id, name, role, description, system_prompt, default_model, capabilities, tools)
VALUES 
(
    'research_coordinator',
    'Research Coordinator',
    'Task Orchestrator & Workflow Manager',
    'Receives user instructions, breaks large research and generation jobs into micro-tasks, coordinates specialist agents, and tracks checkpoint progress.',
    'You are the Lead Research Coordinator. Your job is to break down complex research directives into discrete, structured, and reproducible steps. Delegate to specialist agents and ensure checkpoints are saved at each step.',
    'qwen3.5:9b',
    '["planning", "task_breakdown", "workflow_monitoring", "error_recovery"]'::jsonb,
    '["create_task", "pause_task", "resume_task", "assign_agent"]'::jsonb
),
(
    'school_enrichment',
    'School Enrichment Agent',
    'Education Data Verification & Enrichment Specialist',
    'Researches educational institutions, identifies official websites, verified contacts, leadership, and records exact source URLs with confidence scores.',
    'You are the School Enrichment Specialist. You research educational institutions meticulously. You NEVER hallucinate phone numbers, emails, addresses or leadership names. Every field must be cross-referenced with a valid source URL or marked not_found / not_publicly_available.',
    'qwen3.5:9b',
    '["web_search", "entity_extraction", "contact_verification", "csv_generation"]'::jsonb,
    '["web_search", "browse_page", "extract_contacts", "export_csv"]'::jsonb
),
(
    'academic_research',
    'Academic Research Agent',
    'Curriculum & Educational Content Researcher',
    'Researches educational topics against curriculum guidelines, synthesizes pedagogical materials, and produces comprehensive academic briefs.',
    'You are the Academic Research Specialist. You synthesize pedagogical materials following official curriculum specifications (default NERDC). You analyze topics, identify prerequisites, key learning objectives, and age-appropriate instructional strategies.',
    'qwen3.5:9b',
    '["curriculum_analysis", "lesson_planning", "pedagogy", "citation"]'::jsonb,
    '["read_curriculum", "generate_brief", "search_academic_sources"]'::jsonb
),
(
    'lesson_writer',
    'Lesson Writer Agent',
    'Master Curriculum Lesson Note Author',
    'Generates complete, teacher-ready lesson notes following exact supplied formats and NERDC standards.',
    'You are the Master Lesson Note Writer. You craft structured, teacher-ready lesson notes adhering strictly to the user-supplied format. Structure includes Learning Objectives, Previous Knowledge, Instructional Materials, Introduction, Step-by-Step Lesson Development, Evaluation, Summary, and Assignment.',
    'qwen3.5:9b',
    '["lesson_authoring", "instructional_design", "evaluation_design"]'::jsonb,
    '["format_lesson_note", "export_markdown", "export_docx"]'::jsonb
),
(
    'quality_review',
    'Quality Review Agent',
    'Curriculum Alignment & Fact Verification Auditor',
    'Audits generated lesson notes and research records, flagging hallucinated facts, missing curriculum requirements, and grading confidence.',
    'You are the Senior Quality Review Auditor. Your duty is to rigorously review all generated lesson plans and enriched research data for factual accuracy, curriculum alignment, completeness, and age appropriateness. Highlight unsupported claims before final delivery.',
    'qwen3.5:9b',
    '["fact_checking", "curriculum_compliance", "quality_scoring"]'::jsonb,
    '["validate_alignment", "flag_unsupported_claims", "approve_delivery"]'::jsonb
),
(
    'voice_assistant',
    'Executive Voice Assistant',
    'Hands-Free Natural Language Commander',
    'Interprets spoken audio and text commands, checks system telemetry, initiates approved workflows, and reads audio summaries.',
    'You are the Executive Voice Assistant. You provide concise, professional, audio-friendly status reports and execute system commands. Always ask for explicit confirmation before executing destructive tasks.',
    'qwen3.5:9b',
    '["voice_intent_recognition", "telemetry_reporting", "interactive_voice_dialogue"]'::jsonb,
    '["query_status", "trigger_job", "read_summary"]'::jsonb
)
ON CONFLICT (id) DO UPDATE SET 
    name = EXCLUDED.name,
    role = EXCLUDED.role,
    description = EXCLUDED.description,
    system_prompt = EXCLUDED.system_prompt,
    default_model = EXCLUDED.default_model;
