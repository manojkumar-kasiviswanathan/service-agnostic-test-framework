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

  await new Promise<void>((resolve) => server.listen(43111, "127.0.0.1", () => resolve()));
});

test.afterAll(async () => {
  await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
});

test("consumer uses core plus api", async ({ saf }) => {
  await saf.core.expectResolvedEquals("${tenant}", "api-team");
  await saf.core.setVariable("apiBaseUrl", "http://127.0.0.1:43111");

  const response = await saf.api.get("${apiBaseUrl}/users");
  const payload = await response.json();
  if (!payload.ok || payload.tenant !== "api-team") {
    throw new Error(`Unexpected API response: ${JSON.stringify(payload)}`);
  }
});
