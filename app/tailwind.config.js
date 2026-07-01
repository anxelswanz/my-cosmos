/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        cosmos: {
          bg: "#f7f7f5",
          panel: "#ffffff",
          ink: "#1c1c1e",
          muted: "#8a8a8e",
          line: "#e4e4e2",
          accent: "#5b54e6",
          idle: "#c7c7cc",
          think: "#5b54e6",
          run: "#1bbf83",
          wait: "#f0a020",
          error: "#e5484d",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "sans-serif"],
      },
      boxShadow: {
        panel: "0 8px 30px rgba(0,0,0,0.08)",
        popup: "0 12px 40px rgba(0,0,0,0.12)",
      },
    },
  },
  plugins: [],
};
