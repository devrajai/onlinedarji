import Link from "next/link";
import { notFound } from "next/navigation";
import { getAllShops, getShopById } from "@/lib/shops";
import { readJson } from "@/lib/store";
import ReviewForm from "@/components/ReviewForm";

export function generateStaticParams() {
  return getAllShops().map((s) => ({ id: s.id }));
}

type Review = {
  shop_id: string;
  name: string;
  rating: number;
  comment: string;
  date: string;
};

export default async function ShopPage({
  params,
}: {
  params: { id: string };
}) {
  const shop = getShopById(params.id);
  if (!shop) notFound();

  const allReviews = await readJson<Review[]>("reviews.json", []);
  const reviews = allReviews.filter((r) => r.shop_id === shop.id);
  const avg =
    reviews.length > 0
      ? reviews.reduce((a, r) => a + r.rating, 0) / reviews.length
      : 0;

  const pad = 0.004;
  const bbox = [
    shop.lon - pad,
    shop.lat - pad / 2,
    shop.lon + pad,
    shop.lat + pad / 2,
  ].join(",");
  const mapSrc =
    "https://www.openstreetmap.org/export/embed.html?bbox=" +
    encodeURIComponent(bbox) +
    "&layer=mapnik&marker=" +
    shop.lat +
    "," +
    shop.lon;

  const waNumber = shop.whatsapp.replace(/[^0-9]/g, "");

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <Link href="/" className="text-sm font-semibold text-clay hover:underline">
        &larr; Wapas
      </Link>

      <div className="mt-5 rounded-3xl border border-black/10 bg-surface p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-start gap-4">
          <span
            className={
              "grid h-16 w-16 place-items-center rounded-2xl text-2xl font-extrabold text-white " +
              (shop.type === "darzi" ? "bg-clay" : "bg-sage")
            }
          >
            {shop.name.charAt(0)}
          </span>
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-extrabold leading-tight text-ink sm:text-3xl">
              {shop.name}
            </h1>
            <p className="mt-1 text-sm text-dim">
              {shop.type === "darzi" ? "Darzi / Tailor" : "Mochi / Cobbler"}
              {" \u00b7 "}
              {shop.locality} {shop.pincode}
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {shop.verified && (
                <span className="rounded-md bg-sage-soft px-2 py-1 text-xs font-semibold text-sage">
                  Verified
                </span>
              )}
              {shop.home_based && (
                <span className="rounded-md bg-sage-soft px-2 py-1 text-xs font-semibold text-sage">
                  Ghar se kaam
                </span>
              )}
              {shop.ladies_tailor && (
                <span className="rounded-md bg-gold-soft px-2 py-1 text-xs font-semibold text-gold">
                  Ladies tailor
                </span>
              )}
              {shop.years_experience >= 20 && (
                <span className="rounded-md bg-clay-soft px-2 py-1 text-xs font-semibold text-clay">
                  {shop.years_experience} saal ka tajurba
                </span>
              )}
            </div>
          </div>
        </div>

        {shop.description && (
          <p className="mt-5 rounded-xl bg-sand p-4 text-sm leading-relaxed text-dim">
            {shop.description}
          </p>
        )}

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl bg-sand p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-dim">
              Kaam
            </p>
            <p className="mt-1 text-sm text-ink">
              {shop.specialties.join(" \u00b7 ")}
            </p>
          </div>
          <div className="rounded-xl bg-sand p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-dim">
              Rate
            </p>
            <p className="mt-1 text-sm font-semibold text-ink">{shop.rate_note}</p>
          </div>
          <div className="rounded-xl bg-sand p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-dim">
              Khulne ka samay
            </p>
            <p className="mt-1 text-sm text-ink">{shop.open_hours}</p>
          </div>
          <div className="rounded-xl bg-sand p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-dim">
              Bhasha
            </p>
            <p className="mt-1 text-sm text-ink">{shop.languages.join(", ")}</p>
          </div>
        </div>

        <div className="mt-4 rounded-xl bg-sand p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-dim">
            Pata
          </p>
          <p className="mt-1 text-sm text-ink">
            {shop.address}, {shop.locality} {shop.pincode}
            {shop.landmark ? " (" + shop.landmark + ")" : ""}
          </p>
        </div>

        <div className="mt-4 overflow-hidden rounded-xl border border-black/10">
          <iframe
            title={"Map of " + shop.name}
            src={mapSrc}
            className="h-64 w-full"
            loading="lazy"
          />
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <a
            href={"tel:" + shop.phone}
            className="flex-1 rounded-xl bg-clay px-5 py-4 text-center font-bold text-white hover:brightness-110"
          >
            Call karo
          </a>
          <a
            href={"https://wa.me/" + waNumber}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 rounded-xl bg-sage px-5 py-4 text-center font-bold text-white hover:brightness-110"
          >
            WhatsApp
          </a>
        </div>
      </div>

      <div className="mt-8 rounded-3xl border border-black/10 bg-surface p-6 shadow-sm">
        <div className="flex items-baseline justify-between">
          <h2 className="text-xl font-extrabold text-ink">Reviews</h2>
          {reviews.length > 0 && (
            <span className="text-sm font-semibold text-gold">
              {avg.toFixed(1)} / 5 ({reviews.length})
            </span>
          )}
        </div>

        {reviews.length === 0 ? (
          <p className="mt-3 text-sm text-dim">
            Abhi koi review nahi — pehla review aap do.
          </p>
        ) : (
          <ul className="mt-4 space-y-3">
            {reviews.map((r, i) => (
              <li key={i} className="rounded-xl bg-sand p-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-ink">{r.name}</span>
                  <span className="text-sm text-gold">
                    {"\u2605".repeat(r.rating)}
                  </span>
                </div>
                <p className="mt-1 text-sm text-dim">{r.comment}</p>
                <p className="mt-1 text-xs text-faint">{r.date}</p>
              </li>
            ))}
          </ul>
        )}

        <ReviewForm shopId={shop.id} />
      </div>
    </div>
  );
}
