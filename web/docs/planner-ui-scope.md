# Planner Experience Scope

## Objectives
- Provide a dedicated `/plan` workspace where users can draft, iterate, and save AI-generated itineraries.
- Support both lightweight prompt-based planning and structured refinements without leaving the page.
- Keep marketing landing content untouched while offering a clear call-to-action into the planner.

## Page Layout
- **Header strip**: persistent site navigation with a primary "Launch Planner" action.
- **Main workspace grid** (2 columns on desktop, stacked on mobile):
  - **Request composer (left)**
    - Natural language textarea with character count and language selector.
    - Quick-pick prompt templates for common scenarios.
    - Optional structured fields toggle (budget, travelers, dates) for future expansion.
    - Submission controls: generate, reset, and optional voice input placeholder.
  - **Itinerary canvas (right)**
    - Skeleton/loading states that mirror timeline layout.
    - Summary header with title, traveler blurb, provider chips, budget info.
    - Day timeline cards with time-of-day items and location badges.
    - Raw JSON toggle for debugging plus a "Save itinerary" placeholder CTA.
- **Utility footer**: share credibility copy and a link back to marketing sections.

## Component Breakdown
- `PlannerPageShell` – orchestrates layout, responsive grid, and page-level metadata.
- `PlannerComposer` – prompt form, language toggle, sample chips, submit/reset handlers.
- `PlannerResults` – presentation layer for itinerary response, handles loading/error/empty states.
- `PlannerHistoryPlaceholder` – lightweight module encouraging account creation (non-functional for now).
- Shared types derive from `TripIntakeDemo` and `lib/schemas/trip.ts` to avoid divergence.

## Interaction Flow
1. User lands on `/plan` from marketing nav CTA.
2. Composer pre-populates with the most popular sample prompt; user edits or chooses another template.
3. On submit, composer calls `/api/itinerary` and surfaces optimistic loading states.
4. Once the itinerary returns, results render days/items; user can toggle raw JSON and copy highlights.
5. If an error occurs, message appears inline with retry guidance.

## Future Enhancements (documented placeholders only)
- Voice capture modal + transcription preview.
- Persisting itineraries to Supabase and surfacing them in a sidebar history list.
- Map preview panel with POI pins.
- Export/share actions (PDF, email).

## Technical Notes
- Reuse existing fetch logic and result rendering from `TripIntakeDemo`, abstracting shared types to `planner-types.ts` if needed.
- Keep client component boundaries tight; API interaction stays client-side for now.
- Tailwind utility classes should remain consistent with design language set on marketing site.
- Add route metadata via Next.js App Router `metadata` export for SEO.
