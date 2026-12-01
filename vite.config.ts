import path from 'path';
import { defineConfig, loadEnv, Plugin } from 'vite';
import react from '@vitejs/plugin-react';

// Vercel runs api/icon.ts as a serverless function in production. This serves the same
// handler during `npm run dev` so built-in icons also show up in the local preview.
function vercelApiInDev(): Plugin {
  return {
    name: 'vercel-api-in-dev',
    configureServer(server) {
      server.middlewares.use('/api/icon', async (req, res) => {
        try {
          const { GET } = await server.ssrLoadModule('/api/icon.ts');
          const response: Response = await GET(new Request(`http://${req.headers.host}${req.originalUrl}`));
          res.statusCode = response.status;
          response.headers.forEach((value, key) => res.setHeader(key, value));
          res.end(Buffer.from(await response.arrayBuffer()));
        } catch (error) {
          res.statusCode = 500;
          res.end(String(error));
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');

  return {
    // Vercel serves the app from the domain root; GitHub Pages serves it from the repo path.
    base: process.env.VERCEL ? '/' : '/the-email-signature-builder/',

    server: {
      port: 3000,
      host: '0.0.0.0',
    },

    plugins: [react(), vercelApiInDev()],

    define: {
      'process.env.API_KEY': JSON.stringify(env.GEMINI_API_KEY),
      'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY),
    },

    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
  };
});
