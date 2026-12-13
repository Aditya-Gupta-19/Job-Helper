# Job Helper — Agent Build Guide

> **Project**: Job Helper — Agentic AI Job Automation Platform
> **Owner**: Aditya Gupta
> **Stack**: React (Vercel) + FastAPI (Render) + Supabase + Grok API
> **Cost Target**: $0/month (all free tiers + Grok credits)
> **Status**: Architecture approved. Ready for implementation.

---

## 0. How to Use This File

This is the single source of truth for building Job Helper end to end. Before writing any code:

1. Read this file completely — every section matters
2. Run the **Code Review Graph** (Section 14) to see current project state
3. Load the skill for whatever phase you're in (Section 13)
4. Build in the exact phase order (Section 2)
5. Never skip a phase — each one depends on the previous

If resuming a paused session: run the Code Review Graph first, read its output, then pick up from the current phase.

---

## 1. What Job Helper Does

An AI-powered web app that automates job searching, job applications, and recruiter outreach. Three features:

**Feature 1 — Apply to Recent Jobs**
User sets their target role (e.g., "AI Engineer"). The app fetches matching jobs from Jooble API and shows them. Two sub-paths:
- **Direct apply**: Opens the career portal link. Optionally, the AI agent fills the application form automatically using browser-use + Cloudflare Browser Run.
- **Email recruiter**: If the job posting includes a recruiter email, the AI agent sends a personalized email from the user's own Gmail (with resume attached).

**Feature 2 — Connect Directly to Recruiters**
A dataset of ~4,000 recruiters (name, email, company). Users see the top-ranked recruiters and can:
- Copy-paste manually (name + email shown)
- Or trigger the AI agent to send personalized emails using Gmail API + user's resume + email template (default or custom)

**Feature 3 — Notifications**
When a recruiter replies to any email the agent sent, the user gets an in-app notification with the reply preview and a link to the actual Gmail thread. Powered by Gmail push notifications via Google Cloud Pub/Sub.

**Key principle**: The AI agent does ONLY two things — sends emails and fills forms. Everything else (job fetching, UI, recruiter lists, ranking) is regular application code.

---

## 2. Build Phases — Exact Order

```
Phase 1: Project Setup & Infrastructure
Phase 2: Database Schema & Supabase Config  
Phase 3: Authentication & Onboarding Flow
Phase 4: Feature 1 — Job Search & Display (no agent yet)
Phase 5: Feature 2 — Recruiter List & Display (no agent yet)
Phase 6: AI Agent Core — Grok + Tool Framework
Phase 7: Agent Tool 1 — Gmail Sender
Phase 8: Agent Tool 2 — Form Filler (browser-use)
Phase 9: Approval System
Phase 10: Feature 3 — Notifications (Cloud Pub/Sub)
Phase 11: Recruiter Ranking Engine
Phase 12: User Dashboard
Phase 13: Polish, Error Handling & Production Hardening
Phase 14: Deployment & Go-Live
Phase 15: Documentation & Learning Guide
```

**Why this order**: Build the "dumb" app first (phases 1-5), then add the AI brain (phases 6-8), then the safety layer (phase 9), then the feedback loops (phases 10-11), then the views (phase 12), then harden (phase 13-14). This means the app is usable at every phase — Feature 1 works with just a link before the agent exists.

---

## 3. Architecture Overview

```
┌─────────────────────────────────────────────────┐
│  FRONTEND — React 18 + Tailwind + Vite          │
│  Hosted on Vercel (free)                         │
│  Pages: Onboarding, Home, Jobs, Recruiters,      │
│         Dashboard, Settings                      │
└──────────────────────┬──────────────────────────┘
                       │ REST API (Axios)
┌──────────────────────▼──────────────────────────┐
│  BACKEND — FastAPI + Python 3.11+                │
│  Hosted on Render (free, 256MB RAM)              │
│  Endpoints: /auth, /jobs, /recruiters,           │
│  /agent, /notifications, /dashboard              │
│                                                  │
│  ┌─────────────────────────────────────┐         │
│  │  AI AGENT (narrow scope)            │         │
│  │  Grok 4.1 fast via OpenAI SDK       │         │
│  │  ReAct loop: Think → Act → Observe  │         │
│  │  Tool 1: Gmail Sender               │         │
│  │  Tool 2: Form Filler (browser-use)  │         │
│  └─────────────────────────────────────┘         │
└──────────────────────┬──────────────────────────┘
                       │
┌──────────────────────▼──────────────────────────┐
│  INFRASTRUCTURE                                  │
│  Supabase: PostgreSQL + Auth + Storage           │
│  Gmail API: OAuth 2.0 (gmail.send scope)         │
│  Cloud Pub/Sub: Gmail push notifications         │
│  Jooble API: Job aggregation                     │
│  Cloudflare Browser Run: Remote Playwright       │
│  cron-job.org: Scheduled tasks                   │
└─────────────────────────────────────────────────┘
```

---

## 4. Database Schema (11 Tables)

Create these in Supabase SQL editor in this exact order (foreign key dependencies):

