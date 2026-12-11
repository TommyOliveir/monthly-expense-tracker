import type { IUser } from "../types/auth";

export function makeUser(overrides: Partial<IUser> = {}): IUser {
  return {
    id: "user-1",
    email: "juan@example.com",
    name: "Juan Dela Cruz",
    ...overrides,
  };
}
