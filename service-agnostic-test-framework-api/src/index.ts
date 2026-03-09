import type { SafApiPluginApi } from "./api";

declare module "service-agnostic-test-framework-core" {
  interface SafCapabilities {
    api: SafApiPluginApi;
  }
}

export { SafApiPluginApi } from "./api";
export { safPlugin } from "./plugin";
export type { ApiConfig } from "./types";
