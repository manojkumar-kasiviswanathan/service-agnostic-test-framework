import type { APIRequestContext, APIResponse } from "@playwright/test";
import type { SafRuntime } from "service-agnostic-test-framework-core";
import type { ApiConfig } from "./types";

export class SafApiPluginApi {
  public constructor(
    private readonly runtime: SafRuntime,
    private readonly config: ApiConfig
  ) {}

  public async get(target: string, headers: Record<string, string> = {}): Promise<APIResponse> {
    return this.request().get(this.url(target), {
      headers: this.headers(headers)
    });
  }

  public async post(target: string, data: unknown, headers: Record<string, string> = {}): Promise<APIResponse> {
    return this.request().post(this.url(target), {
      data,
      headers: this.headers(headers)
    });
  }

  public request(): APIRequestContext {
    return this.runtime.request();
  }

  private headers(headers: Record<string, string>): Record<string, string> {
    const merged = {
      ...(this.config.headers ?? {}),
      ...headers
    };

    return Object.fromEntries(
      Object.entries(merged).map(([key, value]) => [key, this.runtime.resolveString(value)])
    );
  }

  private url(target: string): string {
    const resolvedTarget = this.runtime.resolveString(target);
    if (!this.config.baseUrl) {
      return resolvedTarget;
    }

    return new URL(resolvedTarget, this.runtime.resolveString(this.config.baseUrl)).toString();
  }
}
