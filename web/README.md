<div align="center">

# Atlas Travel AI – Web

Voice-native travel planning, budgeting, and live assistance delivered through a modern Next.js experience.

</div>

## ✨ Overview
- **Stack**: Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4
- **Purpose**: Provide an interactive marketing & onboarding surface for the Atlas AI travel planner platform.
- **Key UX pillars**: voice-first intake, itinerary timeline visualization, budget awareness, partner integrations.

## 📁 Project structure

```
web/
├── src/
│   ├── app/              # App Router entrypoints, layouts, metadata
│   └── components/       # Reusable UI building blocks and sections
├── public/               # Static assets (logos, icons, favicons)
├── package.json          # Scripts + dependencies
└── README.md             # This file
```

## 🚀 Getting started

1. **Install dependencies**

	```bash
	npm install
	```

2. **Create your environment file**
	- Duplicate `.env.example` → `.env.local`
	- Populate API keys for Aliyun Bailian, iFlytek, Supabase, and Gaode when backend hooks are implemented.

3. **Run in development**

	```bash
	npm run dev
	```

4. Visit [http://localhost:3000](http://localhost:3000) to explore the experience.

## 📦 Available scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Next.js dev server with hot reload |
| `npm run lint` | Run ESLint against the codebase |
| `npm run build` | Create an optimized production build |
| `npm run start` | Serve the production build |

## 🔐 Environment variables

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL (client SDK) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon key |
| `IFLYTEK_APP_ID` | Voice transcription credential (server use only) |
| `ALIYUN_BAILIAN_API_KEY` | LLM orchestration key |
| `NEXT_PUBLIC_GAODE_MAP_KEY` | Map SDK key for front-end rendering |

More integrations (PostHog, Sentry, etc.) can be added as the implementation progresses.

## 🧭 Roadmap alignment
- Landing page sections reflect the core product narrative.
- Components prepared for itinerary previews, voice assistant flows, and integration call-outs.
- CTA gathers early-access interest for beta partners.

## 🧪 Testing & quality
- ESLint is configured via `eslint.config.mjs`.
- Add Vitest / Playwright suites as soon as interactive flows are implemented.

## 📄 Licensing
Internal prototype – licensing to be defined before public release.
