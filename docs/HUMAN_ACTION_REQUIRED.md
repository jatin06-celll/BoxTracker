# Human Action Required

## 1. Free Personal Deployment on Render
- **Status:** Pending user deployment
- **Steps:**
  1. Push the project to a GitHub repository.
  2. Create a free Web Service / Blueprint on Render using `render.yaml`.
  3. Add your environment variables (`MONGODB_URI`, `JWT_ACCESS_SECRET`, `CREDENTIAL_ENCRYPTION_KEY`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `AI_API_KEY`, and your Render URL for `CLIENT_URL`, `CORS_ORIGIN`, `TRACKING_BASE_URL`, `GOOGLE_REDIRECT_URI`).
  4. Add the Render callback URL (`https://<your-app>.onrender.com/api/v1/integrations/gmail/callback`) to Google Cloud Console OAuth Authorised Redirect URIs.
  5. Confirm `0.0.0.0/0` is enabled in MongoDB Atlas Network Access.

## 2. Credentials Already Configured Locally (`server/.env`)
- MongoDB Atlas connection string: Configured locally in `server/.env` (gitignored).
- Google OAuth Client ID & Secret: Configured locally in `server/.env` (gitignored).
- Gemini API Key (`AI_API_KEY` + `AI_BASE_URL`): Configured locally in `server/.env` (gitignored).
