// Minimal typings for the parts of Google Identity Services we use.
// Reference: https://developers.google.com/identity/gsi/web/reference/js-reference

export interface IGoogleCredentialResponse {
  credential: string;
}

interface IGoogleIdConfiguration {
  client_id: string;
  callback: (response: IGoogleCredentialResponse) => void;
  ux_mode?: "popup" | "redirect";
  context?: "signin" | "signup" | "use";
  auto_select?: boolean;
}

export type GoogleButtonText = "signin_with" | "signup_with" | "continue_with";

interface IGoogleButtonConfiguration {
  type?: "standard" | "icon";
  theme?: "outline" | "filled_blue" | "filled_black";
  size?: "large" | "medium" | "small";
  shape?: "rectangular" | "pill" | "circle" | "square";
  text?: GoogleButtonText;
  logo_alignment?: "left" | "center";
  width?: number;
}

interface IGoogleAccountsId {
  initialize: (config: IGoogleIdConfiguration) => void;
  renderButton: (
    parent: HTMLElement,
    options: IGoogleButtonConfiguration,
  ) => void;
}

declare global {
  interface Window {
    google?: {
      accounts: {
        id: IGoogleAccountsId;
      };
    };
  }
}
