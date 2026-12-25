"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Layers } from "lucide-react";
import { API_AUTH } from "@/api";
import { FilmMap } from "@/scenes";
import { FILMS } from "@/scenes/films";

const GoogleLogo = () => (
  <svg viewBox="0 0 48 48" className="w-5 h-5" aria-hidden="true">
    <path
      fill="#EA4335"
      d="M24 9.5c3.5 0 6.7 1.2 9.2 3.6l6.9-6.9C35.9 2.4 30.5 0 24 0 14.6 0 6.5 5.4 2.6 13.2l8 6.2C12.4 13.7 17.7 9.5 24 9.5z"
    />
    <path
      fill="#4285F4"
      d="M47 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.9c-.6 3-2.3 5.5-4.8 7.2l7.7 6C44.4 38 47 31.8 47 24.5z"
    />
    <path fill="#FBBC05" d="M10.5 28.6a14.5 14.5 0 0 1 0-9.2l-8-6.2a24 24 0 0 0 0 21.6l8-6.2z" />
    <path
      fill="#34A853"
      d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.7-6c-2.2 1.5-4.9 2.3-8.2 2.3-6.3 0-11.6-4.2-13.5-9.9l-8 6.2C6.5 42.6 14.6 48 24 48z"
    />
  </svg>
);

/** Shared frame for the sign-in and sign-up pages: the form beside a live map. */
export default function AuthCard({ title, children, switchText, switchTo, switchLabel }) {
  const [film, setFilm] = useState(3);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => setFilm((i) => (i + 11) % FILMS.length), 4000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="min-h-screen grid lg:grid-cols-[minmax(440px,1fr)_1.4fr] font-third bg-white">
      <main className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-sm">
          <Link href="/" className="inline-flex items-center gap-3 mb-10">
            <span className="w-11 h-11 bg-gradient-to-br from-rose-700 via-neutral-900 to-cyan-700 rounded-2xl flex items-center justify-center">
              <Layers className="w-6 h-6 text-white" />
            </span>
            <span className="text-2xl font-extrabold text-neutral-950 font-main">AiREC</span>
          </Link>
          <h1 className="text-4xl font-bold font-main text-neutral-950 mb-8">{title}</h1>

          {children}

          <div className="flex items-center gap-3 my-6 text-xs text-slate-500">
            <span className="flex-1 h-px bg-slate-200" />
            OR
            <span className="flex-1 h-px bg-slate-200" />
          </div>
          <a
            href={`${API_AUTH}/auth/google`}
            className="w-full flex items-center justify-center gap-3 px-6 py-3 border border-slate-300 rounded-2xl text-sm font-bold text-slate-700 hover:bg-slate-50"
          >
            <GoogleLogo />
            Continue with Google
          </a>

          <p className="mt-6 text-sm text-slate-600">
            {switchText}{" "}
            <Link href={switchTo} className="font-semibold text-rose-700 hover:text-rose-900">
              {switchLabel}
            </Link>
          </p>
        </div>
      </main>
      <aside className="hidden lg:block p-4">
        <div className="sticky top-4 h-[calc(100vh-2rem)] rounded-3xl overflow-hidden bg-gradient-to-br from-rose-100 via-white to-cyan-100">
          <FilmMap selected={film} onSelect={setFilm} className="h-full" />
        </div>
      </aside>
    </div>
  );
}
