# BoxTracker Free Personal Deployment Guide

This guide explains how to deploy **BoxTracker** for personal use with **zero paid domain or paid hosting**.

## Architecture: Single Free Render Web Service

- **Host:** Render Free Web Service (`render.yaml` included at repository root)
- **Database:** MongoDB Atlas Free Tier (`M0`)
- **Mode:** `SERVE_CLIENT=true` — Express serves both the `/api/v1` + `/t` backend and the built React SPA (`client/dist`) from the same `https://<your-app>.onrender.com` origin.
- **Why this works cleanly:**
  - Free HTTPS URL out of the box (required for tracking pixels `/t/o/:token`, click redirects `/t/c/:token/:linkId`, and secure cookies).
  - Same-origin requests mean `SameSite=Lax` HttpOnly refresh cookies work without cross-site cookie blocks.
  - No paid domain or separate frontend host needed.

> **Free-tier note:** Render's free web service spins down after 15 minutes of inactivity and wakes up on the next request (~30s cold start). If an email recipient opens an email while the service is asleep, the tracking pixel request wakes the service and records the event once it responds (or you can use a free uptime pinger if desired).

## Step-by-Step Deployment

1. **Push your repository to GitHub** (ensure `server/.env` is NOT committed — `.gitignore` excludes it).
2. **Create a free Render account** at https://render.com and click **New + → Blueprint** (or **New + → Web Service**).
3. Connect your GitHub repository. If using **Blueprint**, Render reads `render.yaml` automatically:
   - **Build Command:** `npm install --prefix client && npm install --prefix server && npm run build --prefix client`
   - **Start Command:** `npm start --prefix server`
4. **Set the Environment Variables** in Render Dashboard → Environment:
   - `NODE_ENV=production`
   - `PORT=10000` (Render sets `PORT` automatically)
   - `SERVE_CLIENT=true`
   - `CLIENT_URL=https://<your-service>.onrender.com`
   - `CORS_ORIGIN=https://<your-service>.onrender.com`
   - `TRACKING_BASE_URL=https://<your-service>.onrender.com`
   - `MONGODB_URI=<your MongoDB Atlas URI>`
   - `JWT_ACCESS_SECRET=<random 64-char hex string>`
   - `CREDENTIAL_ENCRYPTION_KEY=<random 64-char hex string>`
   - `GOOGLE_CLIENT_ID=<your Google OAuth Client ID>`
   - `GOOGLE_CLIENT_SECRET=<your Google OAuth Client Secret>`
   - `GOOGLE_REDIRECT_URI=https://<your-service>.onrender.com/api/v1/integrations/gmail/callback`
   - `AI_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai`
   - `AI_API_KEY=<your Gemini API Key>`
   - `AI_MODEL=gemini-3.5-flash-lite`
5. **Update Google Cloud OAuth Redirect URI:**
   - Go to Google Cloud Console → **Google Auth Platform → Clients → your Web Client**.
   - Add `https://<your-service>.onrender.com` under **Authorised JavaScript origins**.
   - Add `https://<your-service>.onrender.com/api/v1/integrations/gmail/callback` under **Authorised redirect URIs**.
6. **Verify MongoDB Atlas Network Access:**
   - In MongoDB Atlas → **Network Access**, ensure `0.0.0.0/0` is allowed so Render's dynamic IPs can connect.
7. **Verify Health Check:**
   - Open `https://<your-service>.onrender.com/api/v1/health` and confirm `{"status":"ok", ...}`.
