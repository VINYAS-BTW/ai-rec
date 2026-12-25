import { lazy, Suspense, useState } from "react";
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
import { useAuth } from "./context/AuthContext";
import Overview from "./pages/Overview";

const Studio = lazy(() => import("./pages/Studio"));
const DomainAgents = lazy(() => import("./pages/DomainAgents"));
const SuperAgent = lazy(() => import("./pages/SuperAgent"));
const OperationsHub = lazy(() => import("./pages/OperationsHub"));
const Webhooks = lazy(() => import("./pages/Webhooks"));
const Analytics = lazy(() => import("./pages/Analytics"));

const NAV_ITEMS = [
  { id: "home", label: "Home", Icon: HomeIcon, description: "Workspace overview" },
  { id: "recommender", label: "Recommender Studio", Icon: Activity, description: "Create projects & train models" },
  { id: "domain_agents", label: "Logistics & supply", Icon: Boxes, description: "Prebuilt domain models" },
  { id: "superagent", label: "Super agent", Icon: Sparkles, description: "Recommendations by chat" },
  { id: "operations", label: "Operations Hub", Icon: Settings2, description: "Models, experiments & events" },
  { id: "webhooks", label: "Webhooks", Icon: Webhook, description: "Apps, API keys & webhooks" },
  { id: "analytics", label: "Analytics", Icon: BarChart3, description: "Requests by app" },
];

export default function AppShell() {
  const { logout } = useAuth();
  const [activeTab, setActiveTab] = useState("home");
  const [projectToOpen, setProjectToOpen] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [hovered, setHovered] = useState(false);
  const expanded = mobileOpen || hovered;

  const navigate = (tab, projectId = null) => {
    setProjectToOpen(projectId);
    setActiveTab(tab);
    setMobileOpen(false);
  };

  const page = {
    home: <Overview onNavigate={navigate} onOpenProject={(id) => navigate("recommender", id)} />,
    recommender: <Studio initialProjectId={projectToOpen} />,
    domain_agents: <DomainAgents />,
    superagent: <SuperAgent />,
    operations: <OperationsHub />,
    webhooks: <Webhooks />,
    analytics: <Analytics />,
  }[activeTab];

  const labelClass = `min-w-0 text-left transition-opacity duration-200 ${expanded ? "opacity-100" : "md:opacity-0"}`;

  return (
    <div className="min-h-screen bg-gradient-to-br from-neutral-50 via-white to-slate-50">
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

      {mobileOpen && (
        <div className="fixed inset-0 bg-black/30 md:hidden z-40" onClick={() => setMobileOpen(false)} />
      )}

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
          {NAV_ITEMS.map(({ id, label, Icon, description }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                aria-current={active ? "page" : undefined}
                aria-label={label}
                onClick={() => navigate(id)}
                className="group w-[254px] flex items-center gap-3 p-1 rounded-2xl hover:bg-slate-50 cursor-pointer"
              >
                <span
                  className={`inline-flex items-center justify-center rounded-2xl w-10 h-10 shrink-0 transition-colors ${
                    active ? "bg-gradient-to-br from-rose-500 to-cyan-950 text-white" : "text-slate-600 group-hover:bg-slate-200"
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </span>
                <span className={labelClass}>
                  <span className={`block text-sm font-bold font-third truncate ${active ? "text-slate-900" : "text-slate-600"}`}>
                    {label}
                  </span>
                  <span className="block text-[11px] font-sec text-slate-500 truncate">{description}</span>
                </span>
              </button>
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
        <Suspense fallback={null}>
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
          >
            {page}
          </motion.div>
        </Suspense>
      </main>
    </div>
  );
}