```sql
-- Table 1: users (handled by Supabase Auth, but we reference it)
-- Supabase Auth creates this automatically. Fields: id (uuid), email, created_at

-- Table 2: user_settings
CREATE TABLE user_settings (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  search_role TEXT NOT NULL DEFAULT '',
  approval_pref TEXT NOT NULL DEFAULT 'manual' CHECK (approval_pref IN ('auto', 'manual')),
  onboarding_done BOOLEAN NOT NULL DEFAULT false,
  resume_url TEXT,
  email_template TEXT DEFAULT 'Hi {recruiter_name},\n\nI am writing to express my interest in {role} opportunities at {company}. I have attached my resume for your consideration.\n\nBest regards,\n{user_name}',
  daily_email_limit INTEGER NOT NULL DEFAULT 20,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Table 3: gmail_tokens
CREATE TABLE gmail_tokens (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  access_token TEXT NOT NULL,
  refresh_token TEXT NOT NULL,
  token_expiry TIMESTAMPTZ NOT NULL,
  scopes TEXT NOT NULL DEFAULT 'https://www.googleapis.com/auth/gmail.send',
  watch_expiry TIMESTAMPTZ, -- gmail.users.watch expires every 7 days
  history_id TEXT, -- for incremental history sync
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Table 4: recruiters
CREATE TABLE recruiters (
  id SERIAL PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT,
  company TEXT,
  source TEXT DEFAULT 'dataset', -- 'dataset' or 'job_posting'
  is_valid BOOLEAN NOT NULL DEFAULT true,
  response_count INTEGER NOT NULL DEFAULT 0,
  bounce_count INTEGER NOT NULL DEFAULT 0,
  last_response_at TIMESTAMPTZ,
  rank_score FLOAT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Table 5: jobs
CREATE TABLE jobs (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  company TEXT,
  location TEXT,
  url TEXT NOT NULL,
  recruiter_email TEXT, -- nullable: only some postings have this
  description TEXT,
  posted_at TIMESTAMPTZ,
  category TEXT,
  dedup_hash TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Table 6: email_log
CREATE TABLE email_log (
  id SERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  recruiter_id INTEGER NOT NULL REFERENCES recruiters(id),
  gmail_msg_id TEXT, -- Gmail's message ID for threading
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'delivered', 'bounced', 'replied')),
  source TEXT NOT NULL CHECK (source IN ('feature_1', 'feature_2')),
  subject TEXT,
  body_preview TEXT, -- first 200 chars
  sent_at TIMESTAMPTZ,
  replied_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Table 7: applications
CREATE TABLE applications (
  id SERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  job_id INTEGER NOT NULL REFERENCES jobs(id),
  method TEXT NOT NULL CHECK (method IN ('direct_link', 'form_fill', 'email')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'failed')),
  agent_run_id INTEGER, -- nullable: only set if agent was used
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Table 8: agent_runs
CREATE TABLE agent_runs (
  id SERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  tool_type TEXT NOT NULL CHECK (tool_type IN ('gmail_sender', 'form_filler')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'running', 'completed', 'failed', 'cancelled')),
  context JSONB NOT NULL DEFAULT '{}', -- resume_url, template, job/recruiter info
  error_message TEXT,
  started_at TIMESTAMPTZ,
  finished_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Table 9: tool_calls (agent observability)
CREATE TABLE tool_calls (
  id SERIAL PRIMARY KEY,
  agent_run_id INTEGER NOT NULL REFERENCES agent_runs(id) ON DELETE CASCADE,
  tool_name TEXT NOT NULL, -- 'gmail_send' or 'browser_action'
  input_data JSONB,
  output_data JSONB,
  duration_ms INTEGER,
  called_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Table 10: notifications
CREATE TABLE notifications (
  id SERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type TEXT NOT NULL DEFAULT 'recruiter_reply' CHECK (type IN ('recruiter_reply', 'agent_complete', 'agent_failed', 'system')),
  title TEXT NOT NULL,
  body TEXT,
  redirect_url TEXT, -- e.g., Gmail thread URL
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Add FK from applications to agent_runs after both exist
ALTER TABLE applications
  ADD CONSTRAINT fk_applications_agent_run
  FOREIGN KEY (agent_run_id) REFERENCES agent_runs(id);

-- Indexes for performance
CREATE INDEX idx_email_log_user ON email_log(user_id, created_at DESC);
CREATE INDEX idx_email_log_status ON email_log(status);
CREATE INDEX idx_jobs_category ON jobs(category);
CREATE INDEX idx_jobs_posted ON jobs(posted_at DESC);
CREATE INDEX idx_recruiters_rank ON recruiters(rank_score DESC);
CREATE INDEX idx_notifications_user ON notifications(user_id, is_read, created_at DESC);
CREATE INDEX idx_agent_runs_user ON agent_runs(user_id, created_at DESC);
```

---

## 5. API Endpoints

### Auth & Onboarding
```
POST /auth/callback          — Handle Supabase OAuth callback
GET  /auth/me                — Get current user + settings
POST /onboarding/role        — Save search role (Step 1)
POST /onboarding/gmail       — Exchange Gmail OAuth code for tokens (Step 2)
POST /onboarding/resume      — Upload resume to Supabase Storage (Step 3)
POST /onboarding/complete    — Mark onboarding done
```

### Feature 1: Jobs
```
GET  /jobs                   — Fetch jobs matching user's search_role (from Jooble)
GET  /jobs/{id}              — Get single job details
POST /jobs/{id}/apply-link   — Record direct-link application
POST /jobs/{id}/apply-agent  — Trigger agent to fill application form
POST /jobs/{id}/email        — Trigger agent to email job's recruiter
```

