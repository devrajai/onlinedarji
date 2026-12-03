"use client";

import { useState } from "react";
import { useLang } from "@/components/LangProvider";

type State = "idle" | "sending" | "done" | "error";

export default function AddShopClient() {
  const { t } = useLang();
  const [state, setState] = useState<State>("idle");
  const [form, setForm] = useState({
    name: "",
    type: "darzi",
    home_based: false,
    ladies_tailor: false,
    years_experience: "",
    phone: "",
    whatsapp: "",
    address: "",
    locality: "",
    pincode: "",
    landmark: "",
    specialties: "",
    open_hours: "",
    languages: "",
  });

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("sending");
    try {
      const res = await fetch("/api/shop-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      setState(res.ok ? "done" : "error");
    } catch {
      setState("error");
    }
  }

  const input =
    "w-full rounded-xl border border-black/20 bg-white px-4 py-3 text-base text-ink outline-none";
  const label = "block text-sm font-semibold text-ink mb-1.5";

  if (state === "done") {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="rounded-3xl border border-black/10 bg-surface p-10 shadow-sm">
          <p className="text-4xl">&#10003;</p>
          <h1 className="mt-4 text-2xl font-extrabold text-ink">
            {t("form.success")}
          </h1>
          <p className="mt-2 text-sm text-dim">{t("form.sub")}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-extrabold text-ink">{t("form.title")}</h1>
      <p className="mt-2 text-sm text-dim">{t("form.sub")}</p>

      <form onSubmit={submit} className="mt-8 space-y-5">
        <div>
          <label className={label} htmlFor="name">{t("form.name")}</label>
          <input
            id="name"
            className={input}
            value={form.name}
            onChange={(e) => set("name", e.target.value)}
            required
          />
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className={label} htmlFor="type">{t("form.type")}</label>
            <select
              id="type"
              className={input}
              value={form.type}
              onChange={(e) => set("type", e.target.value)}
            >
              <option value="darzi">Darzi</option>
              <option value="mochi">Mochi</option>
            </select>
          </div>
          <div>
            <label className={label} htmlFor="years">{t("form.years")}</label>
            <input
              id="years"
              type="number"
              min={0}
              className={input}
              value={form.years_experience}
              onChange={(e) => set("years_experience", e.target.value)}
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex items-center gap-3 rounded-xl border border-black/20 bg-white px-4 py-3 text-sm font-semibold text-ink">
            <input
              type="checkbox"
              checked={form.home_based}
              onChange={(e) => set("home_based", e.target.checked)}
              className="h-5 w-5"
            />
            {t("form.home")}
          </label>
          <label className="flex items-center gap-3 rounded-xl border border-black/20 bg-white px-4 py-3 text-sm font-semibold text-ink">
            <input
              type="checkbox"
              checked={form.ladies_tailor}
              onChange={(e) => set("ladies_tailor", e.target.checked)}
              className="h-5 w-5"
            />
            {t("form.ladies")}
          </label>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className={label} htmlFor="phone">{t("form.phone")}</label>
            <input
              id="phone"
              inputMode="tel"
              className={input}
              value={form.phone}
              onChange={(e) => set("phone", e.target.value)}
              required
            />
          </div>
          <div>
            <label className={label} htmlFor="wa">{t("form.whatsapp")}</label>
            <input
              id="wa"
              inputMode="tel"
              className={input}
              value={form.whatsapp}
              onChange={(e) => set("whatsapp", e.target.value)}
            />
          </div>
        </div>

        <div>
          <label className={label} htmlFor="address">{t("form.address")}</label>
          <input
            id="address"
            className={input}
            value={form.address}
            onChange={(e) => set("address", e.target.value)}
          />
        </div>

        <div className="grid gap-5 sm:grid-cols-3">
          <div>
            <label className={label} htmlFor="locality">{t("form.locality")}</label>
            <input
              id="locality"
              className={input}
              value={form.locality}
              onChange={(e) => set("locality", e.target.value)}
            />
          </div>
          <div>
            <label className={label} htmlFor="pincode">{t("form.pincode")}</label>
            <input
              id="pincode"
              inputMode="numeric"
              className={input}
              value={form.pincode}
              onChange={(e) => set("pincode", e.target.value)}
            />
          </div>
          <div>
            <label className={label} htmlFor="landmark">{t("form.landmark")}</label>
            <input
              id="landmark"
              className={input}
              value={form.landmark}
              onChange={(e) => set("landmark", e.target.value)}
            />
          </div>
        </div>

        <div>
          <label className={label} htmlFor="specialties">{t("form.specialties")}</label>
          <input
            id="specialties"
            className={input}
            placeholder="blouse, kurti, zip change"
            value={form.specialties}
            onChange={(e) => set("specialties", e.target.value)}
          />
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className={label} htmlFor="hours">{t("form.hours")}</label>
            <input
              id="hours"
              className={input}
              placeholder="10am-8pm"
              value={form.open_hours}
              onChange={(e) => set("open_hours", e.target.value)}
            />
          </div>
          <div>
            <label className={label} htmlFor="langs">{t("form.languages")}</label>
            <input
              id="langs"
              className={input}
              placeholder="Hindi, Gujarati"
              value={form.languages}
              onChange={(e) => set("languages", e.target.value)}
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={state === "sending"}
          className="w-full rounded-xl bg-clay px-6 py-4 text-lg font-bold text-white hover:brightness-110 disabled:opacity-60"
        >
          {state === "sending" ? "..." : t("form.submit")}
        </button>

        {state === "error" && (
          <p className="text-sm font-semibold text-clay">{t("form.error")}</p>
        )}
      </form>
    </div>
  );
}
