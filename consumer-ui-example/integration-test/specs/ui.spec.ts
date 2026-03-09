import { test } from "service-agnostic-test-framework-core";

test("consumer uses core plus ui", async ({ saf }) => {
  await saf.core.expectResolvedEquals("${tenant}", "ui-team");
  await saf.ui.openFixture("demo-form.html");
  await saf.ui.expectVisible("demo.title");
  await saf.ui.saveStorageState("default-user");
  await saf.ui.startStorageState("default-user");

  const user = saf.ui.user();
  if (user.username !== "ui-user") {
    throw new Error(`Expected ui-user, received ${user.username}`);
  }
});
