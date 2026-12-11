import { describe, expect, it } from "vitest";
import manifest from "./manifest";

describe("web app manifest", () => {
  it("should be installable as a standalone app that opens the dashboard", () => {
    const appManifest = manifest();

    expect(appManifest).toMatchObject({
      name: "KwartaKo",
      short_name: "KwartaKo",
      id: "/tracker",
      start_url: "/dashboard",
      scope: "/",
      display: "standalone",
      background_color: "#faf6ee",
      theme_color: "#faf6ee",
    });
  });

  it("should list 192px and 512px icons, including a maskable one", () => {
    const icons = manifest().icons ?? [];

    expect(icons).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          src: "/icon/192",
          sizes: "192x192",
          purpose: "any",
        }),
        expect.objectContaining({
          src: "/icon/512",
          sizes: "512x512",
          purpose: "any",
        }),
        expect.objectContaining({ src: "/icon/512", purpose: "maskable" }),
      ]),
    );
  });
});
