import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { copyFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";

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
