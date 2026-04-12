# Quick Start Guide - Tickets IT Dashboard

## 1. Start the Application

```bash
pnpm install  # First time only
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## 2. Configure the Backend URL

Edit `.env.local`:
```
NEXT_PUBLIC_API_BASE_URL=http://localhost:8888
```

Replace with your actual backend URL if different.

## 3. Create Your First Ticket

1. Click **"New Ticket"** button (top right)
2. Fill in:
   - **Title** (e.g., "Website crash on mobile")
   - **Description** (e.g., "The website is not loading on mobile browsers after the latest update")
   - **Priority** (Haute/Moyenne/Basse)
   - **Status** (OPEN/IN_PROGRESS/CLOSED/RESOLVED)
   - **Assignee** (optional, e.g., "John Smith")
3. Click **"Create"**

## 4. Use AI Features

Click the three dots (⋮) on any ticket row:

### AI Prioritize
Get an AI-powered priority recommendation (view only, doesn't save)

### AI Prioritize & Save
Get a priority recommendation and automatically update the ticket

### AI Consensus & Save
Get a consensus analysis from two AI providers:
- **HuggingFace**: First AI provider opinion
- **Google Gemini**: Second AI provider opinion
- Shows combined recommendation

## 5. Edit or Delete Tickets

### Edit
1. Click the three dots (⋮) on a ticket row
2. Select **"Edit"**
3. Modify any fields
4. Click **"Update"**

### Delete
1. Click the three dots (⋮) on a ticket row
2. Select **"Delete"**
3. Confirm (cannot be undone)

## 6. Filter & Search Tickets

Use the top bar to:
- **Search**: Type to filter by title or description
- **Priority**: Show only Haute/Moyenne/Basse tickets
- **Status**: Show only specific status tickets
- **Clear**: Reset all filters

## 7. Understand the UI

### Priority Badges
- 🔴 **HAUTE** (Red) - Urgent, needs immediate attention
- 🟡 **MOYENNE** (Yellow) - Medium priority
- 🟢 **BASSE** (Green) - Low priority

### Status Indicators
- **OPEN** (Blue) - New ticket, not started
- **IN_PROGRESS** (Purple) - Being worked on
- **CLOSED** (Gray) - Closed without resolution
- **RESOLVED** (Green) - Successfully resolved

## 8. API Responses

### Success
- Green toast notification at bottom
- Table updates automatically
- AI result panel shows analysis

### Error
- Red error banner at top (if API unreachable)
- Red toast with error message
- Action button returns to normal state

## 9. Keyboard Shortcuts

- **Tab**: Navigate through form fields
- **Enter**: Submit form or activate buttons
- **Escape**: Close modals and dropdowns

## 10. Tips & Tricks

✅ **Use AI Consensus for important decisions** - Get two AI perspectives instead of one

✅ **Keep descriptions detailed** - AI works better with clear problem descriptions

✅ **Assign tickets quickly** - Use the Assignee field to track who's working on what

✅ **Search efficiently** - Search works on both title and description

✅ **Monitor the error banner** - If it appears, check that your backend is running

## Common Issues

**"Cannot connect to API"**
→ Make sure backend is running on the port specified in `.env.local`

**"Form won't submit"**
→ Check that Title has at least 3 characters and Description has at least 10 characters

**"AI analysis failed"**
→ Check backend logs. The AI providers (HuggingFace/Gemini) may be unreachable

**"Tickets not showing"**
→ Backend may not be running, or data hasn't been created yet

## Build for Production

```bash
pnpm build
pnpm start
```

Then deploy to Vercel, AWS, Google Cloud, or any hosting platform.

---

**For detailed implementation information**, see [IMPLEMENTATION.md](./IMPLEMENTATION.md)
