"use client";

import { useState } from "react";

export default function ReviewForm({ shopId }: { shopId: string }) {
  const [name, setName] = useState("");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">(
    "idle"
  );

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !comment.trim()) return;
    setState("sending");
    try {
      const res = await fetch("/api/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ shop_id: shopId, name, rating, comment }),
      });
      setState(res.ok ? "done" : "error");
      if (res.ok) {
        setName("");
        setComment("");
        setRating(5);
      }
    } catch {
      setState("error");
    }
  }

  if (state === "done") {
    return (
      <p className="mt-6 rounded-xl bg-sage-soft p-4 text-sm font-semibold text-sage">
        Dhanyavaad! Aapka review aa gaya.
      </p>
    );
  }

  return (
    <form onSubmit={submit} className="mt-6 space-y-3 border-t border-black/10 pt-6">
      <h3 className="font-bold text-ink">Review do</h3>
      <div className="flex gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Aapka naam"
          className="flex-1 rounded-xl border border-black/20 bg-white px-4 py-3 text-sm"
          required
        />
        <select
          value={rating}
          onChange={(e) => setRating(Number(e.target.value))}
          className="rounded-xl border border-black/20 bg-white px-3 py-3 text-sm"
          aria-label="Rating"
        >
          {[5, 4, 3, 2, 1].map((n) => (
            <option key={n} value={n}>
              {n} star
            </option>
          ))}
        </select>
      </div>
      <textarea
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder="Kaam kaisa laga?"
        rows={3}
        className="w-full rounded-xl border border-black/20 bg-white px-4 py-3 text-sm"
        required
      />
      <button
        type="submit"
        disabled={state === "sending"}
        className="rounded-xl bg-clay px-6 py-3 font-bold text-white disabled:opacity-60"
      >
        {state === "sending" ? "Bhej rahe hain..." : "Bhej do"}
      </button>
      {state === "error" && (
        <p className="text-sm font-semibold text-clay">
          Kuch gadbad ho gayi. Dobara try karo.
        </p>
      )}
    </form>
  );
}
