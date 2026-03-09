import type { SafPlugin } from "service-agnostic-test-framework-core";
import { loadUiConfig } from "./config";
import { SafUiApi } from "./api";

export const safPlugin: SafPlugin = {
  capability: "ui",
  name: "service-agnostic-test-framework-ui",
  attach(runtime) {
    runtime.attachCapability("ui", new SafUiApi(runtime, loadUiConfig(runtime.cwd())));
  }
};
