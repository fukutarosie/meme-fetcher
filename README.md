# Mood Tracker with Meme Selection

A beautiful daily mood tracking web application with a cozy Ghibli-inspired aesthetic. Track your daily emotional states and browse memes that match your mood.

![Mood Tracker](https://img.shields.io/badge/React-18-blue) ![TypeScript](https://img.shields.io/badge/TypeScript-5-blue) ![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Neon-green)

## Live Demo

**[View Live App](https://daily-mood-view--jfs123.replit.app/)**

## Features

- **Single-Day Calendar View** - Focus on one day at a time with a beautiful full-page display
- **Daily Mood Tracking** - Record your mood with a simple 1-20 character description
- **Meme Selection** - Browse and save memes that match your current mood
- **Ghibli-Inspired Styling** - Soft afternoon colors, gentle animations, and cozy cottage vibes
- **PostgreSQL Persistence** - All data is securely stored in a database

## Tech Stack

**Frontend:**
- React 18 with TypeScript
- Vite for fast development and builds
- Tailwind CSS v4 for styling
- Shadcn/ui components (Radix UI primitives)
- TanStack Query for server state management
- Wouter for routing

**Backend:**
- Express.js with TypeScript
- PostgreSQL via Neon Serverless
- Drizzle ORM for database operations

## Local Installation

### Prerequisites

- Node.js 18+ 
- npm or yarn
- PostgreSQL database (or Neon account for serverless)

### Step 1: Clone the Repository

```bash
git clone https://github.com/fukutarosie/meme-fetcher.git
cd meme-fetcher
```

### Step 2: Install Dependencies

```bash
npm install
```

### Step 3: Set Up Environment Variables

Create a `.env` file in the root directory:

```env
# Database connection (PostgreSQL)
DATABASE_URL=postgresql://username:password@host:port/database

# API League key for meme fetching
API_LEAGUE_KEY=your_api_league_key_here

# Server port (optional, defaults to 5000)
PORT=5000
```

**Getting a Database URL:**
- **Neon (recommended):** Create a free account at [neon.tech](https://neon.tech), create a project, and copy the connection string
- **Local PostgreSQL:** Use your local PostgreSQL connection string

**Getting an API League Key:**
- Sign up at [API League](https://www.apileague.com/) to get a free API key for meme fetching

### Step 4: Set Up the Database

Push the database schema to your PostgreSQL database:

```bash
npm run db:push
```

### Step 5: Start the Development Server

```bash
npm run dev
```

The application will be available at `http://localhost:5000`

## Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start the development server with hot reload |
| `npm run build` | Build for production |
| `npm run start` | Run the production build |
| `npm run check` | Run TypeScript type checking |
| `npm run db:push` | Push schema changes to the database |

## Project Structure

```
├── client/                 # Frontend React application
│   ├── src/
│   │   ├── components/     # Reusable UI components
│   │   ├── pages/          # Page components
│   │   ├── hooks/          # Custom React hooks
│   │   ├── lib/            # Utility functions
│   │   └── index.css       # Global styles
│   └── index.html          # HTML entry point
├── server/                 # Backend Express application
│   ├── index.ts            # Server entry point
│   ├── routes.ts           # API route definitions
│   ├── storage.ts          # Database operations
│   └── db.ts               # Database connection
├── shared/                 # Shared code between client/server
│   └── schema.ts           # Database schema & types
└── package.json            # Project dependencies
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/mood/:date` | Get mood entry for a specific date |
| POST | `/api/mood` | Create or update a mood entry |
| DELETE | `/api/mood/:date` | Delete a mood entry |
| PATCH | `/api/mood/:date/meme` | Save selected meme for a date |
| GET | `/api/memes/:keyword` | Fetch memes matching a keyword |

## Styling

The app uses a custom Ghibli-inspired "Soft Afternoon" color palette:

- **Buttercream** - Warm creamy backgrounds
- **Soft Moss** - Muted green accents
- **Dusty Rose** - Gentle pink primary color
- **Sky Blue** - Soft afternoon sky accent
- **Warm Brown** - Cozy earth tones

Typography uses **Nunito** (rounded sans-serif) and **Lora** (elegant serif) fonts.

## License

MIT License
