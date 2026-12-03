"use client";

import { useLang } from "@/components/LangProvider";

export default function Footer() {
  const { t } = useLang();

  return (
    <footer className="mt-16 border-t border-black/10 py-10">
      <div className="mx-auto max-w-6xl px-4 text-center text-sm text-dim sm:px-6">
        <p className="font-semibold text-ink">{t("brand")}</p>
        <p className="mt-1">{t("footer.note")}</p>
        <p className="mt-3 text-xs text-faint">{t("footer.data")}</p>
      </div>
    </footer>
  );
}
