import fs from "fs";
import path from "path";
import YAML from "yaml";
import type { ApiConfig } from "./types";

export function loadApiConfig(cwd: string): ApiConfig {
  const configPath = path.join(cwd, "integration-test", "config", "api.yml");
  if (!fs.existsSync(configPath)) {
    return {};
  }

  return YAML.parse(fs.readFileSync(configPath, "utf8")) as ApiConfig;
}
