import type { PlaywrightTestConfig } from "@playwright/test";
import { getPlaywright } from "./playwrightRuntime";

export function defineSafConfig(config: PlaywrightTestConfig = {}): PlaywrightTestConfig {
  return getPlaywright().defineConfig({
    testDir: "integration-test/specs",
    fullyParallel: false,
    outputDir: "test-results",
    reporter: [["list"]],
    use: {
      trace: "retain-on-failure",
      ...(config.use ?? {})
    },
    ...config
  });
}
