"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import {
  Activity,
  BarChart3,
  Boxes,
  Home as HomeIcon,
  Layers,
  LogOut,
  Menu,
  Settings2,
  Sparkles,
  Webhook,
  X,
} from "lucide-react";
import { useAuth, useGuard } from "@/context/AuthContext";

const NAV_ITEMS = [
  { href: "/app", label: "Home", Icon: HomeIcon, description: "Workspace overview" },
  { href: "/app/studio", label: "Recommender Studio", Icon: Activity, description: "Create projects & train models" },
  { href: "/app/domains", label: "Logistics & supply", Icon: Boxes, description: "Prebuilt domain models" },
  { href: "/app/agent", label: "Super agent", Icon: Sparkles, description: "Recommendations by chat" },
  { href: "/app/operations", label: "Operations Hub", Icon: Settings2, description: "Models, experiments & events" },
  { href: "/app/webhooks", label: "Webhooks", Icon: Webhook, description: "Apps, API keys & webhooks" },
  { href: "/app/analytics", label: "Analytics", Icon: BarChart3, description: "Requests by app" },
];

export default function AppShell({ children }) {
  const allowed = useGuard({ signedIn: true, redirectTo: "/login" });
  const { logout } = useAuth();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [hovered, setHovered] = useState(false);
  const expanded = mobileOpen || hovered;

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e) => e.key === "Escape" && setMobileOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  if (!allowed) return null;

  const labelClass = `min-w-0 text-left transition-opacity duration-200 ${expanded ? "opacity-100" : "md:opacity-0"}`;

  return (
    <div className="min-h-screen bg-gradient-to-br from-rose-50/60 via-white to-cyan-50/60">
      <div className="md:hidden flex items-center justify-between px-4 py-3 border-b border-slate-200 bg-white sticky top-0 z-30">
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-rose-900 text-white"
          aria-label="Open menu"
        >
          <Menu className="w-5 h-5" />
        </button>
        <span className="text-sm font-semibold font-main text-slate-800">AiREC</span>
      </div>

      {mobileOpen && <div className="fixed inset-0 bg-black/30 md:hidden z-40" onClick={() => setMobileOpen(false)} />}

      <aside
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onFocus={() => setHovered(true)}
        onBlur={() => setHovered(false)}
        className={`fixed left-0 top-0 h-screen w-[280px] bg-white border-r border-slate-200 flex flex-col overflow-hidden transition-all duration-300 z-50 ${
          mobileOpen ? "translate-x-0" : "max-md:invisible -translate-x-full"
        } md:translate-x-0 ${hovered ? "md:w-[280px] md:shadow-xl" : "md:w-[72px]"}`}
      >
        <div className="flex items-center gap-3 px-3.5 py-4 border-b border-slate-200 bg-rose-50">
          <span className="w-11 h-11 bg-gradient-to-br from-rose-700 via-neutral-950 to-cyan-700 rounded-2xl flex items-center justify-center shrink-0">
            <Layers className="w-6 h-6 text-white" />
          </span>
          <span className={`${labelClass} flex-1 text-xl font-bold font-main text-slate-900`}>AiREC</span>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="md:hidden p-2 text-slate-700"
            aria-label="Close menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto overflow-x-hidden py-6 px-3 space-y-1 scrollbar-hide">
          {NAV_ITEMS.map(({ href, label, Icon, description }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                aria-label={label}
                onClick={() => setMobileOpen(false)}
                className="group w-[254px] flex items-center gap-3 p-1 rounded-2xl hover:bg-slate-50"
              >
                <span
                  className={`relative inline-flex items-center justify-center rounded-2xl w-10 h-10 shrink-0 transition-colors ${
                    active ? "text-white" : "text-slate-600 group-hover:bg-slate-200"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="nav"
                      className="absolute inset-0 rounded-2xl bg-gradient-to-br from-rose-600 to-cyan-950"
                    />
                  )}
                  <Icon className="relative w-5 h-5 transition-transform duration-300 group-hover:scale-115 group-hover:-rotate-6" />
                </span>
                <span className={labelClass}>
                  <span
                    className={`block text-sm font-bold font-third truncate ${active ? "text-slate-900" : "text-slate-600"}`}
                  >
                    {label}
                  </span>
                  <span className="block text-xs font-sec text-slate-500 truncate">{description}</span>
                </span>
              </Link>
            );
          })}
        </nav>

        <div className="px-3 py-4 border-t border-slate-200 overflow-hidden">
          <button
            type="button"
            onClick={logout}
            aria-label="Sign out"
            className="w-[254px] flex items-center gap-3 p-1 rounded-2xl hover:bg-red-50 cursor-pointer"
          >
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-2xl bg-red-100 shrink-0">
              <LogOut className="w-5 h-5 text-rose-700" />
            </span>
            <span className={`${labelClass} text-sm font-bold font-third text-rose-700`}>Sign out</span>
          </button>
        </div>
      </aside>

      <main className="md:ml-[72px]">
        <motion.div
          key={pathname}
          initial={{ y: 14 }}
          animate={{ y: 0 }}
          transition={{ duration: 0.3, ease: "easeOut" }}
        >
          {children}
        </motion.div>
      </main>
    </div>
  );
}