### Feature 2: Recruiters
```
GET  /recruiters             — Get ranked recruiter list (paginated)
POST /recruiters/{id}/email  — Trigger agent to email this recruiter
```

### Agent
```
POST /agent/run              — Start an agent run (internal, called by other endpoints)
GET  /agent/run/{id}         — Get agent run status
POST /agent/run/{id}/approve — User approves a pending agent action
POST /agent/run/{id}/cancel  — User cancels a pending agent action
POST /agent/run/{id}/fields  — User provides missing form fields
```

### Notifications
```
GET  /notifications          — Get user's notifications (paginated)
POST /notifications/{id}/read — Mark notification as read
POST /webhooks/gmail         — Cloud Pub/Sub push endpoint (no auth — verify token)
```

### Dashboard
```
GET  /dashboard/stats        — Aggregate stats (emails sent, replies, applications, rate)
GET  /dashboard/emails       — Email log with filters
GET  /dashboard/applications — Application log with filters
```

### Settings
```
GET  /settings               — Get user settings
PUT  /settings/approval      — Update approval preference
PUT  /settings/template      — Update email template
PUT  /settings/role          — Update search role
DELETE /settings/gmail       — Disconnect Gmail
```

---

## 6. Frontend Pages & Routes

```
/                     → Landing/marketing page (public)
/login                → Supabase Auth login (Google OAuth)
/onboarding           → 3-step onboarding (guarded: redirect here if !onboarding_done)
/home                 → Homepage with quick actions (guarded: redirect to /onboarding if not done)
/jobs                 → Feature 1: Job listings + apply actions
/jobs/:id             → Single job detail + apply options
/recruiters           → Feature 2: Ranked recruiter list + email actions
/dashboard            → Stats + Email Log + Applications + Notifications tabs
/settings             → User settings (role, template, approval pref, Gmail connection)
```

**Route guard logic** (in React Router):
```
If not authenticated → redirect to /login
If authenticated but !onboarding_done → redirect to /onboarding
If authenticated and onboarding_done → allow access to all routes
```

---

## 7. AI Agent Architecture

### Agent Scope (STRICT)
The agent does exactly TWO things. No more. Everything else is regular code.

**Tool 1: Gmail Sender** — Sends a personalized email from the user's Gmail account
- Input: recruiter name, recruiter email, company, role, user's resume URL, email template
- Process: Fill template → Build MIME message → Attach resume → Call gmail.messages.send
- Output: Gmail message ID, send status

**Tool 2: Form Filler** — Fills a job application form on a career portal
- Input: Job URL, user's resume data (parsed), user's profile info
- Process: Navigate to URL → Identify form fields → Fill fields → Upload resume → Submit
- Output: Success/failure, any missing fields that need user input
- Uses: browser-use library → Playwright → Cloudflare Browser Run (remote)

### Agent Implementation (Grok 4.1 fast)
```python
from openai import OpenAI

client = OpenAI(
    api_key=GROK_API_KEY,
    base_url="https://api.x.ai/v1"
)

tools = [
    {
        "type": "function",
        "function": {
            "name": "send_email",
            "description": "Send a personalized email to a recruiter from the user's Gmail",
            "parameters": {
                "type": "object",
                "properties": {
                    "to_email": {"type": "string"},
                    "to_name": {"type": "string"},
                    "subject": {"type": "string"},
                    "body": {"type": "string"},
                    "attach_resume": {"type": "boolean"}
                },
                "required": ["to_email", "subject", "body"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "fill_application_form",
            "description": "Navigate to a job application URL and fill in the form",
            "parameters": {
                "type": "object",
                "properties": {
                    "url": {"type": "string"},
                    "fields": {"type": "object"}
                },
                "required": ["url"]
            }
        }
    }
]

# ReAct loop
response = client.chat.completions.create(
    model="grok-4.1-fast",
    messages=[system_prompt, user_context],
    tools=tools,
    tool_choice="auto"
)
# → Parse tool_calls → Execute → Feed result back → Loop until done
```

### Approval System (THREE STATES)
```
1. FIRST TIME → Always show preview, ask for approval
2. SET PREFERENCE → "Always auto-approve?" or "Always ask?"
   - Auto: agent runs immediately on future requests
   - Manual: always shows preview and asks
3. SAFETY OVERRIDE → If ANY form field is missing/unknown:
   → ALWAYS stop and ask user, regardless of preference
   → This is non-negotiable. Never auto-submit incomplete data.
```

---

## 8. Gmail Integration

### OAuth 2.0 Flow
1. User clicks "Connect Gmail" during onboarding
2. Frontend redirects to Google OAuth consent screen
3. Scopes requested: `gmail.send` (sensitive, not restricted)
4. Google redirects back with auth code
5. Backend exchanges code for access_token + refresh_token
6. Store both in `gmail_tokens` table (encrypted at rest via Supabase)
7. Set up `gmail.users.watch` for push notifications

