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
 * Model selection is dynamic: it asks the API which models are available and
 * picks the newest "flash" model. That way the workflow keeps working when
 * Google retires a model, without touching this file.
 *
 * Usage:
 *   GEMINI_API_KEY=... node scripts/gemini-enrich.mjs
 *   GEMINI_MODEL=gemini-x-flash node scripts/gemini-enrich.mjs --force
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";

const KEY = process.env.GEMINI_API_KEY;
const FORCE = process.argv.includes("--force");
const PATH = "data/shops.json";
const API = "https://generativelanguage.googleapis.com/v1beta";

const FALLBACK_MODELS = [
  "gemini-3.8-flash",
  "gemini-2.5-flash",
  "gemini-2.0-flash",
  "gemini-1.5-flash",
];

if (!existsSync(PATH)) {
  console.error("missing " + PATH);
  process.exit(1);
}

const shops = JSON.parse(readFileSync(PATH, "utf8"));

if (!KEY) {
  console.log(
    "GEMINI_API_KEY not set — skipping enrichment. Site keeps using existing data."
  );
  process.exit(0);
}

/** Ask the API which flash models exist, newest version first. */
async function discoverModels() {
  try {
    const res = await fetch(
      API + "/models?key=" + encodeURIComponent(KEY) + "&pageSize=1000"
    );
    if (!res.ok) return [];
    const data = await res.json();
    const names = (data.models || [])
      .filter((m) =>
        (m.supportedGenerationMethods || []).includes("generateContent")
      )
      .map((m) => String(m.name || "").replace(/^models\//, ""))
      .filter((n) => n.includes("flash"))
      .filter((n) => !n.includes("image") && !n.includes("tts"));

    const version = (n) => {
      const m = n.match(/gemini-(\d+)(?:\.(\d+))?/);
      return m ? parseFloat(m[1] + "." + (m[2] || "0")) : 0;
    };

    return names.sort((a, b) => version(b) - version(a));
  } catch {
    return [];
  }
}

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

async function callModel(model, shop) {
  const res = await fetch(
    API + "/models/" + model + ":generateContent?key=" + encodeURIComponent(KEY),
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: promptFor(shop) }] }],
        generationConfig: { temperature: 0.2, maxOutputTokens: 800 },
      }),
    }
  );

  if (!res.ok) {
    const detail = await res.text();
    const err = new Error("HTTP " + res.status + " " + detail.slice(0, 160));
    err.status = res.status;
    throw err;
  }

  const data = await res.json();
  const text =
    data?.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("") ||
    "";

  // Strip markdown fences, then try to read the JSON object.
  const cleaned = text.replace(/```json/gi, "").replace(/```/g, "").trim();
  const match = cleaned.match(/\{[\s\S]*\}/);

  if (match) {
    try {
      const parsed = JSON.parse(match[0]);
      const description = String(parsed.description || "").trim();
      if (description) {
        return {
          description: description.slice(0, 300),
          tags: Array.isArray(parsed.tags)
            ? parsed.tags.slice(0, 5).map((t) => String(t).slice(0, 30))
            : [],
        };
      }
    } catch {
      /* fall through to raw text */
    }
  }

  // Model replied in prose instead of JSON — keep the prose rather than fail.
  const prose = cleaned.replace(/\s+/g, " ").trim();
  if (prose.length >= 15) {
    return { description: prose.slice(0, 300), tags: [] };
  }

  throw new Error("empty response (" + text.length + " chars)");
}

// Build the model queue: explicit env, then discovered, then known fallbacks.
let modelQueue = [];
if (process.env.GEMINI_MODEL) {
  modelQueue.push(process.env.GEMINI_MODEL);
}
const discovered = await discoverModels();
modelQueue = [...new Set([...modelQueue, ...discovered, ...FALLBACK_MODELS])];

console.log("model queue: " + modelQueue.slice(0, 5).join(" -> "));

let activeModel = null;
let changed = 0;
let failed = 0;
let quotaBlocked = false;

const startedAt = Date.now();
const TIME_BUDGET_MS = 100000; // stop early rather than burn runner minutes

for (const shop of shops) {
  if (quotaBlocked) break;
  if (Date.now() - startedAt > TIME_BUDGET_MS) {
    console.warn("time budget reached - stopping. Remaining shops stay as-is.");
    break;
  }
  if (!FORCE && shop.description) continue;

  // Always try the model that last worked first, then walk the rest.
  const candidates = activeModel
    ? [activeModel, ...modelQueue.filter((m) => m !== activeModel)]
    : modelQueue;

  let done = false;
  let sawQuota = false;

  for (const model of candidates) {
    try {
      const { description, tags } = await callModel(model, shop);
      if (description) {
        shop.description = description;
        shop.tags = tags;
        changed++;
        if (model !== activeModel) {
          activeModel = model;
          console.log("using model: " + model);
        }
        console.log("ok   " + shop.id + " " + shop.name);
        done = true;
      }
      break;
    } catch (err) {
      if (err.status === 429) {
        sawQuota = true;
        continue;
      }
      if (err.status === 404 || err.status === 400 || err.status === 500 || err.status === 503) {
        continue;
      }
      console.warn("fail " + shop.id + ": " + err.message);
      break;
    }
  }

  if (!done) {
    failed++;
    if (sawQuota) {
      quotaBlocked = true;
      console.warn(
        "quota exhausted on every available model - stopping early. " +
          "The website keeps working with the existing data."
      );
    }
  }

  await new Promise((r) => setTimeout(r, 700));
}

writeFileSync(PATH, JSON.stringify(shops, null, 2) + "\n", "utf8");
console.log(
  "done. model=" + (activeModel || "none") + " updated=" + changed + " failed=" + failed + " total=" + shops.length
);

if (changed === 0) {
  console.warn(
    "Enrichment skipped: no model could be used with this key right now " +
      "(quota, availability or retirement). This is not a build failure - " +
      "the website runs entirely from data/shops.json with no API key."
  );
}
process.exit(0);
