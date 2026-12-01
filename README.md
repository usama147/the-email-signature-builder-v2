## Run Locally

**Prerequisites:**  Node.js

1. Install dependencies:
   `npm install`
2. Run the app:
   `npm run dev`

## Deploy to Vercel

1. In Vercel, choose **Add New → Project** and import this GitHub repository.
2. Keep the detected defaults (framework **Vite**, build `npm run build`, output `dist`) and deploy.

Vercel also runs `api/icon.ts` as a serverless function. It turns the built-in social and contact icons into PNG images, because Gmail and Outlook don't display inline SVG. Exported signatures link to `https://<your-domain>/api/icon?...`, so generate signatures from the production URL: preview deployments may require a Vercel login, which would stop email clients from loading the icons.
