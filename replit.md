# Mood Tracker Application

## Overview

A daily mood tracking web application that allows users to record and reflect on their daily emotional states. The application provides a simple, beautiful interface for logging mood descriptions on a day-by-day basis. Built as a full-stack TypeScript application with a React frontend and Express backend, it emphasizes minimalism and ease of use for personal reflection and mood journaling.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework & Build System**
- React 18 with TypeScript for type-safe component development
- Vite as the build tool and development server, chosen for fast HMR and optimized production builds
- Wouter for lightweight client-side routing (single home route pattern)

**UI Component System**
- Shadcn/ui component library built on Radix UI primitives
- "New York" style variant with neutral base color
- Tailwind CSS v4 for utility-first styling with CSS variables for theming
- Custom fonts: Lora for serif text, Outfit for sans-serif elements

**State Management**
- TanStack Query (React Query) for server state management and API caching
- Custom query client configuration with disabled auto-refetching to reduce unnecessary network calls
- React Hook Form with Zod resolvers for form validation

**Date Navigation**
- Date-based navigation system allowing users to browse historical mood entries
- Date range enforcement (November 1, 2025 to present day)
- Format: "yyyy-MM-dd" for API consistency

### Backend Architecture

**Server Framework**
- Express.js with TypeScript for the REST API
- HTTP server for standard request/response handling
- Custom logging middleware that tracks request timing and formats logs with timestamps

**API Design**
- RESTful endpoints following resource-based URL patterns:
  - `GET /api/mood/:date` - Retrieve mood entry for specific date
  - `POST /api/mood` - Create or update mood entry
- Input validation using Zod schemas shared between client and server
- Standardized error responses with appropriate HTTP status codes (400, 404, 500)

**Build Strategy**
- Separate client and server build processes
- esbuild for server bundling with selective dependency externalization
- Allowlist approach for bundling specific dependencies to reduce cold start times
- Static file serving for production SPA deployment

### Data Storage

**Database**
- PostgreSQL as the primary database (via Neon serverless)
- Drizzle ORM for type-safe database operations and migrations
- Schema-first approach with TypeScript types inferred from database schema

**Schema Design**
- `users` table: Basic user authentication structure (id, username, password)
- `moods` table: Daily mood tracking (id, date, moodDescription)
- Unique constraint on date field to enforce one mood entry per day
- UUID primary keys using PostgreSQL's `gen_random_uuid()`

**Data Access Layer**
- Storage interface pattern (`IStorage`) for dependency injection and testability
- `DbStorage` implementation using Drizzle ORM
- CRUD operations: getMoodByDate, createMood, updateMood, deleteMood
- Upsert pattern: API checks for existing mood before deciding to create or update

### External Dependencies

**Database Services**
- Neon Serverless PostgreSQL for managed database hosting
- Connection via `DATABASE_URL` environment variable
- Drizzle Kit for schema migrations (`db:push` command)

**UI Framework Dependencies**
- Radix UI primitives for accessible, unstyled component foundations
- Lucide React for consistent iconography
- date-fns for date formatting and manipulation
- class-variance-authority and clsx for dynamic className composition

**Development Tools**
- Replit-specific plugins for development experience:
  - Vite plugin for runtime error modal overlay
  - Cartographer for code navigation (dev only)
  - Dev banner for development environment identification
- Custom meta images plugin for OpenGraph/Twitter card dynamic URL generation

**Form & Validation**
- Zod for runtime type validation and schema definition
- React Hook Form with Zod resolvers for form state management
- zod-validation-error for user-friendly error messages

**Type Safety**
- drizzle-zod for generating Zod schemas from Drizzle table definitions
- Shared schema definitions between client and server (`@shared/schema`)
- Path aliases for clean imports: `@/` (client), `@shared/` (shared), `@assets/` (assets)