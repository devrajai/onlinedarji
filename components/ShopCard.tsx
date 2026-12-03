"use client";

import Link from "next/link";
import { Shop } from "@/lib/shops";
import { useLang } from "@/components/LangProvider";

function Stars({ value }: { value: number }) {
  return (
    <span className="text-sm font-semibold text-gold" aria-label={value + " out of 5"}>
      {"\u2605".repeat(Math.max(0, Math.min(5, value)))}
      <span className="text-faint">{"\u2606".repeat(Math.max(0, 5 - value))}</span>
    </span>
  );
}

export default function ShopCard({ shop }: { shop: Shop }) {
  const { t } = useLang();

  const waNumber = shop.whatsapp.replace(/[^0-9]/g, "");

  return (
    <article className="flex h-full flex-col gap-3 rounded-2xl border border-black/10 bg-surface p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-start gap-3">
        <span
          className={
            "grid h-12 w-12 shrink-0 place-items-center rounded-xl text-lg font-extrabold text-white " +
            (shop.type === "darzi" ? "bg-clay" : "bg-sage")
          }
        >
          {shop.name.charAt(0)}
        </span>
        <div className="min-w-0">
          <Link href={"/shop/" + shop.id} className="block text-lg font-bold leading-tight text-ink hover:text-clay">
            {shop.name}
          </Link>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
            {shop.verified ? (
              <span className="font-semibold text-sage">{t("card.verified")}</span>
            ) : (
              <span className="text-faint">{t("card.new")}</span>
            )}
            <Stars value={shop.fitting_skill} />
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {shop.years_experience >= 20 && (
          <span className="rounded-md bg-clay-soft px-2 py-1 text-xs font-semibold text-clay">
            {shop.years_experience} {t("card.years")}
          </span>
        )}
        {shop.home_based && (
          <span className="rounded-md bg-sage-soft px-2 py-1 text-xs font-semibold text-sage">
            {t("chips.home")}
          </span>
        )}
        {shop.ladies_tailor && (
          <span className="rounded-md bg-gold-soft px-2 py-1 text-xs font-semibold text-gold">
            {t("chips.ladies")}
          </span>
        )}
        {shop.fitting_skill >= 4 && (
          <span className="rounded-md bg-gold-soft px-2 py-1 text-xs font-semibold text-gold">
            {t("chips.fitting")}
          </span>
        )}
      </div>

      {shop.description && (
        <p className="line-clamp-2 text-xs leading-relaxed text-dim">
          {shop.description}
        </p>
      )}

      <div className="space-y-1 text-sm text-dim">
        <p>
          {shop.locality} &middot; {shop.pincode}
        </p>
        <p className="text-xs">
          {shop.specialties.slice(0, 3).join(" \u00b7 ")}
        </p>
        <p className="text-xs font-semibold text-ink">{shop.rate_note}</p>
      </div>

      <div className="mt-auto flex gap-2 pt-1">
        <a
          href={"tel:" + shop.phone}
          className="flex-1 rounded-xl bg-clay px-3 py-3 text-center text-sm font-bold text-white hover:brightness-110"
        >
          {t("card.call")}
        </a>
        <a
          href={"https://wa.me/" + waNumber}
          target="_blank"
          rel="noopener noreferrer"
          className="flex-1 rounded-xl bg-sage px-3 py-3 text-center text-sm font-bold text-white hover:brightness-110"
        >
          {t("card.whatsapp")}
        </a>
      </div>
    </article>
  );
}
