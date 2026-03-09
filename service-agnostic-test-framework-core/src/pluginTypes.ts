import type { APIRequestContext, Browser, BrowserContext, Page, TestInfo } from "@playwright/test";
import type { SafRuntime } from "./runtime";

export interface SafCapabilities {}

export type Saf = SafRuntime & SafCapabilities;

export type SessionState = Awaited<ReturnType<BrowserContext["storageState"]>>;

export interface SafRuntimeStartOptions {
  browser: Browser;
  context: BrowserContext;
  cwd: string;
  page: Page;
  request: APIRequestContext;
  scenarioName: string;
  testInfo: TestInfo;
}

export interface SafPlugin {
  attach(runtime: SafRuntime): Promise<void> | void;
  capability: string;
  name: string;
}

export interface DiscoveredSafPlugin {
  packageName: string;
  plugin: SafPlugin;
}
