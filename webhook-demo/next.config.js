const nextConfig = {
  // Without these, "next dev" writes an AGENTS.md here
  agentRules: false,
  experimental: { agentUpgrade: false },
  turbopack: { root: import.meta.dirname },
};

export default nextConfig;
