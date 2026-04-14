const path = require("path");
const express = require("express");
const jwt = require("jsonwebtoken");
require("dotenv").config();

const app = express();
const port = Number(process.env.PORT || 8000);
const identitySecret = process.env.CHATBOT_IDENTITY_SECRET;

app.use(express.json());
app.use(express.static(__dirname));

app.post("/api/chatbase-token", (req, res) => {
  if (!identitySecret) {
    return res.status(500).json({
      error: "Missing CHATBOT_IDENTITY_SECRET. Add it to your environment before using Chatbase identity."
    });
  }

  const incomingUser = req.body && typeof req.body === "object" ? req.body.user : null;
  if (!incomingUser || !incomingUser.user_id) {
    return res.status(400).json({
      error: "Missing user payload. A string user_id is required."
    });
  }

  // Demo note:
  // In production, never trust raw identity fields from the browser.
  // Build this payload from your real server-side auth session or database.
  const payload = {
    user_id: String(incomingUser.user_id),
    sub: String(incomingUser.user_id),
    email: incomingUser.email || undefined,
    name: incomingUser.name || undefined,
    phonenumber: incomingUser.phonenumber || undefined,
    stripe_accounts: Array.isArray(incomingUser.stripe_accounts) ? incomingUser.stripe_accounts : undefined,
    custom_attributes: incomingUser.custom_attributes && typeof incomingUser.custom_attributes === "object"
      ? incomingUser.custom_attributes
      : undefined
  };

  const token = jwt.sign(payload, identitySecret, {
    algorithm: "HS256",
    expiresIn: "1h"
  });

  return res.json({ token });
});

app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

app.listen(port, () => {
  console.log(`Sakuraxy server running on http://localhost:${port}`);
});
