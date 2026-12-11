import { post } from "@/shared/api/client";
import type {
  IGoogleLoginPayload,
  ILoginPayload,
  ILoginResponse,
  ILogoutPayload,
  ISignUpPayload,
} from "../types/auth";

export function login(payload: ILoginPayload) {
  return post<ILoginResponse, ILoginPayload>("/auth/login", payload, {
    requiresAuth: false,
  });
}

export function signup(payload: ISignUpPayload) {
  return post<ILoginResponse, ISignUpPayload>("/auth/signup", payload, {
    requiresAuth: false,
  });
}

export function loginWithGoogle(payload: IGoogleLoginPayload) {
  return post<ILoginResponse, IGoogleLoginPayload>("/auth/google", payload, {
    requiresAuth: false,
  });
}

// Ends this device's session on the server; other devices stay signed in.
export function logout(payload: ILogoutPayload) {
  return post<unknown, ILogoutPayload>("/auth/logout", payload, {
    requiresAuth: false,
  });
}