### Sending Emails
```python
from google.oauth2.credentials import Credentials
from googleapiclient.discovery import build
import base64
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from email.mime.application import MIMEApplication

def send_email(user_id, to_email, subject, body, resume_bytes=None):
    tokens = get_gmail_tokens(user_id)  # from DB
    creds = Credentials(
        token=tokens.access_token,
        refresh_token=tokens.refresh_token,
        token_uri="https://oauth2.googleapis.com/token",
        client_id=GOOGLE_CLIENT_ID,
        client_secret=GOOGLE_CLIENT_SECRET,
    )
    service = build("gmail", "v1", credentials=creds)
    
    msg = MIMEMultipart()
    msg["to"] = to_email
    msg["subject"] = subject
    msg.attach(MIMEText(body, "plain"))
    
    if resume_bytes:
        attachment = MIMEApplication(resume_bytes, Name="resume.pdf")
        attachment["Content-Disposition"] = 'attachment; filename="resume.pdf"'
        msg.attach(attachment)
    
    raw = base64.urlsafe_b64encode(msg.as_bytes()).decode()
    result = service.users().messages().send(
        userId="me", body={"raw": raw}
    ).execute()
    return result["id"]  # Gmail message ID
```

### Push Notifications (Recruiter Reply Detection)
```
Gmail → Cloud Pub/Sub topic → Push subscription → POST /webhooks/gmail
```
Webhook handler:
1. Verify the Pub/Sub token
2. Extract emailAddress and historyId from payload
3. Look up user by email in gmail_tokens
4. Call `history.list(startHistoryId=stored_history_id)` to get new messages
5. Check if any new message is FROM a recruiter in our email_log
6. If yes: update email_log status → 'replied', increment recruiter response_count, recalculate rank_score, create notification
7. Update stored history_id

---

## 9. Browser Automation (Form Filler)

### Why Cloudflare Browser Run
Render free tier has 256MB RAM. Headless Chromium needs ~300MB minimum. Solution: run the browser remotely on Cloudflare's infrastructure (10 browser-minutes/day free, 3 concurrent sessions).

### Implementation
```python
from browser_use import Agent
from langchain_openai import ChatOpenAI

# Connect to Cloudflare Browser Run instead of local Playwright
browser = Browser(config=BrowserConfig(
    cdp_url="wss://your-cloudflare-browser-endpoint"
))

llm = ChatOpenAI(
    model="grok-4.1-fast",
    api_key=GROK_API_KEY,
    base_url="https://api.x.ai/v1"
)

agent = Agent(
    task=f"Go to {job_url} and fill out the application form with this information: {user_profile}. Upload the resume from {resume_url}.",
    llm=llm,
    browser=browser
)

result = await agent.run()
```

### Conservation Strategy (10 min/day is precious)
- Recruiter ranking reduces wasted agent runs (better recruiters = higher reply rate = fewer emails needed)
- Form filler is opt-in, not default — direct link is always offered first
- Track browser-minutes used daily, warn user when approaching limit
- Queue form-fill requests and process them in order

---

## 10. Recruiter Ranking Algorithm

```sql
-- Recalculate rank_score for a single recruiter
UPDATE recruiters SET
  rank_score = (response_count * 10)
    * CASE
        WHEN last_response_at > NOW() - INTERVAL '7 days' THEN 1.0
        WHEN last_response_at > NOW() - INTERVAL '30 days' THEN 0.7
        ELSE 0.3
      END
    - (bounce_count * 5)
WHERE id = :recruiter_id;

-- Get ranked recruiters for display
SELECT id, name, email, company, rank_score, response_count
FROM recruiters
WHERE is_valid = true
ORDER BY rank_score DESC
LIMIT 50 OFFSET :offset;
```

This is collaborative filtering: User A's successful interactions improve the rankings for User B. Over time the system learns which recruiters actually engage.

---

## 11. Notification System

```
Recruiter sends reply email
  → Gmail detects new message
  → Cloud Pub/Sub fires webhook to POST /webhooks/gmail
  → Backend:
      1. Verify Pub/Sub token
      2. Get history since last historyId
      3. Match sender against email_log (is this a recruiter we emailed?)
      4. If match:
         - Update email_log.status = 'replied'
         - Update email_log.replied_at = now()
         - Increment recruiters.response_count
         - Recalculate recruiters.rank_score
         - INSERT INTO notifications (type='recruiter_reply', ...)
      5. Update gmail_tokens.history_id
  → Frontend polls /notifications or uses Supabase Realtime
  → User sees notification with reply preview + "View in Gmail ↗" link
```

---

## 12. Cost & Scaling Reference

### Current Stack Cost: $0/month

| Service | Free Tier Limit | Bottleneck At |
|---------|----------------|---------------|
| Vercel | 100GB bandwidth | ~50K monthly visits |
| Render | 750 hrs, 256MB RAM | Cold starts after 15min idle |
| Supabase | 500MB DB, 1GB storage | ~5K users with resumes |
| Grok API | $150/mo credits | ~15,000 active users |
| Gmail API | 500 emails/day per user | Per-user, not platform |
| Cloudflare Browser | 10 min/day | ~20 form fills/day total |
| Cloud Pub/Sub | 10GB/mo free | ~100K notifications/mo |
| Jooble API | Free tier | Rate limits apply |
| cron-job.org | Unlimited free | 1-min minimum interval |

### Scaling Projections
| Users | Grok Cost | First Paid Service | Total |
|-------|-----------|-------------------|-------|
| 100 | ~$1/mo | None | $0 |
| 1,000 | ~$10/mo | None (within credits) | $0 |
| 5,000 | ~$50/mo | None (within credits) | $0 |
| 10,000 | ~$100/mo | None (within credits) | $0 |
| 15,000+ | ~$150+/mo | Grok (exceeds credits) | ~$0.01/user |
| 50,000+ | ~$500/mo | Render paid ($7), Supabase Pro ($25) | ~$0.01/user |

