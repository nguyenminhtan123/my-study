import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  build: { assetsInlineLimit: 0 },
  ssr: { noExternal: true },
  // the logo and the visit counter are the wedding site's
  server: { fs: { allow: [".."] } },
});
