"use client";

import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";

import * as authApi from "./api/auth";
import type {
  IGoogleLoginPayload,
  ILoginResponse,
  IUser,
  ILoginPayload,
  ISignUpPayload,
} from "./types/auth";
import { removePersistedQueryCache } from "@/shared/providers/queryCacheStorage";
import {
  clearTokens,
  getTokens,
  setTokens,
  subscribeToTokens,
} from "@/shared/api/tokenStore";

interface IAuthState {
  user: IUser | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (payload: ILoginPayload) => Promise<ILoginResponse>;
  signup: (payload: ISignUpPayload) => Promise<ILoginResponse>;
  loginWithGoogle: (payload: IGoogleLoginPayload) => Promise<ILoginResponse>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<IAuthState | null>(null);

// Saves a successful login/signup response: the user to localStorage for
// hydration on the next visit, then the tokens to the token store. The user
// goes first: the token listener (in this tab and others) reads it to tell
// whether another account signed in.
function persistSession(response: ILoginResponse) {
  if (response.user) {
    try {
      localStorage.setItem("user", JSON.stringify(response.user));
    } catch (e) {
      console.error("Failed to save user to localStorage:", e);
    }
  }

  setTokens({
    accessToken: response.accessToken,
    refreshToken: response.refreshToken ?? null,
  });
}

// The user saved by the last login, or null. An unreadable entry is dropped.
// Kept outside the component: the React Compiler can't compile a try/catch
// with branching inside it.
function readStoredUser(): IUser | null {
  try {
    const storedUser = localStorage.getItem("user");
    return storedUser ? (JSON.parse(storedUser) as IUser) : null;
  } catch (error) {
    console.error("Failed to parse stored user:", error);
    try {
      localStorage.removeItem("user");
    } catch {
      // Ignore storage restrictions
    }
    return null;
  }
}

// Ends this device's session on the server, then always clears it locally,
// even when the request fails (offline phone). Outside the component because
// the React Compiler can't compile try/finally.
async function endSession(refreshToken: string | undefined) {
  try {
    if (refreshToken) {
      await authApi.logout({ refresh_token: refreshToken });
    }
  } catch (error) {
    console.error("Logout request failed on server:", error);
  } finally {
    try {
      localStorage.removeItem("user");
    } catch {
      // Safely ignore storage block errors
    }
    clearTokens();
  }
}

interface IAuthProviderProps {
  children: ReactNode;
}

export const AuthProvider = ({ children }: IAuthProviderProps) => {
  const [user, setUser] = useState<IUser | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const queryClient = useQueryClient();

  useEffect(() => {
    // Whose data the query cache holds (the restored cache is the stored
    // user's).
    let cacheOwnerId = readStoredUser()?.id ?? null;

    // 1. Subscribe to token changes
    const unsubscribe = subscribeToTokens((newTokens) => {
      setAccessToken(newTokens?.accessToken ?? null);

      if (!newTokens) {
        setUser(null);
        // The session ended (logout or rejected refresh): drop this user's
        // cached data, in memory and on disk, before anyone else signs in.
        cacheOwnerId = null;
        queryClient.clear();
        try {
          localStorage.removeItem("user");
          removePersistedQueryCache();
        } catch {
          // Ignore storage restrictions
        }
        return;
      }

      // Another account signed in, here or in another tab, without logging
      // out first: the cache still holds the previous account's data. Reset,
      // not clear: pages already on screen (another tab) must drop it and
      // refetch as the new account, which a cleared cache doesn't make them do.
      const storedUser = readStoredUser();
      if (storedUser && storedUser.id !== cacheOwnerId) {
        cacheOwnerId = storedUser.id;
        setUser(storedUser);
        try {
          removePersistedQueryCache();
        } catch {
          // Ignore storage restrictions
        }
        void queryClient.resetQueries();
      }
    });

    // 2. Schedule client hydration after mount to avoid ESLint synchronous setState error
    const frameId = requestAnimationFrame(() => {
      const initialTokens = getTokens();
      if (initialTokens?.accessToken) {
        setAccessToken(initialTokens.accessToken);
      }

      const storedUser = readStoredUser();
      if (storedUser) {
        setUser(storedUser);
      }
      setIsLoading(false);
    });

    return () => {
      cancelAnimationFrame(frameId);
      unsubscribe();
    };
  }, [queryClient]);

  // Stores a successful login/signup and shows its user right away.
  const handleLoginResponse = (response: ILoginResponse) => {
    if (response?.accessToken) {
      persistSession(response);
      if (response.user) setUser(response.user);
    }

    return response;
  };

  const login = async (payload: ILoginPayload) =>
    handleLoginResponse(await authApi.login(payload));

  const signup = async (payload: ISignUpPayload) =>
    handleLoginResponse(await authApi.signup(payload));

  const loginWithGoogle = async (payload: IGoogleLoginPayload) =>
    handleLoginResponse(await authApi.loginWithGoogle(payload));

  const logout = async () => {
    await endSession(getTokens()?.refreshToken);
    setUser(null);
  };

  const value: IAuthState = {
    user,
    accessToken,
    isAuthenticated: Boolean(accessToken),
    isLoading,
    login,
    signup,
    loginWithGoogle,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): IAuthState {
  const auth = useContext(AuthContext);

  if (!auth) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return auth;
}
