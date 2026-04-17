# Ticket Management Dashboard - Implementation Guide

## Overview

This is a production-ready ticket management dashboard built with React, Next.js 16, TypeScript, and Tailwind CSS. The application integrates with a Spring Boot backend via API Gateway to provide AI-powered ticket prioritization features.

## Key Features

✅ **Ticket Management**
- Create, read, update, and delete tickets
- Display tickets in a responsive table with filtering and search
- Priority levels: Haute (High), Moyenne (Medium), Basse (Low)
- Status tracking: Open, In Progress, Closed, Resolved

✅ **AI Prioritization**
- **AI Prioritize**: Get AI recommendation for ticket priority (view only)
- **AI Prioritize & Save**: Get AI recommendation and automatically save it
- **AI Consensus & Save**: Get consensus analysis from multiple AI providers (HuggingFace & Google Gemini) and save the result

✅ **User Experience**
- Real-time search and filtering
- Color-coded priority badges (red for Haute, yellow for Moyenne, green for Basse)
- Toast notifications for all actions
- Loading states and spinners on action buttons
- Error handling with banner alerts
- Clean, modern UI using shadcn/ui components

## Tech Stack

- **Frontend**: React 19.2, Next.js 16.2, TypeScript 5.7
- **UI Library**: shadcn/ui with Tailwind CSS 4
- **State Management**: TanStack React Query v5 (data fetching & caching)
- **Forms**: react-hook-form + zod (validation)
- **HTTP Client**: Axios
- **Notifications**: Sonner
- **Icons**: lucide-react
- **Styling**: Tailwind CSS with design tokens

## Project Structure

```
.
├── app/
│   ├── layout.tsx              # Root layout with metadata
│   ├── layout-client.tsx       # Client-side layout with QueryClientProvider
│   ├── page.tsx                # Main dashboard page
│   └── globals.css             # Global styles
├── src/
│   ├── types/
│   │   └── ticket.ts           # TypeScript interfaces for tickets & API responses
│   ├── services/
│   │   └── ticketsApi.ts       # API client with Axios + React Query hooks
│   └── components/
│       ├── Header.tsx          # Dashboard header
│       ├── ErrorBanner.tsx     # API error banner
│       ├── FiltersBar.tsx      # Search & filter controls
│       ├── TicketTable.tsx     # Main tickets table
│       ├── TicketFormDialog.tsx # Create/edit form modal
│       └── AiResultPanel.tsx   # AI analysis results display
├── components/ui/              # shadcn/ui components
├── lib/                        # Utility functions
├── .env.local                  # Local environment variables (git ignored)
├── .env.example                # Example environment variables
└── tsconfig.json               # TypeScript configuration

```

## Getting Started

### Prerequisites
- Node.js 18+ and pnpm (package manager)

### Installation

1. **Install dependencies**:
   ```bash
   pnpm install
   ```

2. **Set up environment variables**:
   ```bash
   cp .env.example .env.local
   ```
   
   Edit `.env.local` and set your API base URL:
   ```
   NEXT_PUBLIC_API_BASE_URL=http://localhost:8888
   ```

