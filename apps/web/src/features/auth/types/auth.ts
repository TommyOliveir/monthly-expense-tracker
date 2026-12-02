export interface IAuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface IUser {
  email: string;
  id: string;
  name: string;
}

export interface ILoginPayload {
  email: string;
  password: string;
}

export interface ILogoutPayload {
  refresh_token: string;
}

export interface IGoogleLoginPayload {
  // The ID token Google Identity Services returns to the browser.
  credential: string;
}

export interface ILoginResponse extends IAuthTokens {
  user: IUser;
}

export interface ISignUpPayload {
  name?: string;
  email: string;
  password: string;
}
