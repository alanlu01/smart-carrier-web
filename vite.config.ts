import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  base: process.env.VITE_BASE_PATH || (process.env.GITHUB_ACTIONS ? "/smart-carrier-web/" : "/"),
  plugins: [
    tanstackRouter({
      target: "react",
      autoCodeSplitting: true,
      // The service shell is critical: do not let first navigation queue behind hero media.
      codeSplittingOptions: {
        splitBehavior: ({ routeId }) => (routeId === "/call" ? [] : undefined),
      },
    }),
    react(),
    tailwindcss(),
    tsconfigPaths(),
  ],
});