### Cost Optimization Decisions Made
1. **Grok 4.1 fast** over GPT-4 — 10x cheaper, same tool-calling quality
2. **Gmail API** over Brevo/SendGrid — $0, sends from user's own account
3. **Cloudflare Browser Run** over local Playwright — avoids Render RAM limit
4. **Supabase** over separate DB + auth + storage — one free service replaces three
5. **cron-job.org** over Render cron — Render free tier doesn't support cron
6. **Recruiter ranking** — reduces agent calls by surfacing responsive recruiters first
7. **Narrow agent scope** — only 2 tools means fewer tokens per agent run

---

## 13. Skills to Use at Each Phase

Load the right skill before starting each phase. Multiple skills can apply to one phase.

### Phase 1: Project Setup
```
Skills: agent-skills:spec-driven-development
        agent-skills:planning-and-task-breakdown
        agent-skills:context-engineering
```
- Initialize React project with Vite + Tailwind
- Initialize FastAPI project with proper structure
- Set up environment variables, .gitignore, project structure
- Configure ESLint, Prettier for frontend
- Configure Ruff, mypy for backend

### Phase 2: Database
```
Skills: agent-skills:api-and-interface-design
        agent-skills:security-and-hardening
```
- Run all SQL from Section 4 in Supabase SQL editor
- Set up Row Level Security (RLS) policies
- Create Supabase client config for frontend

### Phase 3: Auth & Onboarding
```
Skills: agent-skills:frontend-ui-engineering
        agent-skills:security-and-hardening
        agent-skills:incremental-implementation
        anthropic-skills:frontend-design
```
- Supabase Auth with Google OAuth
- 3-step onboarding flow with proper validation
- Route guards (unauthenticated → login, no onboarding → onboarding)
- Gmail OAuth integration during onboarding
- Resume upload to Supabase Storage

**UI reference**: Research modern onboarding flows from apps like Linear, Notion, Vercel for clean, step-by-step patterns. The onboarding must feel polished — it's the first thing users see.

### Phase 4: Feature 1 — Jobs
```
Skills: agent-skills:frontend-ui-engineering
        agent-skills:api-and-interface-design
        agent-skills:incremental-implementation
        anthropic-skills:frontend-design
```
- Jooble API integration (backend)
- Job listing page with search/filter
- Job detail page with apply options
- Application tracking

**UI reference**: Research job boards like Wellfound (AngelList), Otta, Simplify for card-based job listing patterns. Clean, scannable cards with company logo, title, location, posted date.

### Phase 5: Feature 2 — Recruiters
```
Skills: agent-skills:frontend-ui-engineering
        agent-skills:api-and-interface-design
        anthropic-skills:frontend-design
```
- Recruiter list endpoint with pagination and ranking
- Recruiter list page with copy-email action
- Email trigger button (UI only — agent not built yet, show "coming soon" or queue)

**UI reference**: Research CRM-style contact lists. Clean table or card view with name, company, email, response rate badge.

### Phase 6: Agent Core
```
Skills: agent-skills:api-and-interface-design
        agent-skills:security-and-hardening
        agent-skills:test-driven-development
        agent-skills:observability-and-instrumentation
```
- Grok API client setup (OpenAI SDK with custom base_url)
- Tool registration framework
- ReAct loop implementation
- Agent run tracking (agent_runs + tool_calls tables)
- Error handling and retry logic

### Phase 7: Gmail Sender Tool
```
Skills: agent-skills:test-driven-development
        agent-skills:security-and-hardening
```
- Gmail API client with token refresh
- MIME message builder with resume attachment
- Template variable replacement
- Daily send limit enforcement
- Integration with agent framework

### Phase 8: Form Filler Tool
```
Skills: agent-skills:test-driven-development
        agent-skills:security-and-hardening
```
- browser-use library integration
- Cloudflare Browser Run connection
- Form field extraction and filling
- Resume upload handling
- Missing field detection (triggers safety override)
- Browser-minute tracking and conservation

### Phase 9: Approval System
```
Skills: agent-skills:frontend-ui-engineering
        agent-skills:api-and-interface-design
```
- Approval modal component (shows email preview or form preview)
- Three-state logic: first-time → preference set → safety override
- Preference storage in user_settings
- Real-time status updates during agent execution

### Phase 10: Notifications
```
Skills: agent-skills:security-and-hardening
        agent-skills:observability-and-instrumentation
```
- Google Cloud Pub/Sub topic + push subscription setup
- Webhook endpoint with token verification
- Gmail history sync logic
- Reply matching against email_log
- Notification creation and delivery
- gmail.users.watch renewal (expires every 7 days — use cron-job.org)

### Phase 11: Recruiter Ranking
```
Skills: agent-skills:performance-optimization
```
- Rank score calculation (response_count × recency_weight − bounce_penalty)
- Trigger recalculation on reply detection
- Sorted query for recruiter list
- Display rank indicators in UI

