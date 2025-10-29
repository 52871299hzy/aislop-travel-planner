# AI Travel Planner – Implementation Plan

## 1. Product Vision
Deliver a web-based AI copilot that transforms rough travel ideas into actionable itineraries with budgeting insights and ongoing assistance, powered by natural language and voice interactions.

## 2. Architecture Overview
- **Client (Next.js 14 + React, TypeScript)**
  - App Router with server components for SEO-critical pages.
  - UI framework: Tailwind CSS + Headless UI for accessibility.
  - State management: React Query for server state, Zustand for client-side UI state.
  - Voice interface: Web Speech API wrapper for capture (fallback) and integration with backend transcription service.
  - Mapping: Gaode Maps JS SDK embedded via custom `MapCanvas` component.
- **Backend (Next.js API routes + Supabase Functions)**
  - Authentication & session via Supabase Auth (email/password + OTP). Social OAuth queued for future.
  - Database: Supabase Postgres (schemas aligned with requirements doc).
  - Realtime: Supabase channel subscriptions for itinerary/budget updates.
  - AI Orchestration: Edge-friendly server route calling Aliyun Bailian LLM with guardrails and prompt templates.
  - Speech recognition service: Server-side proxy to iFlytek REST API to secure credentials.
  - Expense logging webhook pipeline storing structured entries.
- **External Integrations**
  - Aliyun Bailian LLM for itinerary + budget generation.
  - iFlytek speech-to-text (primary) with Google Speech-to-Text backup toggle.
  - Gaode Maps for geocoding, routing, and map tiles.
  - Optional email service (Resend) for trip summaries.
- **Deployment**
  - Frontend/Backend hosted on Vercel (leveraging Next.js serverless functions).
  - Supabase managed services for DB, auth, storage.
  - Secrets managed via Vercel environment variables and Supabase vault.

## 3. Development Milestones
### Milestone 0 – Project Setup (Week 1)
- Initialize monorepo (Next.js + Supabase migrations).
- Configure TypeScript, ESLint, Prettier, Husky pre-commit hooks.
- Set up Tailwind theme tokens and internationalization (i18next).
- Establish environment management (.env, secret rotation plan).

### Milestone 1 – Core Intake & LLM Flow (Weeks 2–3)
- Build trip creation form + voice recorder component.
- Implement transcription API proxy (iFlytek) and fallback.
- Create prompt templates + guardrails for itinerary generation.
- Persist trips, itinerary days/items in Supabase.
- Render generated itinerary in timeline + map view.

### Milestone 2 – Budgeting & Expense Tracking (Weeks 4–5)
- Extend LLM output parsing for cost breakdown.
- Develop budget dashboard with category visualizations (Charts.js).
- Implement expense logging (voice/text) + Supabase functions for aggregation.
- Add variance alerts and notifications module.

### Milestone 3 – User Accounts & Sync (Weeks 6–7)
- Complete auth flows (sign up/in, password reset, profile edit).
- Implement real-time sync via Supabase channels.
- Add itinerary versioning and duplication logic.
- Introduce multi-language UI switcher (EN/中文).

### Milestone 4 – Polishing & Beta Launch (Weeks 8–9)
- Conduct usability testing, integrate feedback.
- Harden error handling, add offline-friendly caching (service worker basic).
- Integrate analytics (PostHog) and logging (Sentry).
- Prepare deployment pipeline, staging environment, smoke tests.

## 4. Workstreams & Key Tasks
- **Frontend**: layout, voice UI, map components, itinerary timeline, budget charts, notifications.
- **Backend/API**: auth integration, prompt orchestration, expense ingestion, notifications scheduler.
- **Data & Storage**: migrations, Supabase RLS policies, data validation.
- **AI Ops**: prompt engineering, evaluation scripts, safety filters, caching strategy.
- **DevOps**: CI/CD (GitHub Actions), environment promotion, observability setup.

## 5. Detailed Technology Choices
| Area | Technology | Notes |
| --- | --- | --- |
| Framework | Next.js 14 (App Router) | Supports SSR/ISR and edge functions |
| Language | TypeScript end-to-end | Type safety across stack |
| Styling | Tailwind CSS + Radix UI | Rapid prototyping, accessible components |
| State | React Query + Zustand | Server data vs. local UI separation |
| Backend | Next.js API Routes + Supabase Edge Functions | Hybrid for low-latency operations |
| Database | Supabase Postgres | Built-in auth, row level security |
| Auth | Supabase Auth | Email/password + magic link |
| Speech | iFlytek Open Platform | Mandarin focus, fallback to Google STT |
| LLM | Aliyun Bailian (qwen-plus tier) | Ensure itinerary quality |
| Mapping | Gaode Maps JS SDK | Rich POI data for China/Asia trips |
| Monitoring | Sentry + Supabase logs | Error tracking |
| Analytics | PostHog | User behavior insights |

## 6. Data Flow (Happy Path)
1. User signs in via Supabase, receives session token.
2. User records voice request → frontend captures audio blob.
3. Audio blob uploaded to backend route → proxied to iFlytek → transcription returned.
4. Structured trip payload constructed (entities parsed client + server).
5. Backend composes prompt and calls Aliyun Bailian LLM.
6. LLM response validated, parsed into itinerary/budget schema.
7. Data stored in Supabase; realtime channel emits updates.
8. Frontend React Query invalidates cache, renders map + timeline.
9. User logs expenses via voice/text; updates persist and reflect in dashboard.

## 7. Testing & QA Strategy
- **Unit Tests**: Vitest for shared utilities, prompt parsers, data mappers.
- **Integration Tests**: Playwright for critical user journeys (trip creation, itinerary view, expense logging).
- **Contract Tests**: Mocked responses for Aliyun Bailian and iFlytek APIs to ensure schema compliance.
- **Load Testing**: k6 scripts for AI orchestration endpoints.
- **Monitoring**: Automated alerting for latency >5s or error rates >1%.

## 8. CI/CD Pipeline
- GitHub Actions workflows:
  - `lint-test`: run ESLint, TypeScript, Vitest on PR.
  - `e2e`: Playwright against preview environment.
  - `deploy`: Promote to Vercel staging on main branch merge; manual approval to production.
- Database migrations managed via Supabase CLI; migrations run in CI using shadow database.

## 9. Risks & Mitigation
| Risk | Impact | Mitigation |
| --- | --- | --- |
| LLM latency or hallucinations | Poor UX, inaccurate info | Response validation, disclaimers, caching templates |
| Speech recognition accuracy | Misinterpreted trips | Confirmation screen, allow quick edits, fallback to text |
| API credential leakage | Security breach | Server-side proxies, vault storage, rotate keys |
| Map provider restrictions | Broken maps | Abstract map API, support swapping providers |
| Regulatory compliance | Legal risk | Privacy policy, data residency audit, logging consent |

## 10. Resource & Timeline Estimate
- **Team**: 1 full-stack lead, 1 frontend engineer, 1 backend engineer, 1 UX designer, 1 QA/automation.
- **Duration**: ~9 weeks to Beta as per milestones, plus 2 weeks buffer for polish & launch prep.

## 11. Next Steps
1. Approve plan and finalize provider contracts (iFlytek, Aliyun Bailian, Gaode).
2. Set up repository, CI pipeline, and Supabase project.
3. Conduct design sprint for core screens (dashboard, itinerary view, expense tracker).
4. Begin Milestone 0 tasks with daily stand-ups and weekly demos.
