import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { ArrowRight, Check, Database, Menu, Sparkles, Webhook, X } from "lucide-react";
import { Link } from "react-router-dom";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

const Beams = lazy(() => import("../components/Beams"));

gsap.registerPlugin(ScrollTrigger);

const NAV_LINKS = [
  { name: "How it works", href: "#how-it-works" },
  { name: "Features", href: "#features" },
  { name: "API", href: "#api" },
];

const STEPS = [
  {
    Icon: Database,
    title: "Upload your data",
    text: "Bring a CSV of your items, your users' ratings, or both, and say which column to recommend.",
    points: ["Any CSV with a header row", "Map columns in the browser", "Sample datasets included"],
  },
  {
    Icon: Sparkles,
    title: "Train a model",
    text: "AiREC picks the model type that fits the files you uploaded and trains it for you.",
    points: ["Four model types", "Status updates while it trains", "Retrain in one click"],
  },
  {
    Icon: Webhook,
    title: "Call the API",
    text: "Register your app to get an API key, then request recommendations from your own code.",
    points: ["One REST endpoint", "An API key for each app", "Results also sent to your webhook"],
  },
];

const FEATURES = [
  ["Model versions", "Every training run is saved. Promote a new version when it is better, or go back to an earlier one."],
  ["A/B experiments", "Split users between two variants and compare click rate, conversion rate and lift."],
  ["Shadow testing", "Run a new model next to the live one on real requests before you switch to it."],
  ["Usage analytics", "See how many requests each application makes and which ones are busiest."],
  ["Logistics & supply chain", "Prebuilt models for carriers, lanes, warehouses, suppliers, materials and SKUs."],
  ["Ask in plain words", "Tell the chat agent what you need and it turns your message into a recommendation request."],
];

const ALGORITHMS = {
  content: {
    label: "Content-based",
    title: "Recommend similar items",
    text: "Compares item attributes to find similar ones. Works without any user history.",
    points: ["Needs only an items file", "Works for brand-new users"],
  },
  collaborative: {
    label: "Collaborative",
    title: "Learn from user behaviour",
    text: "Uses ratings to find what people with similar taste liked.",
    points: ["Needs only a ratings file", "Improves as ratings grow"],
  },
  hybrid: {
    label: "Hybrid",
    title: "Combine both",
    text: "Matches on item attributes and takes the average rating into account.",
    points: ["Needs items and ratings files", "Filter by any item attribute"],
  },
  parameter: {
    label: "Parameter-driven",
    title: "Match on chosen values",
    text: "Pick a target column and the values you want, and get the closest matches.",
    points: ["Needs a single file", "Works with any kind of data"],
  },
};

const CODE = `import requests

response = requests.post(
    "http://localhost:3001/api/recommend",
    headers={"x-api-key": "YOUR_API_KEY"},
    json={
        "project_id": 12,
        "item_title": "The Matrix",
    },
)

for item in response.json()["recommendations"]:
    print(item)`;

const TEAM = ["Rohit R Bhat", "Sai Vinyas BS", "Saiyam Jn", "Sourabh Katti"];

const PRIMARY_LINK =
  "font-sec rounded-full font-bold bg-gradient-to-br from-rose-900 via-neutral-900 to-cyan-900 hover:from-rose-700 hover:to-cyan-700 text-white";

const Points = ({ items }) => (
  <ul className="space-y-3">
    {items.map((item) => (
      <li key={item} className="flex items-start gap-3 font-third text-sm text-gray-700">
        <Check className="w-5 h-5 text-rose-500 shrink-0" />
        {item}
      </li>
    ))}
  </ul>
);

const SectionHeading = ({ eyebrow, children }) => (
  <div className="text-center mb-16">
    <p className="font-third text-sm font-semibold text-rose-700 uppercase tracking-wider">{eyebrow}</p>
    <h2 className="font-main text-4xl md:text-6xl font-bold text-gray-900 mt-3">{children}</h2>
  </div>
);

