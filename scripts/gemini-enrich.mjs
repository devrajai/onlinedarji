#!/usr/bin/env node
/**
 * Enrich shop records with Gemini — BUILD TIME ONLY.
 *
 * What it does: adds a short `description` and a `tags` list to each shop,
 * written in simple Hinglish, using ONLY the facts already in the record.
 *
 * What it does NOT do: invent shops, phone numbers, addresses, ratings or
 * claims. The prompt forbids it, and the script only ever writes the two new
 * fields. Gemini is not a data source here.
 *
 * The website never calls Gemini at runtime. This runs in GitHub Actions, the
 * output is committed as static JSON, so the site works with zero API key and
 * zero cost even if the key is later removed or becomes paid.
 *
 * Usage:
 *   GEMINI_API_KEY=... node scripts/gemini-enrich.mjs
 *   GEMINI_MODEL=gemini-2.0-flash node scripts/gemini-enrich.mjs --force
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";

const KEY = process.env.GEMINI_API_KEY;
const MODEL = process.env.GEMINI_MODEL || "gemini-2.0-flash";
const FORCE = process.argv.includes("--force");
const PATH = "data/shops.json";

if (!existsSync(PATH)) {
  console.error("missing " + PATH);
  process.exit(1);
}

const shops = JSON.parse(readFileSync(PATH, "utf8"));

if (!KEY) {
  console.log("GEMINI_API_KEY not set — skipping enrichment. Site will use existing data.");
  process.exit(0);
}

const endpoint =
  "https://generativelanguage.googleapis.com/v1beta/models/" +
  MODEL +
  ":generateContent?key=" +
  encodeURIComponent(KEY);

function promptFor(shop) {
  const facts = {
    name: shop.name,
    type: shop.type,
    locality: shop.locality,
    pincode: shop.pincode,
    years_experience: shop.years_experience,
    specialties: shop.specialties,
    fitting_skill: shop.fitting_skill,
    rate_note: shop.rate_note,
    open_hours: shop.open_hours,
    languages: shop.languages,
    home_based: shop.home_based,
    ladies_tailor: shop.ladies_tailor,
  };
  return [
    "You are helping an Indian neighbourhood directory of tailors (darzi) and cobblers (mochi).",
    "Write a short description (max 25 words) and a tags list (max 5 short tags) for this shop.",
    "Use ONLY the facts given below. Do not invent services, prices, experience, phone numbers, awards or claims.",
    "Write the description in simple Hinglish (Hindi words in Latin script, like 'blouse fitting achhi hai').",
    "Tags must be short English/Hinglish words drawn from the facts, e.g. 'blouse', 'ghar se kaam', 'fitting expert'.",
    'Return ONLY minified JSON, no markdown: {"description":"...","tags":["..."]}',
    "FACTS: " + JSON.stringify(facts),
  ].join("\n");
}

async function enrich(shop) {
  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: promptFor(shop) }] }],
      generationConfig: { temperature: 0.2, maxOutputTokens: 220 },
    }),
  });

  if (!res.ok) {
    const detail = await res.text();
    throw new Error("HTTP " + res.status + " " + detail.slice(0, 200));
  }

  const data = await res.json();
  const text =
    data?.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("") || "";

  const match = text.match(/\{[\s\S]*\}/);
  if (!match) throw new Error("no JSON in response");

  const parsed = JSON.parse(match[0]);
  const description = String(parsed.description || "").slice(0, 300);
  const tags = Array.isArray(parsed.tags)
    ? parsed.tags.slice(0, 5).map((t) => String(t).slice(0, 30))
    : [];

  return { description, tags };
}

let changed = 0;
let failed = 0;

for (const shop of shops) {
  if (!FORCE && shop.description) continue;

  try {
    const { description, tags } = await enrich(shop);
    if (description) {
      shop.description = description;
      shop.tags = tags;
      changed++;
      console.log("ok   " + shop.id + " " + shop.name);
    }
  } catch (err) {
    failed++;
    console.warn("fail " + shop.id + ": " + err.message);
  }

  await new Promise((r) => setTimeout(r, 400));
}

writeFileSync(PATH, JSON.stringify(shops, null, 2) + "\n", "utf8");
console.log("done. updated " + changed + ", failed " + failed + ", total " + shops.length);

if (failed > 0 && changed === 0) process.exit(1);
