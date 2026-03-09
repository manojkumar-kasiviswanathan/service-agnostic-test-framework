import fs from "fs";
import path from "path";
import YAML from "yaml";
import type { UiConfig } from "./types";

export function loadUiConfig(cwd: string): UiConfig {
  const configPath = path.join(cwd, "integration-test", "config", "ui.yml");
  if (!fs.existsSync(configPath)) {
    return {};
  }

  return YAML.parse(fs.readFileSync(configPath, "utf8")) as UiConfig;
}
