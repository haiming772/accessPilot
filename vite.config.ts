import { resolve } from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { viteStaticCopy } from "vite-plugin-static-copy";

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      viteStaticCopy({
        targets: [
          { src: "src/manifest.json", dest: "." },
          { src: "src/ui/overlay.html", dest: "ui" },
          { src: "public/icon-16.png", dest: "." },
          { src: "public/icon-48.png", dest: "." },
          { src: "public/icon-128.png", dest: "." },
          { src: "public/selectorMap.json", dest: "." }
        ]
      })
    ],
    build: {
      outDir: "dist",
      sourcemap: true,
      emptyOutDir: false,
      rollupOptions: {
        input: {
          "background/service": resolve(__dirname, "src/background/service.ts"),
          "ui/popup": resolve(__dirname, "src/ui/popup.html"),
          "ui/options": resolve(__dirname, "src/ui/options.html"),
          "demo/demo": resolve(__dirname, "src/demo/demo.html")
        },
        output: {
          format: "es",
          entryFileNames: ({ name }) => `${name}.js`,
          chunkFileNames: "chunks/[name]-[hash].js"
        }
      }
    },
    resolve: {
      alias: {
        "@": resolve(__dirname, "src")
      }
    },
    test: {
      environment: "jsdom",
      globals: true
    }
  };
});