export default function Home() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [algorithm, setAlgorithm] = useState("content");
  const rootRef = useRef(null);
  const active = ALGORITHMS[algorithm];

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      gsap.from(".hero-item", { opacity: 0, y: 24, duration: 0.7, stagger: 0.15, ease: "power2.out" });
      for (const selector of [".step-card", ".feature-card"]) {
        gsap.from(selector, {
          opacity: 0,
          y: 40,
          duration: 0.7,
          stagger: 0.12,
          ease: "power2.out",
          scrollTrigger: { trigger: selector, start: "top 85%" },
        });
      }
    }, rootRef);
    return () => ctx.revert();
  }, []);

  return (
    <div ref={rootRef} className="min-h-screen bg-white overflow-x-hidden">
      <nav
        className={`fixed top-2 inset-x-4 z-50 rounded-3xl transition-all duration-300 ${
          scrolled ? "bg-white/70 backdrop-blur-xl border border-gray-200 shadow-lg" : ""
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <a
            href="#top"
            className="font-main text-xl font-bold bg-gradient-to-r from-rose-900 to-cyan-950 bg-clip-text text-transparent"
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
            <Link to="/login" className="font-sec px-5 py-2.5 text-sm font-medium text-gray-700 hover:text-gray-950">
              Log in
            </Link>
            <Link to="/signup" className={`${PRIMARY_LINK} px-6 py-2.5 text-sm`}>
              Get started
            </Link>
          </div>
          <button
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            className="lg:hidden p-2 text-gray-700"
          >
            {menuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
        {menuOpen && (
          <div className="lg:hidden bg-white border border-gray-200 shadow-xl rounded-3xl px-6 py-6 space-y-4 font-sec">
            {NAV_LINKS.map(({ name, href }) => (
              <a key={name} href={href} onClick={() => setMenuOpen(false)} className="block font-medium text-gray-700">
                {name}
              </a>
            ))}
            <Link to="/login" className="block w-full px-5 py-3 text-center text-sm border border-gray-300 rounded-full">
              Log in
            </Link>
            <Link to="/signup" className={`${PRIMARY_LINK} block w-full px-6 py-3 text-center text-sm`}>
              Get started
            </Link>
          </div>
        )}
      </nav>

      <section id="top" className="relative pt-32 pb-20 md:pt-40 md:pb-28 overflow-hidden">
        <div className="absolute inset-0 opacity-30">
          <Suspense fallback={null}>
            <Beams beamWidth={2} beamHeight={30} beamNumber={20} speed={4} rotation={30} />
          </Suspense>
        </div>
        <div className="absolute inset-0 bg-gradient-to-b from-rose-900/20 to-white" />
        <div className="relative max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-10">
          <h1 className="hero-item font-main text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-extrabold tracking-tight leading-[1.1]">
            Build powerful{" "}
            <span className="bg-gradient-to-r from-rose-950 via-rose-500 to-cyan-950 bg-clip-text text-transparent">
              recommendation
            </span>{" "}
            engines
          </h1>
          <p className="hero-item font-sec text-lg text-gray-600 max-w-3xl mx-auto leading-relaxed">
            Upload your data, train a model and serve recommendations through an API, all from one place.
          </p>
          <div className="hero-item flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
            <Link to="/signup" className={`${PRIMARY_LINK} group px-10 py-5 text-lg flex items-center gap-3`}>
              Get started
              <ArrowRight className="w-6 h-6 group-hover:translate-x-1 transition-transform" />
            </Link>
            <a
              href="#how-it-works"
              className="font-sec px-10 py-5 rounded-full text-lg font-bold border-2 border-cyan-900 text-gray-800 bg-white/90 hover:border-rose-400"
            >
              See how it works
            </a>
          </div>
        </div>
      </section>

      <section id="how-it-works" className="py-20 md:py-28 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeading eyebrow="How it works">From CSV to API in three steps</SectionHeading>
        <div className="grid lg:grid-cols-3 gap-8">
          {STEPS.map(({ Icon, title, text, points }) => (
            <div key={title} className="step-card rounded-3xl p-8 border border-rose-100">
              <Icon className="w-6 h-6 text-rose-500 mb-6" />
              <h3 className="font-main text-2xl font-bold text-gray-900 mb-3">{title}</h3>
              <p className="font-sec text-gray-600 leading-relaxed mb-6">{text}</p>
              <Points items={points} />
            </div>
          ))}
        </div>
      </section>

      <section id="features" className="py-20 md:py-28 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeading eyebrow="Features">Tools for running models, too</SectionHeading>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {FEATURES.map(([title, text]) => (
            <div key={title} className="feature-card p-8 rounded-3xl border border-rose-100">
              <h3 className="font-main text-xl font-bold text-gray-900 mb-3">{title}</h3>
              <p className="font-sec text-gray-600 leading-relaxed">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="api" className="py-20 md:py-28 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          <div className="min-w-0">
            <h2 className="font-main text-4xl sm:text-5xl font-bold text-gray-900 mb-4">Four models, one request</h2>
            <p className="font-sec text-lg text-gray-600 mb-8">
              The files you upload decide the model type. Your code calls the same endpoint for all of them.
            </p>
            <div className="flex gap-3 mb-6 flex-wrap">
              {Object.entries(ALGORITHMS).map(([id, { label }]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={id === algorithm}
                  onClick={() => setAlgorithm(id)}
                  className={`font-sec px-5 py-2.5 rounded-xl text-sm font-semibold cursor-pointer ${
                    id === algorithm ? "bg-rose-800 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="bg-gray-50 rounded-3xl p-8 border border-gray-200 space-y-4">
              <h3 className="font-main text-lg font-bold text-gray-900">{active.title}</h3>
              <p className="font-sec text-gray-600">{active.text}</p>
              <Points items={active.points} />
            </div>
          </div>
          <div className="min-w-0 bg-gray-900 rounded-3xl p-8 shadow-2xl">
            <pre className="font-mono text-sm text-gray-300 overflow-x-auto">
              <code>{CODE}</code>
            </pre>
          </div>
        </div>
      </section>

      <section className="py-24 md:py-32 bg-gradient-to-br from-rose-700 via-rose-600 to-cyan-600 text-center px-4">
        <h2 className="font-main text-4xl md:text-6xl font-extrabold text-white mb-6">AiREC is in testing</h2>
        <p className="font-sec text-xl text-white max-w-2xl mx-auto mb-10">
          It is free to use while we test it. Try it with your own data.
        </p>
        <Link
          to="/signup"
          className="font-sec inline-flex items-center gap-3 px-10 py-5 rounded-full text-lg font-bold bg-white text-rose-700"
        >
          Get started
          <ArrowRight className="w-6 h-6" />
        </Link>
      </section>

      <footer className="bg-gray-900 text-gray-400 py-12 font-sec text-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row justify-between gap-6">
          <div>
            <p className="font-main text-xl font-bold text-white">AiREC</p>
            <p>© 2026 AiREC</p>
          </div>
          <p>Built by {TEAM.join(", ")}</p>
        </div>
      </footer>
    </div>
  );
}
