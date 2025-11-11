import { resolve } from "node:path";
import { defineConfig } from "vite";

export default defineConfig(() => {
  return {
    build: {
      outDir: "dist",
      emptyOutDir: false,
      sourcemap: true,
      rollupOptions: {
        input: {
          "content/index": resolve(__dirname, "src/content/index.ts")
        },
        output: {
          format: "iife",
          inlineDynamicImports: true,
          entryFileNames: ({ name }) => `${name}.js`
        }
      }
    },
    resolve: {
      alias: {
        "@": resolve(__dirname, "src")
      }
    }
  };
});