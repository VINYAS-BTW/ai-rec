"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { motion, useMotionValueEvent, useScroll } from "framer-motion";
import { ArrowRight, Check, Menu, Shuffle, X } from "lucide-react";
import Tilt from "@/components/Tilt";
import { useGuard } from "@/context/AuthContext";
import { BlockField, FilmMap, ModelYard, PipelineScene, VersionPodium } from "@/scenes";
import { closest, FILMS } from "@/scenes/films";

const NAV_LINKS = [
  { name: "How it works", href: "#how-it-works" },
  { name: "Features", href: "#features" },
  { name: "API", href: "#api" },
];

const STEPS = [
  {
    title: "Upload your data",
    text: "Bring a CSV of your items, your users' ratings, or both, and say which column to recommend.",
    points: ["Any CSV with a header row", "Map columns in the browser", "Sample datasets included"],
  },
  {
    title: "Train a model",
    text: "AiREC picks the model type that fits your files, then learns which items belong together.",
    points: ["Four model types", "Status updates while it trains", "Retrain in one click"],
  },
  {
    title: "Call the API",
    text: "Register your app to get an API key, then ask for a ranked list from your own code.",
    points: ["One REST endpoint", "An API key for each app", "Results also sent to your webhook"],
  },
];

const FEATURES = [
  ["A/B experiments", "Split users between two variants and compare click rate, conversion rate and lift."],
  ["Usage analytics", "See how many requests each application makes and which ones are busiest."],
  ["Logistics & supply chain", "Prebuilt models for carriers, lanes, warehouses, suppliers, materials and SKUs."],
  ["Ask in plain words", "Tell the chat agent what you need and it turns your message into a recommendation request."],
];

const MODELS = {
  content: {
    label: "Content-based",
    title: "Recommend similar items",
    text: "Compares item attributes to find similar ones. Works without any user history.",
    points: ["Needs only an items file", "Works for brand-new users"],
    input: '"item_title": "The Matrix"',
  },
  collaborative: {
    label: "Collaborative",
    title: "Learn from user behaviour",
    text: "Uses ratings to find what people with similar taste liked.",
    points: ["Needs only a ratings file", "Improves as ratings grow"],
    input: '"user_id": "U0001"',
  },
  hybrid: {
    label: "Hybrid",
    title: "Combine both",
    text: "Matches on item attributes and takes the average rating into account.",
    points: ["Needs items and ratings files", "Filter by any item attribute"],
    input: '"item_title": "The Matrix"',
  },
  parameter_driven: {
    label: "Parameter-driven",
    title: "Match on chosen values",
    text: "Pick a target column and get the values that match closest.",
    points: ["Needs a single file", "Works with any kind of data"],
    input: '"filters": {"genre": "Drama"}',
  },
};

const TEAM = ["Rohit R Bhat", "Sai Vinyas BS", "Saiyam Jn", "Sourabh Katti"];
const TOUR_MS = 3800;

const PRIMARY_LINK =
  "font-sec rounded-full font-bold bg-gradient-to-br from-rose-900 via-neutral-900 to-cyan-900 hover:from-rose-700 hover:to-cyan-700 text-white transition-colors";

const Points = ({ items }) => (
  <ul className="space-y-3">
    {items.map((item) => (
      <li key={item} className="flex items-start gap-3 font-third text-gray-700">
        <Check className="w-5 h-5 mt-0.5 text-rose-600 shrink-0" />
        {item}
      </li>
    ))}
  </ul>
);

