export interface UiUserCredentials {
  password: string;
  username: string;
}

export interface UiConfig {
  auth?: {
    defaultUser?: string;
    users?: Record<string, UiUserCredentials>;
  };
  baseUrl?: string;
  locators?: Record<string, string>;
  paths?: {
    fixtureDir?: string;
  };
  session?: {
    stateDir?: string;
  };
}
