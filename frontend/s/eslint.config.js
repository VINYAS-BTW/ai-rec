import next from "eslint-config-next/core-web-vitals";

const config = [
  { ignores: [".next/**", "out/**", "dist/**"] },
  ...next,
  {
    // Pages load their data in effects, and those loaders set state when the reply arrives.
    rules: { "react-hooks/set-state-in-effect": "off" },
  },
];

export default config;
