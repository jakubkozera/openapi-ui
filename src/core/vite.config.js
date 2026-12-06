import { defineConfig } from "vite";

export default defineConfig({
  test: {
    setupFiles: ["./test-setup.ts"],
  },
  plugins: [
    {
      name: "parameter-layout",
      transformIndexHtml() {
        return [
          {
            tag: "link",
            attrs: { rel: "stylesheet", href: "/styles/parameter-layout.css" },
            injectTo: "head",
          },
        ];
      },
    },
  ],
});
