"use client";

import { motion } from "framer-motion";
import { Gift, MessageCircleQuestion, Package, Store, Shapes } from "lucide-react";

export const STEPS = [
  { id: "app", label: "Your app", Icon: Store },
  { id: "kind", label: "Kind", Icon: Shapes },
  { id: "ask", label: "Ask", Icon: MessageCircleQuestion },
  { id: "results", label: "Results", Icon: Gift },
  { id: "webhooks", label: "Webhooks", Icon: Package },
];

/** `open` says which steps can be visited; `counts` puts a number on a step. */
export default function Steps({ step, open, counts, onStep }) {
  return (
    <nav aria-label="Steps">
      <ol className="flex gap-1 p-1.5 rounded-3xl bg-cyan-900">
        {STEPS.map(({ id, label, Icon }) => {
          const current = id === step;
          return (
            <li key={id} className="flex-1 min-w-0">
              <button
                type="button"
                aria-current={current ? "step" : undefined}
                disabled={!open[id]}
                onClick={() => onStep(id)}
                className={`relative w-full flex flex-col items-center gap-1 px-1 py-2.5 rounded-2xl text-xs font-bold cursor-pointer disabled:cursor-not-allowed ${
                  current ? "text-neutral-950" : open[id] ? "text-white hover:bg-cyan-800" : "text-cyan-200/60"
                }`}
              >
                {current && <motion.span layoutId="step" className="absolute inset-0 rounded-2xl bg-white" />}
                <Icon className="relative w-5 h-5" />
                <span className="relative">{label}</span>
                {counts[id] > 0 && (
                  <span className="absolute top-1 right-1 sm:right-3 min-w-5 px-1 rounded-full bg-rose-600 text-white text-center leading-5">
                    {counts[id]}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
