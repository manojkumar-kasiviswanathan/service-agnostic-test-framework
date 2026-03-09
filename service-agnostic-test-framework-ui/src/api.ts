import fs from "fs";
import path from "path";
import { pathToFileURL } from "url";
import type { Page } from "@playwright/test";
import type { SafRuntime, SessionState } from "service-agnostic-test-framework-core";
import type { UiConfig, UiUserCredentials } from "./types";

export class SafUiApi {
  public constructor(
    private readonly runtime: SafRuntime,
    private readonly config: UiConfig
  ) {}

  public async openPage(target: string): Promise<void> {
    const resolvedTarget = this.runtime.resolveString(target);
    const absoluteUrl = this.config.baseUrl ? new URL(resolvedTarget, this.config.baseUrl).toString() : resolvedTarget;
    await this.page().goto(absoluteUrl);
  }

  public async openFixture(fileName: string): Promise<void> {
    const fixtureDir = this.config.paths?.fixtureDir ?? "integration-test/data/ui";
    const filePath = path.join(this.runtime.cwd(), fixtureDir, this.runtime.resolveString(fileName));
    await this.page().goto(pathToFileURL(filePath).toString());
  }

  public async click(locatorKey: string): Promise<void> {
    await this.page().locator(this.selector(locatorKey)).click();
  }

  public async fill(locatorKey: string, value: string): Promise<void> {
    await this.page().locator(this.selector(locatorKey)).fill(this.runtime.resolveString(value));
  }

  public async expectVisible(locatorKey: string): Promise<void> {
    await this.page().locator(this.selector(locatorKey)).waitFor({ state: "visible" });
  }

  public async text(locatorKey: string): Promise<string> {
    const value = await this.page().locator(this.selector(locatorKey)).textContent();
    return value ?? "";
  }

  public async startCleanSession(): Promise<void> {
    await this.runtime.replaceContext();
  }

  public async saveSession(key: string): Promise<void> {
    const state = await this.runtime.context().storageState();
    this.runtime.setVariable(`session.${key}`, JSON.stringify(state));
  }

  public async startSession(key: string): Promise<void> {
    const serializedState = this.runtime.resolveString(`\${session.${key}}`);
    if (!serializedState) {
      throw new Error(`Session "${key}" was not found in runtime variables.`);
    }

    await this.runtime.replaceContext(JSON.parse(serializedState) as SessionState);
  }

  public async saveStorageState(key: string): Promise<void> {
    const filePath = this.storageStatePath(key);
    const state = await this.runtime.context().storageState();
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, JSON.stringify(state, null, 2), "utf8");
  }

  public async startStorageState(key: string): Promise<void> {
    const filePath = this.storageStatePath(key);
    if (!fs.existsSync(filePath)) {
      throw new Error(`Storage state "${key}" was not found at ${filePath}.`);
    }

    const state = JSON.parse(fs.readFileSync(filePath, "utf8")) as SessionState;
    await this.runtime.replaceContext(state);
  }

  public user(alias?: string): UiUserCredentials {
    const resolvedAlias = alias ? this.runtime.resolveString(alias) : this.config.auth?.defaultUser;
    if (!resolvedAlias) {
      throw new Error("UI user alias was not provided and no default user was configured.");
    }

    const user = this.config.auth?.users?.[resolvedAlias];
    if (!user) {
      throw new Error(`UI user "${resolvedAlias}" was not found.`);
    }

    return user;
  }

  public page(): Page {
    return this.runtime.page();
  }

  private selector(locatorKey: string): string {
    const resolvedKey = this.runtime.resolveString(locatorKey);
    return this.config.locators?.[resolvedKey] ?? resolvedKey;
  }

  private storageStatePath(key: string): string {
    const stateDir = this.config.session?.stateDir ?? "integration-test/.auth";
    return path.join(this.runtime.cwd(), stateDir, `${this.runtime.resolveString(key)}.json`);
  }
}
