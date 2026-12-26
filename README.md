# Fieldnote — Email Campaign Studio

Fieldnote is a small web app to plan, write, schedule, preview, export and review email campaigns. It is a browser-only demo: all data is saved in `localStorage`. There is no server, no login and no real email sending.

Built with React 19, TypeScript, Vite and React Router.

## Run the app

You need Node.js 20 or newer and npm.

```bash
npm install
npm run dev
```

Open http://localhost:3000 in your browser.

## Build the app

```bash
npm run build
```

This runs the TypeScript check and writes the production files to `dist/`. To serve the build locally, run `npm run preview` (http://localhost:3000). To run only the type check, use `npm run typecheck`.

## Main features

- **Dashboard** — an overview of campaigns, upcoming sends and audience totals.
- **Create Campaign** — build a campaign step by step: goal, audience, schedule, subject, preheader, email content, image, button and colors. See a live preview on desktop and mobile. Save it as a draft, schedule it, or mark it as completed. Duplicate it, export it as HTML or plain text, or open a print summary.
- **AI Email Writer** — turn a short brief into subject lines, a preheader, a headline, a body and a button label. Rewrite the text in another tone, shorten it, or expand it. The built-in writer works offline and does not call an external AI service. You can save your draft as a new campaign.
- **Template Library** — start from ready-made templates for newsletters, promotions, events and more. Preview them, change the copy and design, save the changes, or create a campaign from a template.
- **Campaign Calendar** — see planned dates in a month view. Drag drafts and scheduled campaigns to a new day.
- **Contacts & Audiences** — add, edit and delete contacts. Group them by category, tags and subscription status, then target a segment in a campaign.
- **Campaign Analytics** — review delivery, open, click and unsubscribe numbers for completed campaigns, with an engagement chart and a ranked list.
- **Settings** — set the workspace name, brand, sender details, footer note and accent color. You can also reset the demo data.
- **Print summary** — open a clean one-page summary of a campaign and print it or save it as a PDF.

## Project files

```
index.html            HTML entry and page title
src/main.tsx          App entry point
src/App.tsx           Routes and pages
src/pages/            One file per screen
src/components/       Shared UI: layout, preview, tables, modals
src/context/          App state and browser storage
src/lib/              Email HTML and text export, AI writer, helpers
src/data/             Demo data and starter templates
src/styles/           Base, layout, workspace, page, component, email and print styles
src/types.ts          Shared data types
public/images/        Campaign cover images
vite.config.ts        Dev and preview server settings (port 3000)
tsconfig.json         TypeScript settings
```

To change the demo content, edit the seed data in `src/data/seed.ts` and the templates in `src/data/templates.ts`. The dev server reloads the page when you save a file under `src/`.

Your browser saves your work in `localStorage`. After the first visit, saved data overrides changes to the seed and template files. To see your edits, open Settings and choose **Reset demo data**, or clear the site data for the page in your browser.
