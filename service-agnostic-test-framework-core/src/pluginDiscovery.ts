import fs from "fs";
import path from "path";
import type { DiscoveredSafPlugin, SafPlugin } from "./pluginTypes";

type PackageJson = {
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  optionalDependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
};

type PluginPackageJson = {
  name?: string;
  safPlugin?: {
    capability?: string;
    entry?: string;
  };
};

export function discoverSafPlugins(cwd: string): DiscoveredSafPlugin[] {
  const consumerPackageJsonPath = findPackageJson(cwd);
  if (!consumerPackageJsonPath) {
    return [];
  }

  const consumerPackageJson = readJson<PackageJson>(consumerPackageJsonPath);
  const dependencyNames = [
    ...Object.keys(consumerPackageJson.dependencies ?? {}),
    ...Object.keys(consumerPackageJson.devDependencies ?? {}),
    ...Object.keys(consumerPackageJson.optionalDependencies ?? {}),
    ...Object.keys(consumerPackageJson.peerDependencies ?? {})
  ];

  const discovered: DiscoveredSafPlugin[] = [];
  for (const dependencyName of new Set(dependencyNames)) {
    const dependencyPackageJsonPath = resolveDependencyPackageJsonPath(cwd, dependencyName);
    if (!dependencyPackageJsonPath) {
      continue;
    }

    const dependencyPackageJson = readJson<PluginPackageJson>(dependencyPackageJsonPath);
    if (!dependencyPackageJson.safPlugin?.entry) {
      continue;
    }

    const entryPath = path.resolve(path.dirname(dependencyPackageJsonPath), dependencyPackageJson.safPlugin.entry);
    const moduleExports = require(entryPath) as { safPlugin?: SafPlugin; default?: SafPlugin };
    const plugin = moduleExports.safPlugin ?? moduleExports.default;
    if (!plugin) {
      throw new Error(`SAF plugin "${dependencyName}" does not export "safPlugin".`);
    }

    discovered.push({
      packageName: dependencyName,
      plugin
    });
  }

  return discovered.sort((left, right) => left.plugin.name.localeCompare(right.plugin.name));
}

function findPackageJson(startDir: string): string | undefined {
  let currentDir = path.resolve(startDir);
  while (true) {
    const candidate = path.join(currentDir, "package.json");
    if (fs.existsSync(candidate)) {
      return candidate;
    }

    const parentDir = path.dirname(currentDir);
    if (parentDir === currentDir) {
      return undefined;
    }

    currentDir = parentDir;
  }
}

function readJson<T>(filePath: string): T {
  return JSON.parse(fs.readFileSync(filePath, "utf8")) as T;
}

function resolveFromCwd(cwd: string, request: string): string | undefined {
  try {
    return require.resolve(request, { paths: [cwd] });
  } catch {
    return undefined;
  }
}

function resolveDependencyPackageJsonPath(cwd: string, dependencyName: string): string | undefined {
  const entryPath = resolveFromCwd(cwd, dependencyName);
  if (!entryPath) {
    return undefined;
  }

  return findPackageJson(path.dirname(entryPath));
}
