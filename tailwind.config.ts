import type { Config } from "tailwindcss";

// Tailwind v4 reads this file through the `@config` directive in globals.css.
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: "#1d4ed8", fg: "#ffffff" },
      },
      minHeight: { touch: "44px" },
      minWidth: { touch: "44px" },
    },
  },
};

export default config;
