import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { copyFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";

// Deep links served as real pages on GitHub Pages (static hosting, no
// SPA rewrites): each route gets a copy of index.html in its own folder,
// so e.g. /vord_website/thinking_with_images/ loads the app with a 200.
// The app reads the path on startup and opens the matching slide.
const DEEP_LINKS = ["thinking_with_images"];

function deepLinkPages() {
    let outDir = "dist";
    return {
        name: "deep-link-pages",
        apply: "build",
        configResolved(config) {
            outDir = config.build.outDir;
        },
        closeBundle() {
            for (const route of DEEP_LINKS) {
                const dir = resolve(outDir, route);
                mkdirSync(dir, { recursive: true });
                copyFileSync(
                    resolve(outDir, "index.html"),
                    resolve(dir, "index.html"),
                );
            }
        },
    };
}

// https://vite.dev/config/
export default defineConfig(({ command }) => ({
    plugins: [react(), deepLinkPages()],
    publicDir: "public",
    base: command === "build" ? "/vord_website/" : "/",

    build: {
        outDir: "dist",
        emptyOutDir: true,
        sourcemap: true,
    },
}));
