import { fileURLToPath } from "node:url";

import react from "@vitejs/plugin-react";
import autoprefixer from "autoprefixer";
import tailwindcss from "tailwindcss";
import { Plugin, defineConfig } from "vite";

const at = (path: string) => fileURLToPath(new URL(path, import.meta.url));
const MINI_APP = at("../my-wed/src");
const ADMIN = at("../admin/src");

/**
 * The templates are the mini app's own files (my-wed/src), used as they are. Two things differ here:
 *  - their packages come from web/node_modules, so my-wed needs no install of its own on the build machine;
 *    the slideshow (admin/src/slide) is shared the same way;
 *  - RSVPs go to the free cards' tables, and links open in a normal browser tab instead of through Zalo.
 */
const miniAppTemplates = (): Plugin => ({
  name: "mini-app-templates",
  enforce: "pre",
  resolveId(source, importer) {
    if (!importer?.startsWith(MINI_APP) && !importer?.startsWith(ADMIN)) return null;
    // the "@" alias has already been applied by the time this runs
    if (source === `${MINI_APP}/core/invitations`) return at("src/card/invitations.ts");
    if (source === `${MINI_APP}/core/params`) return at("src/card/params.ts");
    if (source === "zmp-sdk") return at("src/card/zmp-sdk.ts");
    if (/^[a-z@]/i.test(source))
      return this.resolve(source, at("src/main.tsx"), { skipSelf: true });
    return null;
  },
});

export default defineConfig({
  plugins: [miniAppTemplates(), react()],
  resolve: { alias: { "@": MINI_APP } },
  css: {
    postcss: {
      plugins: [tailwindcss({ content: [`${MINI_APP}/**/*.{ts,tsx}`] }), autoprefixer()],
    },
  },
  build: {
    assetsInlineLimit: 0,
    manifest: true,
    rollupOptions: {
      // the songs apart from the rest: on Cloudflare they need the help of functions/
      output: { assetFileNames: (a) => (/\.mp3$/.test(a.names?.[0] ?? a.name ?? "") ? "nhac/[name]-[hash][extname]" : "assets/[name]-[hash][extname]") },
    },
  },
  // the build also runs the site's pages once on the build machine, see prerender.mjs
  ssr: { noExternal: true },
  // the templates and thumbnails are read from the folders next door
  server: { fs: { allow: [".."] } },
});
