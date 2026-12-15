import "dotenv/config";
import express from "express";
import helmet from "helmet";
import cors from "cors";
import { rateLimit } from "express-rate-limit";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { randomUUID } from "node:crypto";
import { planets, missions, universe, gallery, answer } from "./data.js";
const app = express(),
  env = process.env,
  db = !!env.MONGODB_URI;
const secret = env.JWT_SECRET || randomUUID();
if ((db && secret.length < 32) || (db && !env.JWT_SECRET))
  throw Error("Set JWT_SECRET to at least 32 random characters");
const User = mongoose.model(
  "User",
  new mongoose.Schema({
    _id: String,
    email: { type: String, unique: true },
    hash: String,
    profile: Object,
  }),
);
if (db) {
  await mongoose.connect(env.MONGODB_URI);
  await User.init();
}
const users = new Map();
const find = async (filter) =>
  db
    ? User.findOne(filter).lean()
    : [...users.values()].find((x) =>
        Object.entries(filter).every(([k, v]) => x[k] === v),
      );
app.use(
  helmet({ contentSecurityPolicy: false }),
  cors({ origin: env.CLIENT_ORIGIN || "http://localhost:5173" }),
  express.json({ limit: "128kb" }),
);
app.use("/api", rateLimit({ windowMs: 60000, limit: 100 }));
for (const [k, list] of Object.entries({
  planets,
  missions,
  universe,
  gallery,
})) {
  app.get("/api/" + k, (req, res) => res.json(list));
  app.get("/api/" + k + "/:id", (req, res) => {
    let x = list.find((x) => x.slug === req.params.id);
    return x ? res.json(x) : res.status(404).json({ error: "Unknown object" });
  });
}
app.get("/api/health", (req, res) =>
  res.json({
    storage: db ? "MongoDB" : "temporary",
    ai: env.GEMINI_API_KEY ? "configured" : "local",
  }),
);
const bad = (res) =>
  res.status(400).json({ error: "Check the submitted fields." });
const valid = (x, max) => typeof x === "string" && x.trim() && x.length <= max;
app.post(
  ["/api/auth/login", "/api/auth/register"],
  rateLimit({ windowMs: 60000, limit: 10 }),
  async (req, res) => {
    let { email, password, name } = req.body || {};
    if (
      !valid(email, 254) ||
      !/^\S+@\S+\.\S+$/.test(email) ||
      !valid(password, 72) ||
      password.length < 8 ||
      Buffer.byteLength(password) > 72
    )
      return bad(res);
    email = email.toLowerCase().trim();
    let u = await find({ email });
    if (req.path.endsWith("register")) {
      if (!valid(name, 40)) return bad(res);
      if (u) return res.status(409).json({ error: "Email already registered" });
      u = {
        _id: randomUUID(),
        email,
        hash: await bcrypt.hash(password, 11),
        profile: { name, seen: [], fav: [], chats: [], best: 0, score: null },
      };
      if (db) await User.create(u);
      else {
        if (await find({ email })) return bad(res);
        users.set(u._id, u);
      }
    } else if (!u || !(await bcrypt.compare(password, u.hash)))
      return res.status(401).json({ error: "Invalid credentials" });
    res.json({
      profile: u.profile,
      token: jwt.sign({ sub: u._id }, secret, { expiresIn: "2h" }),
    });
  },
);
async function auth(req, res, next) {
  let id;
  try {
    id = jwt.verify(req.headers.authorization?.split(" ")[1], secret).sub;
  } catch {
    return res.status(401).json({ error: "Sign in again" });
  }
  req.user = await find({ _id: id });
  if (!req.user) return res.sendStatus(401);
  next();
}
app.get(["/api/auth/me", "/api/user/profile"], auth, (req, res) =>
  res.json(req.user.profile),
);
app.patch("/api/user/profile", auth, async (req, res) => {
  const { name, seen, fav, chats, best, score } = req.body || {};
  if (
    !valid(name, 40) ||
    ![seen, fav].every(
      (arr) =>
        Array.isArray(arr) &&
        arr.length <= 100 &&
        arr.every((s) => valid(s, 80)),
    ) ||
    !Array.isArray(chats) ||
    chats.length > 30 ||
    !chats.every(
      (x) => valid(x?.q, 500) && valid(x?.a, 2500) && valid(x?.source, 32),
    ) ||
    ![best, score ?? 0].every((n) => Number.isInteger(n) && n >= 0 && n <= 5)
  )
    return bad(res);
  let profile = {
    name,
    seen,
    fav,
    chats: chats.map(({ q, a, source }) => ({ q, a, source })),
    best,
    score,
  };
  if (db) await User.updateOne({ _id: req.user._id }, { $set: { profile } });
  else req.user.profile = profile;
  res.json(profile);
});
app.post(
  "/api/ai/chat",
  rateLimit({ windowMs: 60000, limit: 12 }),
  async (req, res) => {
    let { q, history = [] } = req.body || {};
    if (
      !valid(q, 500) ||
      !Array.isArray(history) ||
      history.length > 4 ||
      !history.every((x) => valid(x?.q, 500) && valid(x?.a, 2500))
    )
      return bad(res);
    if (env.GEMINI_API_KEY)
      try {
        let r = await fetch(
          "https://generativelanguage.googleapis.com/v1beta/models/" +
            encodeURIComponent(env.GEMINI_MODEL || "gemini-2.5-flash") +
            ":generateContent",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": env.GEMINI_API_KEY,
            },
            signal: AbortSignal.timeout(13000),
            body: JSON.stringify({
              systemInstruction: {
                parts: [
                  {
                    text: "You are COSMO, a concise astronomy tutor. Respond only to space questions in plain text under 150 words.",
                  },
                ],
              },
              contents: [
                ...history.flatMap((x) => [
                  { role: "user", parts: [{ text: x.q }] },
                  { role: "model", parts: [{ text: x.a }] },
                ]),
                { role: "user", parts: [{ text: q }] },
              ],
            }),
          },
        );
        let a = (await r.json()).candidates?.[0]?.content?.parts?.[0]?.text;
        if (a) return res.json({ a: a.slice(0, 2500), source: "Gemini" });
      } catch {}
    res.json({ a: answer(q, history).slice(0, 2500), source: "Local guide" });
  },
);
app.use("/api", (req, res) =>
  res.status(404).json({ error: "Endpoint unavailable" }),
);
app.use(express.static("dist"));
app.use((err, req, res, next) =>
  res.status(err.status || 500).json({ error: "Unable to complete request" }),
);
app.listen(env.PORT || 3000, () =>
  console.log(
    "COSMOS ready · " +
      (db ? "MongoDB" : "Temporary accounts, cleared at restart"),
  ),
);
