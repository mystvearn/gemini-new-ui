# CLAUDE.md

## Project Overview

Patient admission and front desk management dashboard built with Next.js.

## Tech Stack

- **Framework**: Next.js 16 (App Router)
- **Language**: TypeScript 5.7
- **UI**: React 19, Radix UI primitives, Tailwind CSS 4
- **Styling**: tailwind-merge, class-variance-authority (CVA)
- **Forms**: react-hook-form + zod validation
- **Charts**: Recharts
- **Other**: date-fns, lucide-react icons, sonner toasts, cmdk command palette

## Project Structure

```
app/              → Next.js App Router pages and layouts
components/
  ui/             → Reusable UI primitives (shadcn/ui style)
  patient-admission/ → Feature components (dashboard, patient flow, appointments, etc.)
hooks/            → Custom React hooks
lib/              → Utilities, types, and mock data
styles/           → Global CSS
public/           → Static assets
```

## Commands

```bash
npm run dev       # Start dev server
npm run build     # Production build
npm run start     # Start production server
npm run lint      # Run ESLint
```

## Conventions

- Path alias: `@/*` maps to project root
- Components use Radix UI + CVA pattern (shadcn/ui style)
- Tailwind CSS 4 with PostCSS
- Mock data in `lib/mock-data.ts` and `mock-data.ts` (root)