### Phase 12: Dashboard
```
Skills: agent-skills:frontend-ui-engineering
        anthropic-skills:frontend-design
        dataviz (if charts are added)
```
- Stats cards (emails sent, replies, applications, response rate)
- Email log tab with status badges and filters
- Applications tab with method and status
- Notifications tab with reply previews
- Responsive layout

**UI reference**: Research dashboards from Resend (email analytics), PostHog, or Vercel analytics for clean stat cards and table patterns.

### Phase 13: Production Hardening
```
Skills: agent-skills:security-and-hardening
        agent-skills:performance-optimization
        agent-skills:observability-and-instrumentation
        agent-skills:shipping-and-launch
        agent-skills:constraint-driven-development
```
- Error boundaries in React
- Global error handler in FastAPI
- Rate limiting on all endpoints
- Input validation (Pydantic models for every endpoint)
- CORS configuration
- Environment variable validation at startup
- Logging (structured JSON logs)
- Health check endpoint
- Graceful degradation (agent down → manual options still work)

### Phase 14: Deployment
```
Skills: agent-skills:ci-cd-and-automation
        agent-skills:shipping-and-launch
```
- Vercel deployment for frontend
- Render deployment for backend
- Environment variables in both platforms
- Domain setup (if custom domain)
- SSL verification
- Smoke test all features end to end

### Phase 15: Documentation & Learning Guide
```
Skills: mattpocock-skills:teach
        agent-skills:documentation-and-adrs
```
- Generate `/docs/learn/` folder (see Section 16)
- Project walkthrough by feature
- Architecture deep-dive
- Interview preparation Q&A
- Cost and scaling analysis

---

## 14. Code Review Graph — Project State Tracker

Before resuming work or at the end of any build session, generate the project state graph. This gives any agent (or human) an instant understanding of where the project stands.

### How to Generate the Graph

Create or update the file `PROJECT_STATE.md` in the project root with this structure:

```markdown
# Job Helper — Project State Graph
Generated: [timestamp]

## Phase Completion
- [x] Phase 1: Project Setup           ████████████ 100%
- [x] Phase 2: Database Schema          ████████████ 100%
- [ ] Phase 3: Auth & Onboarding        ████████░░░░  67%  ← CURRENT
- [ ] Phase 4: Feature 1 — Jobs         ░░░░░░░░░░░░   0%
- [ ] Phase 5: Feature 2 — Recruiters   ░░░░░░░░░░░░   0%
...

## File Tree (what exists)
frontend/
  src/
    components/
      OnboardingStep1.jsx  ✅ done
      OnboardingStep2.jsx  ✅ done  
      OnboardingStep3.jsx  🔧 in progress
    pages/
      Login.jsx            ✅ done
      Onboarding.jsx       ✅ done
      Home.jsx             ⬜ not started
backend/
  app/
    main.py                ✅ done
    routers/
      auth.py              ✅ done
      onboarding.py        🔧 in progress
      jobs.py              ⬜ not started

## API Endpoints Status
✅ POST /auth/callback
✅ GET  /auth/me
✅ POST /onboarding/role
🔧 POST /onboarding/gmail       ← blocked: needs Google Cloud project
⬜ POST /onboarding/resume
...

## Blockers & Decisions Needed
1. [BLOCKER] Need Google Cloud project credentials for Gmail OAuth
2. [DECISION] Jooble API key — user needs to register

## Token/Cost Estimate This Session
- Lines of code written: ~450
- Estimated tokens used: ~25K
- Remaining work estimate: ~8 more sessions
```

### When to Update
- **Start of session**: Read PROJECT_STATE.md first. If it doesn't exist, create it.
- **End of session**: Update all sections to reflect current state.
- **After completing a phase**: Mark it complete, update percentages.
- **When hitting a blocker**: Add to Blockers section immediately.

### Why This Matters
- Any new agent session can read this file and know exactly where to pick up
- No wasted tokens re-exploring what's already built
- Clear visibility into what's blocked vs. what can proceed
- Tracks the velocity of the build across sessions

---

## 15. Project Structure

