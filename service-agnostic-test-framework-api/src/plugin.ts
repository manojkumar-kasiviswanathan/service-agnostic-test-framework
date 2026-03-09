import type { SafPlugin } from "service-agnostic-test-framework-core";
import { SafApiPluginApi } from "./api";
import { loadApiConfig } from "./config";

export const safPlugin: SafPlugin = {
  capability: "api",
  name: "service-agnostic-test-framework-api",
  attach(runtime) {
    runtime.attachCapability("api", new SafApiPluginApi(runtime, loadApiConfig(runtime.cwd())));
  }
};
