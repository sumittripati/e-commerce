import { defineConfig } from "tsup";

export default defineConfig({
  entry: {
    server: "src/server.ts",
    "product-service": "services/product-service/src/server.ts",
    "notification-worker": "src/workers/notification.worker.ts",
    migrate: "src/scripts/migrate.ts",
  },
  format: ["cjs"],
  target: "node24",
  clean: true,
  outExtension: () => ({ js: ".cjs" }),
});
