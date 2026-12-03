# Online Darzi

Apne mohalle ke **darzi** (tailor) aur **mochi** (cobbler) — ek jagah. Log apne ilaake ke kaarigar dhoondh ke seedha **call ya WhatsApp** kar sakte hain. Koi app nahi, koi booking nahi, koi login nahi.

Live: _Vercel pe deploy hone ke baad link yahan aayega._

---

## Yeh site bina API key chalti hai

Shop ka data `data/shops.json` mein static hai. Website build hoke static JSON padhti hai — runtime pe **koi API, koi key, koi cost nahi**. Kal Gemini ka key paid ho jaye ya hat jaye, site waise hi chalti rahegi.

Gemini ka use **sirf build-time enrichment** ke liye hai (description + tags), GitHub Actions ke andar. Woh key site ke code mein kabhi nahi jaati.

---

## Stack

- Next.js 14 (App Router) + TypeScript
- Tailwind CSS
- Leaflet-free map: OpenStreetMap embed iframe (no key)
- Data: `data/shops.json` (static)
- Deploy: Vercel

## Local development

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build
```

## Project structure

```
app/
  page.tsx                  home (search + filter + grid)
  shop/[id]/page.tsx        shop profile, map, reviews
  add-shop/page.tsx         owner form
  api/shop-request/route.ts form submissions -> data/requests.json
  api/review/route.ts       reviews -> data/reviews.json
components/                 Header, Footer, ShopCard, HomeClient, forms
lib/shops.ts                types + search/filter helpers
lib/i18n.ts                 EN / Hindi / Gujarati strings
lib/store.ts                JSON read/append helpers
data/shops.json             the shop database (static)
scripts/csv-to-json.mjs     field CSV -> data/shops.json
scripts/gemini-enrich.mjs   build-time enrichment (needs GEMINI_API_KEY)
.github/workflows/          runs enrichment on data changes
docs/                       playbook, Vadodara kit, Jules prompts
data-collection/            OSM + Google Places seed scripts
design/demo.html            original UI mockup
```

---

## Data

`data/shops.json` currently holds **12 sample shops** in Vadodara localities. They are illustrative — names and phone numbers are placeholders, not real businesses.

To replace them with real collected data:

```bash
node scripts/csv-to-json.mjs data-collection/field_survey_template.csv data/shops.json
```

The CSV columns map to the shop schema:

| Field | Notes |
|---|---|
| `shop_id`, `name`, `type` | `type` is `darzi` or `mochi` |
| `home_based`, `ladies_tailor` | yes/no |
| `years_experience`, `phone`, `whatsapp` | |
| `address`, `locality`, `pincode`, `landmark`, `lat`, `lon` | |
| `specialties` | separated by `;` or `,` |
| `fitting_skill_1_5` | 1-5, our own assessment |
| `rate_card_note`, `open_hours`, `languages` | |
| `status` | `verified`, `pending`, `closed` |

## Gemini enrichment (optional)

The `GEMINI_API_KEY` repo secret is used only by `.github/workflows/gemini-enrich.yml`. On a change to `data/shops.json` it adds a short `description` and `tags` to each shop and commits the result.

The script **discovers the model at runtime** — it asks the API which `flash` models exist and walks down the list when one is retired (404), out of quota (429) or unavailable (5xx). So when Google retires a model, the workflow keeps working without a code change. It currently resolves to `gemini-3.5-flash-lite` on this key.

```bash
GEMINI_API_KEY=... node scripts/gemini-enrich.mjs
```

**Gemini is not a data source.** It does not know real shops, phone numbers or addresses, and asking it to "collect" them would produce convincing-looking fake listings. The script only ever writes `description` and `tags`, and the prompt forbids inventing facts.

## Known limitations (v1)

- No database. Form submissions and reviews are written to JSON files on disk. That works locally and on a long-running server, but **on Vercel the filesystem is ephemeral** — writes won't persist. Move to a database before taking real submissions.
- No auth or admin panel. Submissions stay `pending` in `data/requests.json` until reviewed by hand.
- Reviews are user-entered and unmoderated.

## Roadmap

- [ ] Replace sample data with verified Vadodara field data
- [ ] Database + admin review queue
- [ ] Owner consent records
- [ ] City-by-city expansion

## Data collection

See `docs/data-collection-playbook.docx` and `docs/vadodara_data_kit.txt`. Short version:

- **OpenStreetMap** — free, legal, but Vadodara has zero tailor/cobbler records (verified).
- **Google Places API** — allowed seed, but terms restrict storing it as a permanent database.
- **Field collection** — the only source for home-based tailors, real rates and consent.
- **Scraping Google Maps or Justdial** — not allowed. Don't.

---

## Note

This project lists real people's business contact details. State a clear purpose, keep consent records, honour deletion requests, and take legal advice before scaling data collection.
