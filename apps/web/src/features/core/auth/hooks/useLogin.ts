import { useMutation } from "@tanstack/react-query";
import { ILoginResponse, ILoginPayload } from "../types/auth";
import { useAuth } from "../AuthProvider";

export function useLogin() {
  const { login: loginFromContext } = useAuth();

  // AuthProvider.login already stores the tokens and the user.
  const {
    mutateAsync: login,
    isPending: isLoggingIn,
    error: loginError,
    data: loginData,
  } = useMutation<ILoginResponse, Error, ILoginPayload>({
    mutationFn: (payload) => loginFromContext(payload),
  });

  return {
    login,
    isLoggingIn,
    loginError,
    loginData,
  };
}
