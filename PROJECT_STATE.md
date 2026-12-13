# Job Helper — Project State Graph
Generated: 2026-12-09

## Phase Completion
- [ ] Phase 1: Project Setup           ████████████ 100%  <- IN PROGRESS
- [ ] Phase 2: Database Schema          ░░░░░░░░░░░░   0%
- [ ] Phase 3: Auth & Onboarding        ░░░░░░░░░░░░   0%
- [ ] Phase 4: Feature 1 — Jobs         ░░░░░░░░░░░░   0%
- [ ] Phase 5: Feature 2 — Recruiters   ░░░░░░░░░░░░   0%
- [ ] Phase 6: Agent Core               ░░░░░░░░░░░░   0%
- [ ] Phase 7: Gmail Sender Tool        ░░░░░░░░░░░░   0%
- [ ] Phase 8: Form Filler Tool         ░░░░░░░░░░░░   0%
- [ ] Phase 9: Approval System          ░░░░░░░░░░░░   0%
- [ ] Phase 10: Notifications           ░░░░░░░░░░░░   0%
- [ ] Phase 11: Recruiter Ranking       ░░░░░░░░░░░░   0%
- [ ] Phase 12: Dashboard               ░░░░░░░░░░░░   0%
- [ ] Phase 13: Production Hardening    ░░░░░░░░░░░░   0%
- [ ] Phase 14: Deployment              ░░░░░░░░░░░░   0%
- [ ] Phase 15: Documentation           ░░░░░░░░░░░░   0%

## File Tree
```
frontend/
  src/
    main.jsx                 ✅ done
    App.jsx                  🔧 in progress (fork agent)
    index.css                ✅ done
    lib/
      supabase.js            🔧 in progress
      api.js                 🔧 in progress
    hooks/                   🔧 in progress
    components/              🔧 in progress
    pages/                   🔧 in progress
  vite.config.js             ✅ done
  .env.example               ✅ done
  package.json               ✅ done

backend/
  app/
    main.py                  🔧 in progress (fork agent)
    config.py                🔧 in progress
    database.py              🔧 in progress
    routers/                 🔧 in progress
    models/                  🔧 in progress
    schemas/                 🔧 in progress
    services/                🔧 in progress
    agent/                   🔧 in progress
    middleware/               🔧 in progress
  requirements.txt           🔧 in progress
  .env.example               🔧 in progress
```

## API Endpoints Status
⬜ POST /auth/callback
⬜ GET  /auth/me
⬜ POST /onboarding/role
⬜ POST /onboarding/gmail
⬜ POST /onboarding/resume
⬜ POST /onboarding/complete
⬜ GET  /jobs
⬜ GET  /jobs/{id}
⬜ POST /jobs/{id}/apply-link
⬜ POST /jobs/{id}/apply-agent
⬜ POST /jobs/{id}/email
⬜ GET  /recruiters
⬜ POST /recruiters/{id}/email
⬜ POST /agent/run
⬜ GET  /agent/run/{id}
⬜ POST /agent/run/{id}/approve
⬜ POST /agent/run/{id}/cancel
⬜ POST /agent/run/{id}/fields
⬜ GET  /notifications
⬜ POST /notifications/{id}/read
⬜ POST /webhooks/gmail
⬜ GET  /dashboard/stats
⬜ GET  /dashboard/emails
⬜ GET  /dashboard/applications
⬜ GET  /settings
⬜ PUT  /settings/approval
⬜ PUT  /settings/template
⬜ PUT  /settings/role
⬜ DELETE /settings/gmail
✅ GET  /health

## Blockers & Decisions Needed
1. [BLOCKER] Need Supabase project created (Phase 2)
2. [BLOCKER] Need Google Cloud project + OAuth credentials (Phase 3)
3. [BLOCKER] Need Jooble API key (Phase 4)

## External Services Status
- Supabase: ⬜ Not set up
- Google Cloud (OAuth): ⬜ Not set up
- Jooble API: ⬜ Not set up
- Grok API: ⬜ Not set up
- Cloudflare Browser Run: ⬜ Not set up (Phase 8)
- Cloud Pub/Sub: ⬜ Not set up (Phase 10)
- cron-job.org: ⬜ Not set up (Phase 10)
