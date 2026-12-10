# AGENTS.md — Home Memory 2.0

These rules apply to every future task in this project. Read them before changing code.

## Product

"Home Memory 2.0" is a small web app for customers whose last home service went well but who did not book again. It has four parts:

1. **CAPTURE** — a 60-second Job Debrief where the customer types what the professional pointed out, what was left undone and what they noticed.
2. **PROMPT** — a 90-Day Window Plan of at most 3 suggested reminders, each with a Ready Brief (what a proper job of that type usually includes and what to ask for).
3. **CATCH** — a "Something's wrong?" box where the customer describes a problem in their own words and the AI names the category, what to check and what a proper fix usually includes.
4. **LEARN** — a one-tap follow-up page asking what happened (booked through Urban Company, went to a local provider, did it myself, did not need it).

## Hard rules

- The app never books anything, never contacts any company or professional, never sends email, SMS or WhatsApp, and never scrapes any website.
- No logins. Use an anonymous random session id in a browser cookie.
- Never ask for or store names, phone numbers, addresses, emails, invoices or screenshots. Show this notice wherever the customer types free text: "Please do not type names, phone numbers or addresses."
- No prices, discounts, coupons or memberships anywhere, and no Urban Company logos or links.
- Due dates are general public guidance only (typical intervals). Label every due date "General guidance, not a booking or a promise" and give each a confidence of High, Medium or Low. When unsure, say "ask your pro".
- Every suggestion must quote the customer's own words as its reason. The quote must be checked in code to appear in what the customer typed; discard any suggestion that fails.
- Only AI plan suggestions due within the next 90 days are shown as reminders. A longer-cycle need is shown as an earlier pre-check inside the window, or left out.
- The AI plan shows at most 3 suggested reminders at a time. This limit does not apply to reminders the customer chooses to set themselves (from Something's wrong? or the to-do list), which are limited only by a sanity cap of 20 saved reminders per session, with the message 'You have a lot of reminders saved. Remove one from My reminders, then try again.'
- The customer can snooze or mark any reminder as "Not needed".
- The Preview your reminder screen is a mock-up only.
- Calendar buttons ("Google Calendar", "Outlook", "Apple or other (download file)") are only prefilled links or a downloaded file the customer saves themselves. Never ask for calendar permissions or sign-ins, and never store anything about the customer's calendar.
- Every AI-generated item (plan reminders, Something's wrong? answers, to-do cards) shows a small "AI" badge that opens a "How this was made" panel. Plan reminders end it with "We checked that the reason quotes your own words."; every other AI answer ends it with "We used only what you typed." The panel links to /how-it-works and names no company.
- A reminder card shows "Matches your words ✓" only when the quote check passed. A card whose quote check failed is never shown.
- Every AI card and answer asks "Was this helpful?" with thumbs up and down, saved to feedback as kind "ai_helpful" and value "up" or "down". One vote per item, changeable, shared across pages.
- While an AI call is running, show that flow's real step sequence. Never add a delay to make it visible.
- /how-it-works ("How Home Memory uses AI") is linked from the footer and from the AI panel.
- AI calls are counted once per customer action in ai_runs. A call is failed only when the final result was unusable after any retries.
- Secrets live only in `.env.local`, which must be in `.gitignore`. Never print or commit secrets.

## Tech

Next.js (App Router) with TypeScript and Tailwind CSS, Drizzle ORM with Neon Postgres, Google Gemini API called only from server-side code, deployed on Vercel.

## Style

Explain what you did in plain English after each task. Keep the code simple. Ask me before adding any new library.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

