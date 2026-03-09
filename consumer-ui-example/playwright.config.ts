import type { PlaywrightTestConfig } from "@playwright/test";
import { defineSafConfig } from "service-agnostic-test-framework-core";

const config: PlaywrightTestConfig = defineSafConfig();

export default config;
