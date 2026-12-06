// @vitest-environment jsdom
import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { Authorization } from "./Authorization";

const spec = {
  openapi: "3.0.3",
  info: { title: "Pet collection", version: "1.0" },
  servers: [{ url: "https://example.com" }],
  paths: {
    "/pets": {
      get: { summary: "List pets" },
    },
  },
};

afterEach(() => {
  cleanup();
  sessionStorage.clear();
  vi.unstubAllGlobals();
});

describe("Authorization", () => {
  it.each([false, true])(
    "prefills the legacy OAuth Client ID and authorizes with it (override: %s)",
    async (override) => {
      const open = vi.fn();
      vi.stubGlobal("openapiHost", {});
      vi.stubGlobal("open", open);
      render(
        <Authorization
          spec={{
            ...spec,
            components: {
              securitySchemes: {
                oauth2: {
                  type: "oauth2",
                  flows: {
                    implicit: {
                      authorizationUrl: "https://identity.example/auth",
                      scopes: { "api://example-client/User.Read": "Read" },
                    },
                  },
                },
              },
            },
          }}
          credentials={{}}
          onChange={vi.fn()}
          workspace="oauth-test"
          remember={false}
          onRemember={vi.fn()}
          notify={vi.fn()}
          onEnabled={vi.fn()}
        />,
      );
      const input = screen.getByRole("textbox", { name: "Client ID" });
      expect(input).toHaveValue("api://example-client");
      if (override) {
        fireEvent.change(input, { target: { value: "" } });
        expect(input).toHaveValue("");
        fireEvent.change(input, { target: { value: "custom-client" } });
      }
      fireEvent.click(screen.getByRole("button", { name: "Authorize" }));
      await waitFor(() => expect(open).toHaveBeenCalledOnce());
      const url = new URL(open.mock.calls[0][0]);
      expect(url.searchParams.get("client_id")).toBe(
        override ? "custom-client" : "api://example-client",
      );
      expect(url.searchParams.get("scope")).toBe(
        "api://example-client/User.Read",
      );
      expect(url.searchParams.get("response_type")).toBe("token");
    },
  );
});