```
job-helper/
├── agent.md                          # THIS FILE — the build guide
├── PROJECT_STATE.md                  # Code Review Graph (auto-generated)
├── frontend/
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── .env                          # VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY
│   ├── public/
│   └── src/
│       ├── main.jsx
│       ├── App.jsx                   # Router + route guards
│       ├── lib/
│       │   ├── supabase.js           # Supabase client
│       │   └── api.js                # Axios instance with auth headers
│       ├── hooks/
│       │   ├── useAuth.js
│       │   ├── useJobs.js
│       │   ├── useRecruiters.js
│       │   └── useNotifications.js
│       ├── components/
│       │   ├── layout/
│       │   │   ├── Navbar.jsx
│       │   │   ├── Sidebar.jsx
│       │   │   └── PageLayout.jsx
│       │   ├── onboarding/
│       │   │   ├── RoleStep.jsx
│       │   │   ├── GmailStep.jsx
│       │   │   └── ResumeStep.jsx
│       │   ├── jobs/
│       │   │   ├── JobCard.jsx
│       │   │   ├── JobList.jsx
│       │   │   └── ApplyModal.jsx
│       │   ├── recruiters/
│       │   │   ├── RecruiterCard.jsx
│       │   │   ├── RecruiterList.jsx
│       │   │   └── EmailModal.jsx
│       │   ├── dashboard/
│       │   │   ├── StatCards.jsx
│       │   │   ├── EmailLogTab.jsx
│       │   │   ├── ApplicationsTab.jsx
│       │   │   └── NotificationsTab.jsx
│       │   ├── agent/
│       │   │   ├── ApprovalModal.jsx
│       │   │   ├── AgentStatus.jsx
│       │   │   └── MissingFieldsModal.jsx
│       │   └── ui/                   # Shared UI primitives
│       │       ├── Button.jsx
│       │       ├── Card.jsx
│       │       ├── Badge.jsx
│       │       ├── Modal.jsx
│       │       ├── Table.jsx
│       │       └── Input.jsx
│       └── pages/
│           ├── Landing.jsx
│           ├── Login.jsx
│           ├── Onboarding.jsx
│           ├── Home.jsx
│           ├── Jobs.jsx
│           ├── JobDetail.jsx
│           ├── Recruiters.jsx
│           ├── Dashboard.jsx
│           └── Settings.jsx
├── backend/
│   ├── requirements.txt
│   ├── .env                          # All API keys and secrets
│   ├── app/
│   │   ├── main.py                   # FastAPI app + CORS + startup
│   │   ├── config.py                 # Settings from env vars
│   │   ├── database.py               # SQLAlchemy engine + session
│   │   ├── models/                   # SQLAlchemy ORM models
│   │   │   ├── user_settings.py
│   │   │   ├── gmail_tokens.py
│   │   │   ├── recruiter.py
│   │   │   ├── job.py
│   │   │   ├── email_log.py
│   │   │   ├── application.py
│   │   │   ├── agent_run.py
│   │   │   ├── tool_call.py
│   │   │   └── notification.py
│   │   ├── schemas/                  # Pydantic request/response models
│   │   │   ├── auth.py
│   │   │   ├── jobs.py
│   │   │   ├── recruiters.py
│   │   │   ├── agent.py
│   │   │   ├── notifications.py
│   │   │   └── dashboard.py
│   │   ├── routers/                  # FastAPI routers
│   │   │   ├── auth.py
│   │   │   ├── onboarding.py
│   │   │   ├── jobs.py
│   │   │   ├── recruiters.py
│   │   │   ├── agent.py
│   │   │   ├── notifications.py
│   │   │   ├── dashboard.py
│   │   │   ├── settings.py
│   │   │   └── webhooks.py
│   │   ├── services/                 # Business logic
│   │   │   ├── jooble.py             # Jooble API client
│   │   │   ├── gmail.py              # Gmail API client (send + watch)
│   │   │   ├── ranking.py            # Recruiter ranking calculations
│   │   │   └── notification.py       # Create + deliver notifications
│   │   ├── agent/                    # AI agent (narrow scope)
│   │   │   ├── core.py               # Grok client + ReAct loop
│   │   │   ├── tools/
│   │   │   │   ├── gmail_sender.py   # Tool 1: send email
│   │   │   │   └── form_filler.py    # Tool 2: fill application form
│   │   │   ├── approval.py           # 3-state approval logic
│   │   │   └── prompts.py            # System prompts for agent
│   │   └── middleware/
│   │       ├── auth.py               # JWT verification
│   │       └── rate_limit.py         # Rate limiting
│   └── tests/
│       ├── test_jobs.py
│       ├── test_agent.py
│       └── test_gmail.py
└── docs/
    └── learn/                        # Generated in Phase 15
        ├── 00-project-overview.md
        ├── 01-architecture-deep-dive.md
        ├── 02-feature-1-explained.md
        ├── 03-feature-2-explained.md
        ├── 04-feature-3-explained.md
        ├── 05-agent-internals.md
        ├── 06-database-design.md
        ├── 07-auth-and-security.md
        ├── 08-cost-and-scaling.md
        ├── 09-interview-qa.md
        └── 10-troubleshooting.md
```

---

## 16. Learning Guide Specification (Phase 15)

After the project is built, generate the `/docs/learn/` folder. Use the **teach** skill or equivalent to create comprehensive documentation that serves TWO purposes:
1. **Understand the project** — so the owner can explain every piece
2. **Interview preparation** — so the owner can answer any technical question

### Files to Generate

**00-project-overview.md** — What is Job Helper, what problem it solves, who benefits, the 3 features in plain English, the tech stack and why each piece was chosen.

**01-architecture-deep-dive.md** — The 4-layer architecture explained. How data flows from user click to database update. How the agent fits in. Why the agent scope is narrow. Request lifecycle for each feature. Include ASCII diagrams.

**02-feature-1-explained.md** — Feature 1 end to end: how jobs are fetched (Jooble), how they're displayed, the two application paths, how the agent fills forms (browser-use → Cloudflare), how emails are sent for job postings with recruiter emails. Every file involved, every function called.

**03-feature-2-explained.md** — Feature 2 end to end: the recruiter dataset, how ranking works, how the agent sends personalized emails, the template system, manual vs. automated flow. Every file involved.

**04-feature-3-explained.md** — Feature 3 end to end: how Gmail push notifications work (Cloud Pub/Sub), how replies are detected and matched, how notifications are created and displayed, how recruiter rankings update. Every file involved.

**05-agent-internals.md** — How the AI agent works: Grok API setup, OpenAI SDK compatibility, the ReAct loop (Think → Act → Observe), tool definitions, how tool calls are executed, the approval system, error handling, retry logic, token usage. Code walkthrough of core.py.

