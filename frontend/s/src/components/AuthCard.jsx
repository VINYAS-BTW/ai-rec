import { Layers } from "lucide-react";
import { Link } from "react-router-dom";
import { API_AUTH } from "../api";

const GoogleLogo = () => (
  <svg viewBox="0 0 48 48" className="w-5 h-5" aria-hidden="true">
    <path fill="#EA4335" d="M24 9.5c3.5 0 6.7 1.2 9.2 3.6l6.9-6.9C35.9 2.4 30.5 0 24 0 14.6 0 6.5 5.4 2.6 13.2l8 6.2C12.4 13.7 17.7 9.5 24 9.5z" />
    <path fill="#4285F4" d="M47 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.9c-.6 3-2.3 5.5-4.8 7.2l7.7 6C44.4 38 47 31.8 47 24.5z" />
    <path fill="#FBBC05" d="M10.5 28.6a14.5 14.5 0 0 1 0-9.2l-8-6.2a24 24 0 0 0 0 21.6l8-6.2z" />
    <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.7-6c-2.2 1.5-4.9 2.3-8.2 2.3-6.3 0-11.6-4.2-13.5-9.9l-8 6.2C6.5 42.6 14.6 48 24 48z" />
  </svg>
);

/** Shared frame for the sign-in and sign-up pages. */
export default function AuthCard({ children, switchText, switchTo, switchLabel }) {
  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4 font-third">
      <div className="w-full max-w-md bg-white rounded-3xl border border-rose-100 p-8">
        <Link to="/" className="flex items-center justify-center gap-3 mb-8">
          <span className="w-12 h-12 bg-gradient-to-br from-rose-700 via-neutral-900 to-cyan-700 rounded-2xl flex items-center justify-center">
            <Layers className="w-7 h-7 text-white" />
          </span>
          <span>
            <span className="block text-3xl font-extrabold bg-gradient-to-r from-rose-900 via-neutral-900 to-cyan-900 bg-clip-text text-transparent font-main">
              AiREC
            </span>
            <span className="block text-sm text-slate-600 font-sec">Recommendations as a service</span>
          </span>
        </Link>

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

        <p className="mt-6 text-center text-sm text-slate-600">
          {switchText}{" "}
          <Link to={switchTo} className="font-semibold text-rose-600 hover:text-rose-800">
            {switchLabel}
          </Link>
        </p>
      </div>
    </div>
  );
}
