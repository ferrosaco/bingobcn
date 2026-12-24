import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "eu.bingobcn.app",
  appName: "Bingo Barcelona",
  webDir: "public",
  server: {
    url: "https://bingobcn.eu",
    cleartext: false,
  },
};

export default config;