**06-database-design.md** — Every table explained: why it exists, what each column does, relationships between tables, indexes and why they exist, common queries (get ranked recruiters, get user's email log, etc.). Include ER diagram in ASCII.

**07-auth-and-security.md** — Supabase Auth flow, Google OAuth for Gmail, JWT handling, Row Level Security policies, CORS config, rate limiting, input validation, how tokens are stored securely, the approval system as a security measure.

**08-cost-and-scaling.md** — Current cost breakdown ($0). Why each service was chosen over paid alternatives. What breaks first at scale (Cloudflare 10 min/day, Render RAM, Supabase storage). Scaling roadmap: what to upgrade at 1K, 5K, 10K, 50K users. Cost per user at each tier. Token optimization: why Grok 4.1 fast, how narrow agent scope saves tokens.

**09-interview-qa.md** — 50+ questions and answers covering:
- **Architecture**: "Walk me through the system architecture." "Why FastAPI over Django/Express?" "How does the agent communicate with the backend?" "What's the ReAct pattern?"
- **Technical decisions**: "Why Grok over GPT-4?" "Why Cloudflare Browser Run?" "Why not Selenium?" "How do you handle Gmail rate limits?" "Why Supabase over Firebase?"
- **Scaling**: "What happens at 10,000 users?" "What's your biggest bottleneck?" "How would you add caching?" "What would you change for enterprise?"
- **Security**: "How do you store OAuth tokens?" "What prevents email abuse?" "How does the approval system work?" "What if the agent sends wrong data?"
- **Cost**: "What's the cost per user?" "How did you optimize for zero cost?" "What breaks first when scaling?"
- **Problem-solving**: "How would you debug a failed agent run?" "What's your fallback if Grok API is down?" "How do you handle bounced emails?" "What if a recruiter marks emails as spam?"
- **Design**: "Why collaborative filtering for ranking?" "Why only two agent tools?" "How does the onboarding flow work?" "What data does the dashboard show?"
- **Non-technical**: "What problem does this solve?" "Who's the target user?" "What's the competitive advantage?" "How is this different from LinkedIn Easy Apply?"

**10-troubleshooting.md** — Common issues and fixes: Render cold starts, Gmail token refresh failures, Cloudflare browser timeout, Pub/Sub webhook verification failures, Supabase RLS blocking queries, agent stuck in loop, missing form fields. Each with cause, diagnosis, and fix.

---

## 17. Environment Variables

### Frontend (.env)
```
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...
VITE_API_URL=https://job-helper-api.onrender.com
VITE_GOOGLE_CLIENT_ID=xxxx.apps.googleusercontent.com
```

### Backend (.env)
```
SUPABASE_URL=https://xxxx.supabase.co
SUPABASE_SERVICE_KEY=eyJ...  # Service role key (not anon)
DATABASE_URL=postgresql://...  # Supabase direct connection string

GOOGLE_CLIENT_ID=xxxx.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-xxx
GOOGLE_REDIRECT_URI=https://job-helper-api.onrender.com/auth/google/callback
PUBSUB_VERIFICATION_TOKEN=random-secret-string

GROK_API_KEY=xai-xxx
JOOBLE_API_KEY=xxx

FRONTEND_URL=https://job-helper.vercel.app
ALLOWED_ORIGINS=https://job-helper.vercel.app

# Cloudflare Browser Run
CLOUDFLARE_BROWSER_WSS=wss://xxx
```

---

## 18. Critical Rules for Any Agent Building This

1. **Never auto-submit** incomplete form data. The safety override is non-negotiable.
2. **Never send emails** without user approval on first use. Even with auto-approve, the first email always asks.
3. **Never store raw passwords** or unencrypted tokens. Use Supabase's built-in encryption.
4. **Always validate** every API input with Pydantic models. No raw request body parsing.
5. **Always track** every agent action in agent_runs and tool_calls. Full audit trail.
6. **Always check** daily email limits before sending. 500/day for personal Gmail.
7. **Always handle** token refresh for Gmail. Access tokens expire in 1 hour.
8. **Always renew** gmail.users.watch before it expires (7 days). Use cron-job.org.
9. **Test each feature manually** before moving to the next phase. Don't stack untested code.
10. **Keep the agent narrow**. If you're tempted to add a third tool, don't. The agent does emails and forms. Period.
11. **Frontend UI must be polished**. This is a portfolio project. Use skills like `anthropic-skills:frontend-design` and `agent-skills:frontend-ui-engineering`. Research real AI applications for reference at each UI phase.
12. **Update PROJECT_STATE.md** at the start and end of every session.

---

## 19. Getting Started (Phase 1 Commands)

```bash
# Frontend
npm create vite@latest frontend -- --template react
cd frontend
npm install tailwindcss @tailwindcss/vite axios @supabase/supabase-js react-router-dom
npx tailwindcss init

# Backend
mkdir backend && cd backend
python -m venv venv
source venv/bin/activate
pip install fastapi uvicorn sqlalchemy asyncpg python-dotenv pydantic
pip install google-auth google-auth-oauthlib google-api-python-client
pip install openai browser-use playwright
pip install --break-system-packages -r requirements.txt  # on Render

# Playwright browsers (for local dev only — Cloudflare handles prod)
playwright install chromium
```

Then follow Phase 1 in Section 13 and load the appropriate skills.
