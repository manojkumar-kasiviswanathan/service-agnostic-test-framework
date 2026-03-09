import fs from "fs";
import path from "path";
import YAML from "yaml";
import { discoverSafPlugins } from "./pluginDiscovery";
import type { DiscoveredSafPlugin, SafRuntimeStartOptions, SessionState } from "./pluginTypes";
import { getPlaywright } from "./playwrightRuntime";

type CoreConfig = {
  variables?: Record<string, string>;
};

export class SafRuntime {
  private readonly runtimeVariables = new Map<string, string>();
  private readonly configVariables = new Map<string, string>();
  private readonly loadedPlugins: DiscoveredSafPlugin[] = [];
  private browserHandle?: SafRuntimeStartOptions["browser"];
  private initialContextHandle?: SafRuntimeStartOptions["context"];
  private activeContextHandle?: SafRuntimeStartOptions["context"];
  private activePageHandle?: SafRuntimeStartOptions["page"];
  private ownsActiveContext = false;
  private requestHandle?: SafRuntimeStartOptions["request"];
  private testInfoHandle?: SafRuntimeStartOptions["testInfo"];
  private cwdValue = process.cwd();
  private scenarioNameValue = "";
  public readonly core = new SafCoreApi(this);
  public readonly vars = new SafVarsApi(this);

  public async start(options: SafRuntimeStartOptions): Promise<void> {
    this.browserHandle = options.browser;
    this.initialContextHandle = options.context;
    this.activeContextHandle = options.context;
    this.activePageHandle = options.page;
    this.ownsActiveContext = false;
    this.requestHandle = options.request;
    this.testInfoHandle = options.testInfo;
    this.cwdValue = options.cwd;
    this.scenarioNameValue = options.scenarioName;
    this.runtimeVariables.clear();
    this.configVariables.clear();
    this.loadedPlugins.length = 0;

    for (const [key, value] of Object.entries(loadCoreConfig(options.cwd).variables ?? {})) {
      this.configVariables.set(normalizeKey(key), String(value));
    }

    for (const plugin of discoverSafPlugins(options.cwd)) {
      await plugin.plugin.attach(this);
      this.loadedPlugins.push(plugin);
    }
  }

  public async dispose(): Promise<void> {
    if (this.ownsActiveContext && this.activeContextHandle) {
      await this.activeContextHandle.close();
    }

    this.activeContextHandle = this.initialContextHandle;
    this.activePageHandle = undefined;
    this.ownsActiveContext = false;
  }

  public attachCapability(name: string, capability: unknown): void {
    (this as Record<string, unknown>)[name] = capability;
  }

  public cwd(): string {
    return this.cwdValue;
  }

  public scenarioName(): string {
    return this.scenarioNameValue;
  }

  public pluginNames(): string[] {
    return this.loadedPlugins.map((entry) => entry.plugin.name);
  }

  public page(): SafRuntimeStartOptions["page"] {
    if (!this.activePageHandle) {
      throw new Error("Playwright page is not available.");
    }

    return this.activePageHandle;
  }

  public context(): SafRuntimeStartOptions["context"] {
    if (!this.activeContextHandle) {
      throw new Error("Playwright browser context is not available.");
    }

    return this.activeContextHandle;
  }

  public browser(): SafRuntimeStartOptions["browser"] {
    if (!this.browserHandle) {
      throw new Error("Playwright browser is not available.");
    }

    return this.browserHandle;
  }

  public request(): SafRuntimeStartOptions["request"] {
    if (!this.requestHandle) {
      throw new Error("Playwright request context is not available.");
    }

    return this.requestHandle;
  }

  public testInfo(): SafRuntimeStartOptions["testInfo"] {
    if (!this.testInfoHandle) {
      throw new Error("Playwright testInfo is not available.");
    }

    return this.testInfoHandle;
  }

  public async replaceContext(storageState?: SessionState): Promise<void> {
    if (this.ownsActiveContext && this.activeContextHandle) {
      await this.activeContextHandle.close();
    }

    this.activeContextHandle = await this.browser().newContext(storageState ? { storageState } : undefined);
    this.activePageHandle = await this.activeContextHandle.newPage();
    this.ownsActiveContext = true;
  }

  public async openNewTab(): Promise<void> {
    this.activePageHandle = await this.context().newPage();
  }

  public resolveString(input: string): string {
    return input.replace(/\$\{([^}]+)\}/g, (_, rawKey: string) => {
      const key = normalizeKey(rawKey.trim());
      if (this.runtimeVariables.has(key)) {
        return this.runtimeVariables.get(key) ?? "";
      }

      const environmentValue = getEnvironmentVariable(key);
      if (environmentValue !== undefined) {
        return environmentValue;
      }

      if (this.configVariables.has(key)) {
        return this.configVariables.get(key) ?? "";
      }

      return "";
    });
  }

  public setVariable(name: string, value: string): void {
    this.runtimeVariables.set(normalizeKey(name), this.resolveString(String(value)));
  }

  public clearVariable(name: string): void {
    this.runtimeVariables.delete(normalizeKey(name));
  }

  public listVariables(): Record<string, string> {
    const merged = new Map<string, string>(this.configVariables);
    for (const [key, value] of this.runtimeVariables.entries()) {
      merged.set(key, value);
    }

    return Object.fromEntries([...merged.entries()].sort(([left], [right]) => left.localeCompare(right)));
  }
}

class SafCoreApi {
  private readonly expect = getPlaywright().expect;

  public constructor(private readonly runtime: SafRuntime) {}

  public async setVariable(name: string, value: string): Promise<void> {
    this.runtime.setVariable(name, value);
  }

  public async clearVariable(name: string): Promise<void> {
    this.runtime.clearVariable(name);
  }

  public async expectResolvedEquals(input: string, expected: string): Promise<void> {
    await this.expect(this.runtime.resolveString(input)).toBe(expected);
  }

  public async expectResolvedContains(input: string, expected: string): Promise<void> {
    await this.expect(this.runtime.resolveString(input)).toContain(expected);
  }

  public async printVariables(): Promise<void> {
    console.log(JSON.stringify(this.runtime.listVariables(), null, 2));
  }

  public pluginNames(): string[] {
    return this.runtime.pluginNames();
  }
}

class SafVarsApi {
  public constructor(private readonly runtime: SafRuntime) {}

  public async set(name: string, value: string): Promise<void> {
    this.runtime.setVariable(name, value);
  }

  public async clear(name: string): Promise<void> {
    this.runtime.clearVariable(name);
  }

  public list(): Record<string, string> {
    return this.runtime.listVariables();
  }
}

function loadCoreConfig(cwd: string): CoreConfig {
  const configPath = path.join(cwd, "integration-test", "config", "core.yml");
  if (!fs.existsSync(configPath)) {
    return {};
  }

  return YAML.parse(fs.readFileSync(configPath, "utf8")) as CoreConfig;
}

function normalizeKey(input: string): string {
  return input.trim().toLowerCase();
}

function getEnvironmentVariable(normalizedKey: string): string | undefined {
  for (const [key, value] of Object.entries(process.env)) {
    if (key.toLowerCase() === normalizedKey) {
      return value;
    }
  }

  return undefined;
}
