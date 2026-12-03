#!/usr/bin/env node
/**
 * Convert a collected CSV into data/shops.json.
 *
 * Usage:
 *   node scripts/csv-to-json.mjs field_survey.csv data/shops.json
 *
 * The CSV must have a header row. Columns that match the shop schema are used;
 * anything else is ignored. Rows are validated and bad rows are skipped with a
 * warning. No network, no API key needed.
 */
import { readFileSync, writeFileSync } from "node:fs";

const [, , inPath = "field_survey.csv", outPath = "data/shops.json"] = process.argv;

function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        quoted = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      quoted = true;
    } else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

const raw = readFileSync(inPath, "utf8");
const rows = parseCsv(raw);
if (rows.length < 2) {
  console.error("CSV has no data rows:", inPath);
  process.exit(1);
}

const header = rows[0].map((h) => h.trim());
const idx = (name) => header.indexOf(name);

const list = (v) =>
  String(v || "")
    .split(/[;,]/)
    .map((s) => s.trim())
    .filter(Boolean);

const bool = (v) => /^(y|yes|true|1|haan|હા|हाँ)$/i.test(String(v || "").trim());

const shops = [];
for (const r of rows.slice(1)) {
  const get = (name) => (idx(name) >= 0 ? (r[idx(name)] || "").trim() : "");

  const id = get("shop_id") || get("id");
  const name = get("name");
  const type = (get("type") || "darzi").toLowerCase();

  if (!id || !name) {
    console.warn("skip row (missing id/name):", name || "(blank)");
    continue;
  }
  if (type !== "darzi" && type !== "mochi") {
    console.warn("skip row (bad type):", id, type);
    continue;
  }

  const phone = get("phone").replace(/\s+/g, "");
  const whatsapp = (get("whatsapp") || phone).replace(/\s+/g, "");

  shops.push({
    id,
    name,
    type,
    home_based: bool(get("home_based")),
    ladies_tailor: bool(get("ladies_tailor")),
    years_experience: Number(get("years_experience") || 0) || 0,
    phone,
    whatsapp,
    address: get("address"),
    locality: get("locality"),
    pincode: get("pincode"),
    landmark: get("landmark"),
    lat: Number(get("lat") || 0) || 0,
    lon: Number(get("lon") || 0) || 0,
    specialties: list(get("specialties")),
    fitting_skill: Math.min(5, Math.max(1, Number(get("fitting_skill_1_5") || get("fitting_skill") || 3))),
    rate_note: get("rate_card_note") || get("rate_note"),
    open_hours: get("open_hours"),
    languages: list(get("languages")),
    photo_urls: list(get("photo_shop")),
    verified: get("status").toLowerCase() === "verified",
    status: ["verified", "pending", "closed"].includes(get("status").toLowerCase())
      ? get("status").toLowerCase()
      : "pending",
  });
}

writeFileSync(outPath, JSON.stringify(shops, null, 2) + "\n", "utf8");
console.log("wrote " + shops.length + " shops to " + outPath);
