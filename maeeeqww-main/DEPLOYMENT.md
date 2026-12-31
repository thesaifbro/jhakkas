# MongoDB and Firebase deployment

The storefront reads and writes application data through the Node API in `backend/`.
That API verifies Firebase ID tokens and connects to MongoDB. Firebase Authentication
handles Google, email/password, and phone sign-in. Image and video fields are URL-based;
host media with your preferred CDN or storage provider and paste the public URL in Admin.

## Local development

1. Copy the root `.env.example` to `.env` and set `VITE_BACKEND_URL=http://localhost:8081`
   plus the Firebase web app values.
2. Copy `backend/.env.example` to `backend/.env`. Set `MONGODB_URI`, `MONGODB_DB`,
   `FIREBASE_SERVICE_ACCOUNT_JSON`, `FRONTEND_ORIGINS`, and `ADMIN_FIREBASE_UIDS`.
   Use a MongoDB replica set (MongoDB Atlas works) because checkout uses transactions
   to atomically reserve inventory.
3. Start the API and storefront in separate terminals:

   ```sh
   cd backend
   npm install
   npm run dev
   ```

   ```sh
   npm install
   npm run dev
   ```

The API health check is `http://localhost:8081/health`. Add the Firebase UID of each
initial administrator to `ADMIN_FIREBASE_UIDS` as a comma-separated list. The API
creates that user's admin role on sign-in. Keep the MongoDB URI and Firebase service
account JSON only in the backend environment; do not put either in frontend variables.

## Firebase Authentication

Enable Google, Email/Password, and Phone providers under Firebase Authentication >
Sign-in method. Add local and production hostnames to Authorized domains. Firebase
verification and password-reset emails are sent by Firebase.

## Fly.io API

1. Set a unique app name in `backend/fly.toml`, then launch and deploy:

   ```sh
   fly launch --config backend/fly.toml --no-deploy
   fly secrets set --config backend/fly.toml MONGODB_URI="..." MONGODB_DB="jhakkasbrand" ADMIN_FIREBASE_UIDS="firebase-uid" FIREBASE_SERVICE_ACCOUNT_JSON='{"type":"service_account",...}' FRONTEND_ORIGINS="https://<your-vercel-domain>,https://jhakkasbd.com"
   fly deploy --config backend/fly.toml
   ```

2. Set `VITE_BACKEND_URL` in the frontend deployment to the Fly app origin, without a
   `/health` suffix. Confirm the API responds at `/health`.
3. For Telegram order notifications, optionally configure `TELEGRAM_BOT_TOKEN` and
   `TELEGRAM_CHAT_ID` as backend secrets.
5. In Admin > Meta Ads & Catalog, set the public storefront URL. Add
   `https://<your-fly-app>.fly.dev/meta/catalog.csv` as a scheduled data source in Meta
   Commerce Manager.

## Meta Conversions API

Create a Meta system-user access token with the Pixel `ads_management` and
`business_management` permissions, then set it only in Fly.io:

```sh
fly secrets set --config backend/fly.toml META_CAPI_ACCESS_TOKEN="..."
```

Enable server-side events in Admin > Store Settings and optionally enter a Test Event Code
for Events Manager diagnostics. Browser Pixel and Conversions API events share event IDs,
which lets Meta deduplicate matching events. Catalog inclusion and product sets are managed
in Admin > Meta Ads & Catalog and Admin > Stock Management.

## Frontend environment

Set these variables in Vercel (or your frontend host):

- `VITE_BACKEND_URL`
- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`

## Vercel + Fly.io split deployment

The repository is configured for this split:

- Frontend: Vercel, with `VITE_BACKEND_URL=https://jhakkasbd.fly.dev`
- Backend: Fly.io app `jhakkasbd`, internal port `8080`

Set `FRONTEND_ORIGINS` as a comma-separated list of frontend origins in Fly secrets.
Vercel preview and production domains can be covered with
`https://*.vercel.app`, plus the custom domain if you add one:

```sh
fly secrets set --config backend/fly.toml \
  MONGODB_URI="mongodb+srv://..." \
  MONGODB_DB="jhakkasbrand" \
  FIREBASE_PROJECT_ID="jhakkasbd" \
  MAIN_ADMIN_EMAIL="samyalhasansaif@gmail.com" \
  FRONTEND_ORIGINS="https://*.vercel.app,https://jhakkasbd.com"
```

The application starts with empty MongoDB collections. Add products, categories,
settings, and staff roles to the new database after deployment.
