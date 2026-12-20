## Deployment Instructions

To deploy Sirati, you need a hosting environment that supports Next.js (like Vercel, Netlify, or a custom VPS/container).

### 1. Environment Variables

Configure the following environment variables in your hosting provider:

- `NEXT_PUBLIC_SUPABASE_URL`: Your Supabase Project URL.
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Your Supabase Anon Key.
- `SUPABASE_SERVICE_ROLE_KEY`: Your Supabase Service Role Key (keep secret!).
- `EXPORTER_URL`: The URL of your deployed PDF exporter service.
- `EXPORTER_SECRET`: A shared secret to secure the PDF exporter.
- `LLM_API_KEY`: API Key for your LLM provider (e.g., OpenAI).

### 2. PDF Exporter Service

1.  Deploy the `services/exporter` directory to a service capable of running Docker containers (e.g., Fly.io, Google Cloud Run).
2.  Set the `EXPORTER_SECRET` environment variable in the container to match the one in your app's environment variables.
3.  Ensure the container has the necessary system libraries (Pango/HarfBuzz) installed (the provided `Dockerfile` handles this).

### 3. Build and Start

```bash
npm install
npm run build
npm run start
```
Ensure that the build environment has all necessary environment variables available during the build process if they are required at build time.
