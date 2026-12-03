"use client";

import Link from "next/link";
import { LANGS } from "@/lib/i18n";
import { useLang } from "@/components/LangProvider";

export default function Header() {
  const { lang, setLang, t } = useLang();

  return (
    <header className="sticky top-0 z-40 border-b border-black/10 bg-cream/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-clay text-lg font-bold text-white">
            OD
          </span>
          <span className="leading-tight">
            <span className="block text-lg font-extrabold text-ink">{t("brand")}</span>
            <span className="block text-xs text-dim">{t("tagline")}</span>
          </span>
        </Link>

        <div className="ml-auto flex items-center gap-2">
          <div className="flex overflow-hidden rounded-full border border-black/15 bg-surface text-xs font-semibold">
            {LANGS.map((l) => (
              <button
                key={l.code}
                type="button"
                onClick={() => setLang(l.code)}
                aria-pressed={lang === l.code}
                className={
                  "px-3 py-2 transition " +
                  (lang === l.code
                    ? "bg-clay text-white"
                    : "text-dim hover:text-ink")
                }
              >
                {l.label}
              </button>
            ))}
          </div>

          <Link
            href="/add-shop"
            className="rounded-full bg-sage px-4 py-2.5 text-sm font-bold text-white hover:brightness-105"
          >
            {t("nav.add")}
          </Link>
        </div>
      </div>
    </header>
  );
}
