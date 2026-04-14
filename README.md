# Sakuraxy - Life Scan X

Emergency medical QR access website with:

- student request form
- student login
- admin dashboard
- QR generation and scanning
- emergency mode
- Chatbase identity token backend

## Publish Online with Render

This project is configured for Render with [render.yaml](./render.yaml).

### 1. Install locally first

Install Node.js 18 or newer, then run:

```powershell
npm install
npm start
```

Open:

```text
http://localhost:8000
```

### 2. Add environment variables

Create a local `.env` from `.env.example`:

```text
PORT=8000
CHATBOT_IDENTITY_SECRET=your_chatbase_identity_secret_here
```

### 3. Add your Chatbase embed code

Paste your Chatbase widget embed script into:

- `index.html`

There is already a placeholder comment near the bottom of the file.

### 4. Push to GitHub

Upload this whole folder to a GitHub repository.

Required files:

- `index.html`
- `style.css`
- `app.js`
- `server.js`
- `package.json`
- `render.yaml`

### 5. Deploy on Render

1. Sign in to Render
2. Click `New +`
3. Choose `Blueprint`
4. Select your GitHub repository
5. Render will detect `render.yaml`
6. Add the environment variable:
   `CHATBOT_IDENTITY_SECRET`
7. Deploy

### 6. After deploy

Your live app will be available on a Render URL like:

```text
https://sakuraxy-life-scan-x.onrender.com
```

## Important note

Chatbase identity verification must be signed on the server. This project does that in `server.js`.

For production, do not trust raw identity data directly from the browser. Build the JWT payload from your real authenticated server-side user session.
