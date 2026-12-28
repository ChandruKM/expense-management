import type { Config } from "tailwindcss";

// Values live in globals.css, once per theme
const token = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

const config: Config = {
  content: [
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "-apple-system", "sans-serif"],
      },
      colors: {
        page: token("page"), // page background
        app: token("app"), // input wells
        card: token("card"),
        raised: token("raised"), // secondary buttons, tracks, hover
        line: token("line"),
        ink: token("ink"), // main text
        soft: token("soft"),
        muted: token("muted"),
        brand: token("brand"),
        onbrand: token("onbrand"),
        good: token("good"),
        bad: token("bad"),
        warn: token("warn"),
        hero: "#0a5f5b", // balance card and opening screen, same in both themes
        peach: "#ffb088", // coins and the Add button, always with onpeach on top
        onpeach: "#3a1c0c",
        danger: "#d23b34", // solid delete buttons, white text
      },
    },
  },
  plugins: [],
};
export default config;
