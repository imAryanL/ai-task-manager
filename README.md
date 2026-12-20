# AI Task Manager

A mobile task manager where you can also paste messy text, like a meeting note or a to-do brain dump, and have AI pull the tasks out for you. You review and edit them before they are saved.

Built for the Appodeal AI Automation Analyst assessment.

**Stack:** Expo (SDK 58) + TypeScript, Supabase (Postgres, Auth, Edge Functions), Claude Haiku 5.5.

## What it does

| Requirement | Where it lives |
| --- | --- |
| Email sign-up / sign-in, session stays after closing the app | `mobile/src/app/sign-in.tsx`, `mobile/src/lib/supabase.ts` |
| Create, edit, complete, delete tasks (title, description, status, priority, optional deadline) | `mobile/src/app/index.tsx`, `mobile/src/app/task-form.tsx` |
| AI extraction with review and edit before saving | `mobile/src/app/extract.tsx`, `supabase/functions/extract-tasks/` |
| Database, Row Level Security | `supabase/migrations/` |
| Server-side LLM call (the API key is never in the app) | `supabase/functions/extract-tasks/index.ts` |
| Loading states, API errors, invalid AI answers | the app screens and the function (see below) |

## How it fits together

```
Expo app  ──►  Supabase Auth + tasks table (protected by RLS)
   │
   └──────►  Edge Function "extract-tasks"  ──►  Claude
                 (checks the user, checks the input,
                  cleans the answer, keeps the API key)
```

The app never talks to Claude directly. It sends the pasted text to the Edge Function, and the function sends back a clean list of tasks. Nothing is saved until the user taps save on the review screen.

## Run it yourself

You need Node, a free Supabase project, an Anthropic API key, and the Expo Go app (or an iOS simulator).

**1. Create the database.** In your Supabase project, open the SQL Editor and run `supabase/migrations/20261219200000_create_tasks.sql`. Or use the Supabase CLI: `supabase link` then `supabase db push`.

**2. Deploy the AI function.**

```bash
supabase secrets set ANTHROPIC_API_KEY=your-key-here
supabase functions deploy extract-tasks
```

**3. Add the app settings.**

```bash
cd mobile
cp .env.example .env.local
```

Open `.env.local` and fill in your Supabase project URL and publishable key (Supabase > Settings > API Keys). Both are public values. Do not put the Anthropic key here.

**4. Start the app.**

```bash
npm install
npx expo start
```

Then press `i` for the iOS simulator, or scan the QR code with Expo Go.

For easy testing, turn **email confirmation off** in Supabase (Authentication > Providers > Email), so a new account can sign in right away. In a real product I would leave it on.

## Design decisions

**Database and security**
- One `tasks` table. `status` and `priority` are Postgres enums, so the database itself rejects bad values.
- `user_id` is filled in by the database from the logged-in user (`default auth.uid()`), so the app never sends it and cannot fake it.
- Row Level Security is on, with four policies (select, insert, update, delete). Each one only allows rows where `auth.uid() = user_id`. A user can never see or touch another user's tasks.

**AI integration**
- The Anthropic key lives only in the Edge Function secrets. The app only has public Supabase values.
- The function asks Claude for structured output (a JSON schema), so the answer comes back in the shape I expect.
- The app sends today's date and the phone's timezone, so words like "tomorrow" and "Friday" become real dates.
- The user must review the result before saving, because AI answers are not always the same.

**Error handling**
- The function checks the user is signed in itself using `getUser(token)`. Supabase's own `verify_jwt` check also lets the public keys through, so I do not rely on it alone.
- If the input is bad, or Claude fails, refuses, is cut off, or sends invalid JSON, the function returns a short error message and logs the real error on the server.
- Every task goes through `validate-tasks.ts`: unusable ones are dropped and small problems are fixed. If nothing is left, the user sees "No tasks found". The screens show loading states and a retry option.

## What I would add next

Tests, starting with `validate-tasks.ts` and the RLS policies.
