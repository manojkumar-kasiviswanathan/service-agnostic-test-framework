type PlaywrightApi = typeof import("@playwright/test");

let cachedApi: PlaywrightApi | undefined;

export function getPlaywright(): PlaywrightApi {
  if (cachedApi) {
    return cachedApi;
  }

  const modulePath = require.resolve("@playwright/test", { paths: [process.cwd()] });
  cachedApi = require(modulePath) as PlaywrightApi;
  return cachedApi;
}
