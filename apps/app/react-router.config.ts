import type { Config } from "@react-router/dev/config";

export default {
  ssr: true,
  appDirectory: "./src",
  routeDiscovery: { mode: "initial" },
  future: {
    v8_viteEnvironmentApi: true,
    unstable_optimizeDeps: true,
  },
} satisfies Config;
