# Email Signature Builder

Make an email signature that works in Gmail, Outlook and Apple Mail, for one person or a whole team.

- **Just for me:** fill in your details, pick a design, adjust it in the editor, then copy it with one click and follow the steps for your email app.
- **For my team:** upload a CSV with one person per row, pick a design, check that each part matches the right column, and download everyone's signature as a zip.

Everything runs in the browser. Your current project, saved templates, colors and fonts are kept in local storage; nothing you type is uploaded.

## Run Locally

**Prerequisites:**  Node.js

1. Install dependencies:
   `npm install`
2. Run the app:
   `npm run dev`

Styles are built with Tailwind CSS (`tailwind.config.js`, `index.css`). Colors are CSS variables in `index.css`, with one light and one dark theme that follow the computer's setting unless you pick one with the theme button.

## Deploy to Vercel

1. In Vercel, choose **Add New → Project** and import this GitHub repository.
2. Keep the detected defaults (framework **Vite**, build `npm run build`, output `dist`) and deploy.

Vercel also runs `api/icon.ts` as a serverless function. It turns the built-in social and contact icons into PNG images, because Gmail and Outlook don't display inline SVG. Exported signatures link to `https://<your-domain>/api/icon?...`, so generate signatures from the production URL: preview deployments may require a Vercel login, which would stop email clients from loading the icons.
