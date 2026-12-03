"use client";

import { useMemo, useState } from "react";
import { FilterKey, Shop, searchShops, stats } from "@/lib/shops";
import ShopCard from "@/components/ShopCard";
import { useLang } from "@/components/LangProvider";

const CHIPS: { key: FilterKey; label: string }[] = [
  { key: "all", label: "chips.all" },
  { key: "darzi", label: "chips.darzi" },
  { key: "mochi", label: "chips.mochi" },
  { key: "home", label: "chips.home" },
  { key: "ladies", label: "chips.ladies" },
  { key: "fitting", label: "chips.fitting" },
  { key: "festival", label: "chips.festival" },
];

export default function HomeClient({ shops }: { shops: Shop[] }) {
  const { t } = useLang();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<FilterKey>("all");

  const results = useMemo(
    () => searchShops(shops, { query, filter }),
    [shops, query, filter]
  );

  const s = useMemo(() => stats(shops), [shops]);

  return (
    <div>
      <section className="mx-auto max-w-6xl px-4 pt-10 sm:px-6">
        <div className="rounded-3xl border border-black/10 bg-surface p-6 shadow-sm sm:p-10">
          <p className="text-xs font-bold uppercase tracking-widest text-clay">
            {t("hero.eyebrow")}
          </p>
          <h1 className="mt-3 max-w-2xl text-3xl font-extrabold leading-tight text-ink sm:text-5xl">
            {t("hero.title")}
          </h1>
          <p className="mt-4 max-w-2xl text-base text-dim">{t("hero.sub")}</p>

          <form
            className="mt-7 flex max-w-xl gap-2 rounded-2xl border-2 border-black/20 bg-sand p-2"
            onSubmit={(e) => e.preventDefault()}
          >
            <label htmlFor="q" className="sr-only">
              {t("hero.searchPlaceholder")}
            </label>
            <input
              id="q"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("hero.searchPlaceholder")}
              className="min-w-0 flex-1 bg-transparent px-3 py-3 text-base outline-none placeholder:text-faint"
            />
            <button
              type="submit"
              className="rounded-xl bg-clay px-5 py-3 font-bold text-white hover:brightness-110"
            >
              {t("hero.searchBtn")}
            </button>
          </form>

          <p className="mt-4 text-xs text-faint">{t("hero.note")}</p>

          <dl className="mt-8 grid grid-cols-3 gap-4 border-t border-black/10 pt-6">
            <div>
              <dt className="text-xs text-dim">{t("stats.total")}</dt>
              <dd className="text-2xl font-extrabold text-ink">{s.total}</dd>
            </div>
            <div>
              <dt className="text-xs text-dim">{t("stats.verified")}</dt>
              <dd className="text-2xl font-extrabold text-ink">{s.verified}</dd>
            </div>
            <div>
              <dt className="text-xs text-dim">{t("stats.home")}</dt>
              <dd className="text-2xl font-extrabold text-ink">{s.home}</dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pt-8 sm:px-6">
        <div className="flex flex-wrap gap-2">
          {CHIPS.map((c) => {
            const active = filter === c.key;
            return (
              <button
                key={c.key}
                type="button"
                onClick={() => setFilter(c.key)}
                aria-pressed={active}
                className={
                  "rounded-full border px-4 py-2 text-sm font-semibold transition " +
                  (active
                    ? "border-clay bg-clay text-white"
                    : "border-black/20 bg-surface text-dim hover:border-clay hover:text-clay")
                }
              >
                {t(c.label)}
              </button>
            );
          })}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pt-8 sm:px-6">
        <div className="mb-4 flex items-baseline justify-between gap-3">
          <h2 className="text-xl font-extrabold text-ink">{t("results.title")}</h2>
          <span className="text-sm text-faint">
            {results.length} / {shops.length}
          </span>
        </div>

        {results.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-black/20 p-12 text-center text-dim">
            {t("results.empty")}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {results.map((shop) => (
              <ShopCard key={shop.id} shop={shop} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
