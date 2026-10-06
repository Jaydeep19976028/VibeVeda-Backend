import { createApp } from "./app.js";
import { env } from "./config/env.js";

const app = createApp();

app.listen(env.port, "0.0.0.0", () => {
  console.log(`Vibe Veda API running on port ${env.port}`);
});
