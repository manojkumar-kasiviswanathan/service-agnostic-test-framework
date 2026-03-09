import { getPlaywright } from "./playwrightRuntime";
import type { Saf } from "./pluginTypes";
import { SafRuntime } from "./runtime";

const { expect, test: base } = getPlaywright();

export interface SafFixtures {
  saf: Saf;
}

export function createSafTest() {
  return base.extend<SafFixtures>({
    saf: async ({ browser, context, page, request }, use, testInfo) => {
      const runtime = new SafRuntime();
      await runtime.start({
        browser,
        context,
        cwd: process.cwd(),
        page,
        request,
        scenarioName: testInfo.title,
        testInfo
      });

      try {
        await use(runtime as Saf);
      } finally {
        await runtime.dispose();
      }
    }
  });
}

export const test = createSafTest();
export { expect };