function Nav() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, "change", (y) => setScrolled(y > 20));

  return (
    <nav
      className={`fixed top-2 inset-x-3 sm:inset-x-6 z-50 rounded-3xl border transition-colors duration-300 ${
        scrolled || menuOpen ? "bg-white/90 backdrop-blur-xl border-gray-200 shadow-lg" : "border-transparent"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <a
          href="#top"
          className="font-main text-2xl font-bold bg-gradient-to-r from-rose-900 to-cyan-950 bg-clip-text text-transparent"
        >
          AiREC
        </a>
        <div className="hidden lg:flex items-center gap-8">
          {NAV_LINKS.map(({ name, href }) => (
            <a key={name} href={href} className="font-sec text-sm font-medium text-gray-700 hover:text-rose-700">
              {name}
            </a>
          ))}
        </div>
        <div className="hidden lg:flex items-center gap-3">
          <Link href="/login" className="font-sec px-5 py-2.5 text-sm font-medium text-gray-700 hover:text-gray-950">
            Log in
          </Link>
          <Link href="/signup" className={`${PRIMARY_LINK} px-6 py-2.5 text-sm`}>
            Get started
          </Link>
        </div>
        <button
          type="button"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          className="lg:hidden p-2 text-gray-700"
        >
          {menuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>
      {menuOpen && (
        <div className="lg:hidden px-6 pb-6 pt-2 space-y-4 font-sec">
          {NAV_LINKS.map(({ name, href }) => (
            <a key={name} href={href} onClick={() => setMenuOpen(false)} className="block font-medium text-gray-700">
              {name}
            </a>
          ))}
          <Link href="/login" className="block px-5 py-3 text-center text-sm border border-gray-300 rounded-full">
            Log in
          </Link>
          <Link href="/signup" className={`${PRIMARY_LINK} block px-6 py-3 text-center text-sm`}>
            Get started
          </Link>
        </div>
      )}
    </nav>
  );
}

function Hero() {
  const [film, setFilm] = useState(0);
  const [touring, setTouring] = useState(true);
  const matches = useMemo(() => closest(film), [film]);

  // Move through a few films until the visitor picks one.
  useEffect(() => {
    if (!touring || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => setFilm((i) => (i + 11) % FILMS.length), TOUR_MS);
    return () => clearInterval(timer);
  }, [touring]);

  const pick = (index) => {
    setTouring(false);
    setFilm(index);
  };

  return (
    <section
      id="top"
      className="relative overflow-hidden bg-gradient-to-br from-rose-100 via-white to-cyan-100 lg:h-[100svh] lg:min-h-[680px]"
    >
      <div className="relative z-10 pointer-events-none max-w-7xl mx-auto px-5 sm:px-10 pt-32 lg:pt-0 lg:h-full flex flex-col justify-center">
        <motion.div
          initial={{ y: 28 }}
          animate={{ y: 0 }}
          transition={{ duration: 0.7, ease: "easeOut" }}
          className="max-w-xl space-y-7"
        >
          <h1 className="font-main text-[2.6rem] sm:text-6xl xl:text-7xl font-extrabold tracking-tight leading-[1.04] text-neutral-950 text-balance">
            Build powerful <span className="text-rose-700">recommendation</span> engines
          </h1>
          <p className="font-sec text-lg text-gray-700 max-w-md leading-relaxed">
            Upload your data, train a model and serve recommendations through an API, all from one place.
          </p>
          <div className="pointer-events-auto flex flex-wrap items-center gap-3">
            <Link href="/signup" className={`${PRIMARY_LINK} group px-8 py-4 text-lg flex items-center gap-3`}>
              Get started
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </Link>
            <a
              href="#how-it-works"
              className="font-sec px-8 py-4 rounded-full text-lg font-bold border-2 border-cyan-900 text-gray-800 bg-white/80 hover:border-rose-500"
            >
              See how it works
            </a>
          </div>
        </motion.div>
      </div>

      <div className="relative h-[440px] sm:h-[540px] lg:absolute lg:h-auto lg:inset-0">
        <FilmMap beside selected={film} onSelect={pick} className="h-full" />
      </div>

      <div className="relative z-10 mx-5 mb-8 lg:m-0 lg:absolute lg:right-8 lg:bottom-8 lg:w-72 bg-white/90 backdrop-blur rounded-3xl border border-rose-100 shadow-lg p-5 font-third">
        <div className="flex items-start justify-between gap-3">
          <p className="text-sm text-gray-600">
            Closest to
            <strong className="block font-main text-lg leading-tight text-neutral-950">{FILMS[film].title}</strong>
          </p>
          <button
            type="button"
            aria-label="Pick another film"
            title="Pick another film"
            onClick={() => pick((film + 17) % FILMS.length)}
            className="p-2.5 rounded-full bg-neutral-900 hover:bg-rose-800 text-white cursor-pointer transition-colors"
          >
            <Shuffle className="w-4 h-4" />
          </button>
        </div>
        <ol className="mt-3 flex flex-wrap gap-1.5">
          {matches.map((i) => (
            <li key={i}>
              <button
                type="button"
                onClick={() => pick(i)}
                className="px-2.5 py-1 rounded-full bg-rose-50 hover:bg-rose-100 text-xs font-bold text-rose-900 cursor-pointer"
              >
                {FILMS[i].title}
              </button>
            </li>
          ))}
        </ol>
        <p className="mt-3 text-xs text-gray-600">An example catalog. Click a film, or drag to turn the map.</p>
      </div>
    </section>
  );
}

function HowItWorks() {
  const sectionRef = useRef(null);
  const stageRef = useRef(0);
  const [step, setStep] = useState(0);
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start start", "end end"] });

  // Hold each stage for a while, and move between them in the gaps.
  useMotionValueEvent(scrollYProgress, "change", (p) => {
    const ramp = (from, to) => Math.min(Math.max((p - from) / (to - from), 0), 1);
    stageRef.current = ramp(0.2, 0.42) + ramp(0.62, 0.84);
    setStep(Math.round(stageRef.current));
  });

  const goTo = (index) => {
    const { offsetTop, offsetHeight } = sectionRef.current;
    window.scrollTo({ top: offsetTop + (offsetHeight - window.innerHeight) * [0.08, 0.52, 0.95][index] });
  };

  return (
    <section id="how-it-works" ref={sectionRef} className="relative h-[320vh]">
      <div className="sticky top-0 h-[100svh] flex flex-col lg:flex-row lg:items-center max-w-7xl mx-auto px-5 sm:px-10 pt-24 lg:pt-16 pb-6 gap-4 lg:gap-10">
        <div className="lg:w-[44%] shrink-0">
          <h2 className="font-main text-3xl sm:text-5xl font-bold text-gray-900 text-balance">
            From CSV to API in three steps
          </h2>
          <ol className="mt-5 lg:mt-10 space-y-1 lg:space-y-3">
            {STEPS.map(({ title, text, points }, i) => {
              const active = i === step;
              return (
                <li key={title} className="relative pl-6">
                  <span className="absolute left-0 inset-y-0 w-1 rounded-full bg-slate-200 overflow-hidden">
                    <span
                      className={`block w-full h-full bg-gradient-to-b from-rose-600 to-cyan-700 origin-top transition-transform duration-500 ${
                        active ? "scale-y-100" : "scale-y-0"
                      }`}
                    />
                  </span>
                  <button
                    type="button"
                    aria-current={active ? "step" : undefined}
                    onClick={() => goTo(i)}
                    className={`py-1.5 text-left font-main text-xl lg:text-2xl font-bold cursor-pointer transition-colors ${
                      active ? "text-gray-900" : "text-gray-500 hover:text-gray-800"
                    }`}
                  >
                    {title}
                  </button>
                  <div
                    className={`grid transition-[grid-template-rows] duration-500 ${active ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
                  >
                    <div className="overflow-hidden" aria-hidden={!active}>
                      <p className="font-sec text-gray-600 leading-relaxed max-w-md mb-4">{text}</p>
                      <div className="hidden sm:block pb-3">
                        <Points items={points} />
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
        <div className="flex-1 min-h-0 min-w-0 lg:h-full">
          <PipelineScene
            stageRef={stageRef}
            className="h-full"
            label="A table of data turns into clusters of similar items, then into a ranked list"
          />
        </div>
      </div>
    </section>
  );
}

const VERSIONS = [1, 2, 3];

function VersionsDemo() {
  const [champion, setChampion] = useState(2);
  return (
    <Tilt className="lg:col-span-3 flex flex-col rounded-3xl bg-rose-50 p-7 sm:p-9">
      <h3 className="font-main text-2xl font-bold text-gray-900">Model versions</h3>
      <p className="font-sec text-gray-700 leading-relaxed mt-2 max-w-md">
        Every training run is saved. Promote a new version when it is better, or go back to an earlier one.
      </p>
      <VersionPodium
        entries={VERSIONS.map((version) => ({
          id: version,
          version,
          role: version === champion ? "champion" : "other",
          note: version === champion ? "live" : "",
        }))}
        selectedId={null}
        onSelect={setChampion}
        className="flex-1 h-[280px]"
      />
      <div role="group" aria-label="Live version" className="grid grid-cols-3 gap-3 font-third">
        {VERSIONS.map((version) => (
          <button
            key={version}
            type="button"
            aria-pressed={version === champion}
            onClick={() => setChampion(version)}
            className={`rounded-xl py-2.5 text-sm font-bold cursor-pointer transition-colors ${
              version === champion ? "bg-neutral-900 text-white" : "bg-white text-gray-800 hover:bg-rose-100"
            }`}
          >
            {version === champion ? `v${version} is live` : `Promote v${version}`}
          </button>
        ))}
      </div>
    </Tilt>
  );
}

function ShadowDemo() {
  const [share, setShare] = useState(30);
  return (
    <Tilt className="lg:col-span-2 rounded-3xl bg-cyan-50 p-7 sm:p-9">
      <h3 className="font-main text-2xl font-bold text-gray-900">Shadow testing</h3>
      <p className="font-sec text-gray-700 leading-relaxed mt-2">
        Run a new model next to the live one on real requests before you switch to it.
      </p>
      <div className="mt-6 grid grid-cols-10 gap-1.5" aria-hidden="true">
        {Array.from({ length: 40 }, (_, i) => (
          <span
            key={i}
            className={`aspect-square rounded-full transition-colors duration-300 ${
              i < (share / 100) * 40 ? "bg-cyan-700" : "bg-cyan-200"
            }`}
          />
        ))}
      </div>
      <label className="block mt-5 font-third text-sm font-bold text-gray-800">
        {share}% of requests also run the new model
        <input
          type="range"
          min={0}
          max={100}
          step={5}
          value={share}
          onChange={(e) => setShare(Number(e.target.value))}
          className="block w-full mt-2 accent-cyan-800"
        />
      </label>
    </Tilt>
  );
}

function Features() {
  return (
    <section id="features" className="scroll-mt-20 py-20 md:py-28 max-w-7xl mx-auto px-5 sm:px-10">
      <h2 className="font-main text-4xl md:text-6xl font-bold text-gray-900 max-w-3xl text-balance">
        Tools for running models, too
      </h2>
      <div className="mt-12 grid lg:grid-cols-5 gap-6">
        <VersionsDemo />
        <ShadowDemo />
      </div>
      <dl className="mt-14 grid sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-10">
        {FEATURES.map(([title, text]) => (
          <div key={title} className="border-t-2 border-neutral-900 pt-5">
            <dt className="font-main text-xl font-bold text-gray-900">{title}</dt>
            <dd className="font-sec text-gray-600 leading-relaxed mt-2">{text}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function Api() {
  const [model, setModel] = useState("content");
  const active = MODELS[model];
  return (
    <section id="api" className="scroll-mt-20 py-20 md:py-28 max-w-7xl mx-auto px-5 sm:px-10">
      <div className="grid lg:grid-cols-2 gap-10 lg:gap-16 items-center">
        <div className="min-w-0">
          <h2 className="font-main text-4xl sm:text-5xl font-bold text-gray-900 mb-4">Four models, one request</h2>
          <p className="font-sec text-lg text-gray-600 mb-8 max-w-lg">
            The files you upload decide the model type. Your code calls the same endpoint for all of them.
          </p>
          <div className="flex gap-2 mb-6 flex-wrap">
            {Object.entries(MODELS).map(([id, { label }]) => (
              <button
                key={id}
                type="button"
                aria-pressed={id === model}
                onClick={() => setModel(id)}
                className={`relative font-sec px-5 py-2.5 rounded-xl text-sm font-semibold cursor-pointer ${
                  id === model ? "text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                {id === model && <motion.span layoutId="model" className="absolute inset-0 rounded-xl bg-rose-800" />}
                <span className="relative">{label}</span>
              </button>
            ))}
          </div>
          <motion.div key={model} initial={{ x: 16 }} animate={{ x: 0 }} className="space-y-4 min-h-[190px]">
            <h3 className="font-main text-xl font-bold text-gray-900">{active.title}</h3>
            <p className="font-sec text-gray-600">{active.text}</p>
            <Points items={active.points} />
          </motion.div>
        </div>
        <div className="min-w-0">
          <ModelYard
            label="The four model types"
            items={Object.entries(MODELS).map(([id, { label }]) => ({ id, type: id, label }))}
            selectedId={model}
            onSelect={setModel}
            className="h-[220px] sm:h-[260px]"
          />
          <Tilt className="bg-gray-900 rounded-3xl p-6 sm:p-8 shadow-2xl">
          <pre className="font-mono text-sm leading-relaxed text-gray-300 overflow-x-auto">
            <code>
              {'import requests\n\nresponse = requests.post(\n    "http://localhost:3001/api/recommend",\n'}
              {'    headers={"x-api-key": "YOUR_API_KEY"},\n    json={\n        "project_id": 12,\n        '}
              <motion.span
                key={active.input}
                initial={{ backgroundColor: "#be123c" }}
                animate={{ backgroundColor: "#be123c00" }}
                transition={{ duration: 1.2 }}
                className="text-cyan-300"
              >
                {active.input}
              </motion.span>
              {',\n    },\n)\n\nfor item in response.json()["recommendations"]:\n    print(item)'}
            </code>
          </pre>
          </Tilt>
        </div>
      </div>
    </section>
  );
}

export default function Landing() {
  useGuard({ signedIn: false, redirectTo: "/app" }); // signed-in visitors go to their workspace
  return (
    <div className="bg-white">
      <Nav />
      <Hero />
      <HowItWorks />
      <Features />
      <Api />
      <section className="px-3 sm:px-6 pb-6">
        <div className="relative overflow-hidden rounded-3xl bg-neutral-950 text-center">
          <BlockField className="!absolute inset-0" />
          <div className="relative pointer-events-none bg-neutral-950/40 px-5 py-28 md:py-40">
          <h2 className="font-main text-4xl md:text-6xl font-extrabold text-white mb-5">AiREC is in testing</h2>
          <p className="font-sec text-xl text-rose-50 max-w-2xl mx-auto mb-10">
            It is free to use while we test it. Try it with your own data.
          </p>
          <Link
            href="/signup"
            className="pointer-events-auto group font-sec inline-flex items-center gap-3 px-10 py-5 rounded-full text-lg font-bold bg-white text-rose-800 hover:bg-rose-50"
          >
            Get started
            <ArrowRight className="w-6 h-6 group-hover:translate-x-1 transition-transform" />
          </Link>
          </div>
        </div>
      </section>
      <footer className="max-w-7xl mx-auto px-5 sm:px-10 py-10 flex flex-col md:flex-row justify-between gap-3 font-sec text-sm text-gray-600">
        <p>© 2026 AiREC</p>
        <p>Built by {TEAM.join(", ")}</p>
      </footer>
    </div>
  );
}
