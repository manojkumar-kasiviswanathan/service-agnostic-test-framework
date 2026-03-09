import http from "http";
import { test } from "service-agnostic-test-framework-core";

let server: http.Server;

test.beforeAll(async () => {
  server = http.createServer((request, response) => {
    response.setHeader("content-type", "application/json");
    response.end(JSON.stringify({
      ok: true,
      path: request.url,
      tenant: request.headers["x-tenant"]
    }));
  });

  await new Promise<void>((resolve) => server.listen(43112, "127.0.0.1", () => resolve()));
});

test.afterAll(async () => {
  await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
});

test("consumer uses ui plus api through saf-core", async ({ saf }) => {
  await saf.ui.openFixture("demo-form.html");
  await saf.ui.expectVisible("demo.title");

  await saf.core.setVariable("apiBaseUrl", "http://127.0.0.1:43112");
  const response = await saf.api.get("${apiBaseUrl}/health");
  const payload = await response.json();
  if (!payload.ok || payload.tenant !== "both-team") {
    throw new Error(`Unexpected API response: ${JSON.stringify(payload)}`);
  }
});