3. **Start the development server**:
   ```bash
   pnpm dev
   ```
   
   Open [http://localhost:3000](http://localhost:3000) in your browser.

### Running the Backend

The dashboard expects a Spring Boot backend running on `http://localhost:8888`. You can configure this in `.env.local`:

```bash
NEXT_PUBLIC_API_BASE_URL=http://your-backend-url:port
```

## API Integration

### Supported Endpoints

The application integrates with these 8 backend endpoints:

#### Ticket CRUD Operations
- `GET /tickets` - Fetch all tickets
- `GET /tickets/{id}` - Fetch a specific ticket
- `POST /tickets` - Create a new ticket
- `PUT /tickets/{id}` - Update a ticket
- `DELETE /tickets/{id}` - Delete a ticket

#### AI Prioritization Endpoints
- `POST /tickets/{ticketId}/prioritize` - Get AI priority recommendation
- `POST /tickets/{ticketId}/prioritize-and-save` - Get AI recommendation and save
- `POST /tickets/{ticketId}/consensus-and-save` - Get consensus analysis and save

### Request/Response Types

See `src/types/ticket.ts` for all TypeScript interface definitions:

**Ticket**
```typescript
interface Ticket {
  id: string;
  title: string;
  description: string;
  priority: "HAUTE" | "MOYENNE" | "BASSE";
  status: "OPEN" | "IN_PROGRESS" | "CLOSED" | "RESOLVED";
  assignee?: string;
  createdAt: string;
}
```

**AI Responses**
```typescript
// Simple prioritization response
interface PriorizeResponse {
  ticketId: string;
  priority: Priority;
}

// Prioritization with ticket saved
interface PriorizeAndSaveResponse extends PriorizeResponse {
  ticket: Ticket;
}

// Consensus with multiple providers
interface ConsensusResponse {
  ticketId: string;
  priority: Priority;
  hf: { ok: boolean; priority?: Priority; error?: string };
  gemini: { ok: boolean; priority?: Priority; error?: string };
}

// Consensus with ticket saved
interface ConsensusAndSaveResponse extends ConsensusResponse {
  ticket: Ticket;
}
```

## Features Explained

### 1. Ticket Table
- Displays all tickets with sortable columns
- Each row shows: ID, Title, Priority (color-coded), Status, Assignee, Created Date
- Dropdown menu with actions: Edit, AI Prioritize, AI Prioritize & Save, AI Consensus & Save, Delete
- Shows loading spinner on action buttons during processing

### 2. Filters & Search
- **Search Box**: Filter by ticket title or description (real-time)
- **Priority Filter**: Show only Haute, Moyenne, Basse, or All tickets
- **Status Filter**: Show only specific status tickets or All
- **Clear Button**: Reset all filters at once

### 3. Create/Edit Form
- Modal dialog for creating new or editing existing tickets
- Form fields: Title, Description, Priority, Status, Assignee (optional)
- Validation: Title and description have minimum length requirements
- Submit button shows loading state while saving

### 4. AI Analysis Results
- **Prioritize Panel**: Shows AI-recommended priority as a color-coded badge
- **Consensus Panel**: Shows analysis from both HuggingFace and Google Gemini providers
  - Each provider shows: status (OK/WARN), priority recommendation, errors if any
  - Warning indicator if Gemini fails (non-blocking)

### 5. Error Handling
- **API Error Banner**: Displays at the top if backend is unreachable
- **Toast Notifications**: Success/error messages for all operations
- **Form Validation**: Real-time validation with error messages

## Component Architecture

### High-Level Data Flow

```
Dashboard Page (app/page.tsx)
├── Uses React Query hooks for data fetching
├── Manages form state & filters
├── Renders Header + FiltersBar + TicketTable
└── Shows AI results in AiResultPanel

Query Client (src/services/ticketsApi.ts)
├── Axios instance with error interceptor
├── useTickets() - Fetch all tickets
├── useMutations for CRUD & AI operations
└── Automatic cache invalidation on mutations

UI Components
├── Header - Fixed dashboard title & description
├── FiltersBar - Search & filter controls (client-side)
├── TicketTable - Displays tickets with actions
├── TicketFormDialog - Create/edit form modal
└── AiResultPanel - Shows AI analysis results
```

## Development

### Adding New Features

1. **New Ticket Fields**: Update `Ticket` interface in `src/types/ticket.ts`
2. **New API Endpoints**: Add functions in `src/services/ticketsApi.ts` with React Query hooks
3. **New UI Components**: Create in `src/components/` following the existing pattern
4. **Form Changes**: Update `TicketFormDialog.tsx` and validation schema

### Building for Production

```bash
pnpm build
pnpm start
```

### Type Safety

The entire project is fully typed with TypeScript. No `any` types are used. This ensures:
- Type-safe API responses
- Compile-time error detection
- Better IDE autocomplete
- Easier refactoring

## Error Handling

The application implements comprehensive error handling:

1. **API Errors**: Caught in axios interceptor, displayed in banner or toast
2. **Mutation Errors**: Handled in form submission and action handlers
3. **Validation Errors**: Displayed inline in form fields using zod
4. **Network Errors**: Timeout handling with user-friendly messages

## Performance Optimizations

1. **React Query Caching**: Automatic cache management with stale-while-revalidate strategy
2. **Component Splitting**: Multiple smaller components instead of one monolithic page
3. **Code Splitting**: Next.js automatic route-based splitting
4. **Image Optimization**: Using Next.js Image component
5. **Memoization**: Filtered tickets list is memoized to prevent unnecessary re-renders

## Accessibility

- Semantic HTML elements (`main`, `header`, `table`)
- ARIA labels on buttons and icons
- Keyboard navigation support (form fields, dropdowns)
- Screen reader friendly (via shadcn/ui)
- Color-based information combined with text labels (not color-only)

## Deployment

This is a Next.js app ready for deployment on:
- **Vercel** (recommended, one-click deployment)
- **AWS**, **Google Cloud**, **Azure** (container deployment)
- **Self-hosted** via `pnpm build` and `pnpm start`

### Environment Variables for Deployment

Set these in your deployment platform:
```
NEXT_PUBLIC_API_BASE_URL=https://your-backend-api.com
```

Note: Variables prefixed with `NEXT_PUBLIC_` are exposed to the browser. Never put secrets in these variables.

## Troubleshooting

### "Cannot find module '@tanstack/react-query'"
- Run `pnpm install` to install dependencies
- Check that `@tanstack/react-query` is in `package.json`

### API calls failing with CORS error
- Ensure backend is running and accessible
- Check `NEXT_PUBLIC_API_BASE_URL` is correct in `.env.local`
- Verify backend has CORS configured to allow requests from `localhost:3000`

### Form validation not working
- Check `zod` schema in `TicketFormDialog.tsx`
- Ensure all required fields have values
- Check browser console for validation errors

### Tickets not loading
- Check if backend is running on correct port
- Verify network tab in browser DevTools for failed requests
- Check API response format matches `Ticket` interface

## License

This implementation is provided as-is for use with the Tickets IT dashboard.

## Support

For issues or feature requests, please contact the development team.
