import type { SafUiApi } from "./api";

declare module "service-agnostic-test-framework-core" {
  interface SafCapabilities {
    ui: SafUiApi;
  }
}

export { SafUiApi } from "./api";
export { safPlugin } from "./plugin";
export type { UiConfig, UiUserCredentials } from "./types";
