/** The app talks to its services from the browser only, so it is exported as static files (out/). */
const nextConfig = {
  output: "export",
  // Without these, "next dev" writes an AGENTS.md here
  agentRules: false,
  experimental: { agentUpgrade: false },
  turbopack: { root: import.meta.dirname },
};

export default nextConfig;
