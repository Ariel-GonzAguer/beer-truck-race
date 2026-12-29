import { defineConfig } from "waku/config";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  vite: {
    plugins: [tailwindcss(), react()],
  },
});
