import { describe, expect, it } from "vitest";
import { HOME_PATH, resolveAuthRedirect, safeNextPath } from "./redirects";

describe("resolveAuthRedirect", () => {
  it("sends anonymous users on protected pages to login, preserving the target", () => {
    expect(
      resolveAuthRedirect({ pathname: "/properties", search: "?page=2", isAuthenticated: false }),
    ).toBe("/login?next=%2Fproperties%3Fpage%3D2");
  });

  it("sends anonymous users on the root to login without a next param", () => {
    expect(resolveAuthRedirect({ pathname: "/", search: "", isAuthenticated: false })).toBe("/login");
  });

  it("lets anonymous users reach login and signup", () => {
    expect(resolveAuthRedirect({ pathname: "/login", search: "", isAuthenticated: false })).toBeNull();
    expect(resolveAuthRedirect({ pathname: "/signup", search: "", isAuthenticated: false })).toBeNull();
  });

  it("sends signed-in users away from login and signup", () => {
    expect(resolveAuthRedirect({ pathname: "/login", search: "", isAuthenticated: true })).toBe(HOME_PATH);
    expect(resolveAuthRedirect({ pathname: "/signup", search: "", isAuthenticated: true })).toBe(HOME_PATH);
  });

  it("does not treat lookalike paths as guest-only", () => {
    expect(
      resolveAuthRedirect({ pathname: "/login-history", search: "", isAuthenticated: true }),
    ).toBeNull();
  });

  it("lets signed-in users through to protected pages", () => {
    expect(
      resolveAuthRedirect({ pathname: "/properties", search: "", isAuthenticated: true }),
    ).toBeNull();
  });

  it("never redirects auth callback routes", () => {
    for (const isAuthenticated of [true, false]) {
      expect(
        resolveAuthRedirect({ pathname: "/auth/callback", search: "?code=x", isAuthenticated }),
      ).toBeNull();
    }
  });
});

describe("safeNextPath", () => {
  it("keeps same-origin relative paths", () => {
    expect(safeNextPath("/properties?page=2")).toBe("/properties?page=2");
  });

  it.each([null, undefined, "", "https://evil.example", "//evil.example", "/\\evil.example", "properties"])(
    "falls back to home for %s",
    (next) => {
      expect(safeNextPath(next)).toBe(HOME_PATH);
    },
  );
});
