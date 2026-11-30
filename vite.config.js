import { defineConfig, loadEnv } from "vite";

function supabaseOrigin(value) {
  try {
    const url = new URL(value);
    if (
      url.protocol === "https:" &&
      /^[a-z0-9-]+\.supabase\.co$/.test(url.hostname) &&
      url.href === url.origin + "/" &&
      !url.port
    )
      return url.origin;
  } catch {
    // An unconfigured build can still run the local game.
  }
  return "";
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), [
    "SUPABASE_URL",
    "SUPABASE_PUBLISHABLE_KEY",
  ]);
  const key = env.SUPABASE_PUBLISHABLE_KEY ?? "";
  return {
    define: {
      "import.meta.env.SUPABASE_URL": JSON.stringify(
        supabaseOrigin(env.SUPABASE_URL),
      ),
      "import.meta.env.SUPABASE_PUBLISHABLE_KEY": JSON.stringify(
        /^sb_publishable_[A-Za-z0-9_-]+$/.test(key) ? key : "",
      ),
    },
  };
});
