import { createApp } from "./app.js";
import { initDb } from "./store/db.js";

const PORT = process.env.PORT ? Number(process.env.PORT) : 4000;

async function main() {
  await initDb();
  const app = createApp();
  app.listen(PORT, () => {
    console.log(`Notes API listening on http://localhost:${PORT}`);
  });
}

main().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
