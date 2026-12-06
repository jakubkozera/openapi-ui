// @vitest-environment jsdom
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { workspaceKey } from "../../lib/workspace";
import { App } from "./App";

const spec = {
  openapi: "3.0.3",
  info: { title: "Pet collection", version: "1.0" },
  servers: [{ url: "https://example.com" }],
  paths: {
    "/pets": {
      get: { summary: "List pets" },
      post: {
        summary: "Create pet",
        requestBody: {
          content: { "application/json": { schema: { type: "object" } } },
        },
      },
    },
  },
};

beforeEach(() => {
  localStorage.clear();
  history.replaceState({}, "", "/");
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const openRequest = (name: string) =>
  fireEvent.click(
    within(screen.getByLabelText("Collection navigation")).getByRole("button", {
      name,
    }),
  );

describe("React workspace", () => {
  it("passes restored variables and saved output definitions into request previews", () => {
    localStorage.setItem(
      workspaceKey("swagger.json", spec),
      JSON.stringify({
        version: 1,
        tabs: [
          { id: "get /pets", draft: { path: "/pets/{{name}}/{{@petId}}" } },
        ],
        active: "get /pets",
        variables: [{ name: "name", value: "Ada", enabled: true }],
        collections: [
          {
            id: "collection",
            name: "Pets",
            requests: [
              {
                id: "saved",
                operationId: "post /pets",
                enabled: true,
                draft: { outputs: [{ name: "petId", path: "$.data.id" }] },
              },
            ],
          },
        ],
      }),
    );
    render(<App initialSpec={spec} storage={localStorage} />);
    fireEvent.focus(screen.getByRole("textbox", { name: "Request path" }));
    expect(screen.getByRole("tooltip")).toHaveTextContent("Value: Ada");
    expect(screen.getByRole("tooltip")).toHaveTextContent(
      "Waiting for a response",
    );
    expect(screen.getByRole("tooltip")).toHaveTextContent("$.data.id");
  });

  it("explains how to use variables", () => {
    render(<App initialSpec={spec} storage={localStorage} />);
    fireEvent.click(screen.getByRole("button", { name: "Variables" }));
    expect(
      screen.getByText(
        /Variables can be used in path parameters, query parameters, headers, and request bodies/i,
      ),
    ).toBeVisible();
    expect(screen.getByText("{{variableName}}")).toBeVisible();
  });

  it("starts on collection overview and restores edited tabs after remount", () => {
    const app = render(<App initialSpec={spec} storage={localStorage} />);
    expect(
      screen.getByRole("heading", { name: "Pet collection" }),
    ).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Save to collection" }),
    ).toBeNull();
    openRequest("POST Create pet");
    fireEvent.click(screen.getByRole("tab", { name: "Body" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Request body" }), {
      target: { value: '{"name":"Saved pet"}' },
    });
    openRequest("GET List pets");
    expect(
      within(
        screen.getByRole("tablist", { name: "Open requests" }),
      ).getAllByRole("tab"),
    ).toHaveLength(3);
    app.unmount();
    render(<App initialSpec={spec} storage={localStorage} />);
    expect(screen.getByRole("heading", { name: "List pets" })).toBeVisible();
    fireEvent.click(screen.getByRole("tab", { name: "POST Create pet" }));
    fireEvent.click(screen.getByRole("tab", { name: "Body" }));
    expect(screen.getByRole("textbox", { name: "Request body" })).toHaveValue(
      '{"name":"Saved pet"}',
    );
  });

  it("toggles all request sections from the collection title", () => {
    render(<App initialSpec={spec} storage={localStorage} />);
    const navigation = screen.getByLabelText("Collection navigation");
    const collection = within(navigation).getByRole("button", {
      name: "Pet collection 2",
    });
    const sections = () => navigation.querySelectorAll("details");

    expect([...sections()].every((section) => section.open)).toBe(true);
    fireEvent.click(collection);
    expect([...sections()].every((section) => !section.open)).toBe(true);
    fireEvent.click(collection);
    expect([...sections()].every((section) => section.open)).toBe(true);
  });

  it("persists the sidebar size and request layout globally", () => {
    localStorage.setItem("openapi-ui:request-layout", "columns");
    const app = render(<App initialSpec={spec} storage={localStorage} />);

    const sidebarSeparator = screen.getByRole("separator", {
      name: "Resize collection sidebar",
    });
    expect(sidebarSeparator).toHaveAttribute("aria-valuenow", "280");
    for (let index = 0; index < 6; index += 1) {
      fireEvent.keyDown(sidebarSeparator, { key: "ArrowLeft" });
    }
    expect(sidebarSeparator).toHaveAttribute("aria-valuenow", "0");
    expect(localStorage.getItem("openapi-ui:sidebar-width")).toBe("0");

    openRequest("GET List pets");
    expect(document.querySelector(".request-layout-columns")).not.toBeNull();
    fireEvent.click(
      screen.getByRole("button", { name: "Stack panels vertically" }),
    );
    expect(localStorage.getItem("openapi-ui:request-layout")).toBe("stacked");

    app.unmount();
    render(<App initialSpec={spec} storage={localStorage} />);
    expect(
      screen.getByRole("separator", { name: "Resize collection sidebar" }),
    ).toHaveAttribute("aria-valuenow", "0");
  });

  it("closes tabs and filters requests", () => {
    render(<App initialSpec={spec} storage={localStorage} />);
    openRequest("GET List pets");
    fireEvent.click(screen.getByRole("button", { name: "Close List pets" }));
    expect(
      screen.getByRole("heading", { name: "Pet collection" }),
    ).toBeVisible();
    fireEvent.change(
      screen.getByRole("combobox", { name: "Filter by HTTP method" }),
      { target: { value: "post" } },
    );
    expect(
      within(screen.getByLabelText("Collection navigation")).queryByRole(
        "button",
        { name: "GET List pets" },
      ),
    ).toBeNull();
    const search = screen.getByRole("textbox", { name: "Search requests" });
    fireEvent.change(search, { target: { value: "create" } });
    expect(search).toHaveValue("create");
    fireEvent.click(
      screen.getByRole("button", { name: "Clear request search" }),
    );
    expect(search).toHaveValue("");
  });

  it("offers context actions for request tabs but not Overview", () => {
    render(<App initialSpec={spec} storage={localStorage} />);
    const tablist = screen.getByRole("tablist", { name: "Open requests" });
    expect(screen.queryByRole("menu")).toBeNull();
    openRequest("GET List pets");
    openRequest("POST Create pet");

    const getTab = screen.getByRole("tab", { name: "GET List pets" });
    fireEvent.contextMenu(getTab.parentElement!);
    expect(
      screen.getByRole("menuitem", { name: "Add to favourites" }),
    ).toBeVisible();
    expect(
      screen.getByRole("menuitem", { name: "Add to runner" }),
    ).toBeVisible();
    fireEvent.click(
      screen.getByRole("menuitem", { name: "Add to favourites" }),
    );
    fireEvent.contextMenu(getTab.parentElement!);
    fireEvent.click(screen.getByRole("menuitem", { name: "Add to runner" }));
    fireEvent.click(screen.getByRole("button", { name: "Runner" }));
    const runner = screen
      .getByRole("heading", { name: "Collection runner" })
      .closest("section")!;
    expect(
      within(runner).getByRole("button", { name: "GET List pets" }),
    ).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Collections" }));
    const refreshedGetTab = screen.getByRole("tab", { name: "GET List pets" });
    fireEvent.contextMenu(refreshedGetTab.parentElement!);
    expect(
      screen.getByRole("menuitem", { name: "Remove from favourites" }),
    ).toBeVisible();
    expect(
      screen.getByRole("menuitem", { name: "Close others" }),
    ).toBeEnabled();
    expect(
      screen.getByRole("menuitem", { name: "Close to the right" }),
    ).toBeEnabled();
    fireEvent.click(
      screen.getByRole("menuitem", { name: "Close to the right" }),
    );
    expect(screen.queryByRole("tab", { name: "POST Create pet" })).toBeNull();

    openRequest("POST Create pet");
    const postTab = screen.getByRole("tab", { name: "POST Create pet" });
    fireEvent.contextMenu(postTab.parentElement!);
    fireEvent.click(screen.getByRole("menuitem", { name: "Close others" }));
    expect(screen.queryByRole("tab", { name: "GET List pets" })).toBeNull();
    expect(screen.getByRole("tab", { name: "POST Create pet" })).toBeVisible();
    expect(
      within(tablist).getByRole("tab", { name: "Overview" }),
    ).toBeVisible();
  });

  it.each([200, 401])(
    "sends without OAuth credentials and displays the server's %s response",
    async (status) => {
      const fetchMock = vi.fn().mockResolvedValue({
        status,
        statusText: status === 200 ? "OK" : "Unauthorized",
        ok: status === 200,
        headers: new Headers({ "content-type": "application/json" }),
        blob: async () => ({ text: async () => "{}", size: 2 }),
      });
      vi.stubGlobal("fetch", fetchMock);
      render(
        <App
          initialSpec={{
            ...spec,
            security: [{ oauth2: [] }],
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
          storage={localStorage}
        />,
      );
      openRequest("GET List pets");
      fireEvent.click(screen.getByRole("button", { name: "Send" }));
      expect(
        await screen.findByText(status === 200 ? "200 OK" : "401 Unauthorized"),
      ).toBeVisible();
      expect(fetchMock).toHaveBeenCalledOnce();
      expect(fetchMock.mock.calls[0][1].headers.has("Authorization")).toBe(
        false,
      );
    },
  );

  it("records history without request secrets or response payloads", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        status: 200,
        statusText: "OK",
        ok: true,
        headers: new Headers({ "content-type": "application/json" }),
        blob: async () => ({
          text: async () => '{"private":"payload"}',
          size: 21,
        }),
      }),
    );
    render(<App initialSpec={spec} storage={localStorage} />);
    openRequest("GET List pets");
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(await screen.findByText("200 OK")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "History" }));
    expect(screen.getByRole("heading", { name: "History" })).toBeVisible();
    const saved = JSON.parse(
      localStorage.getItem(workspaceKey("swagger.json", spec))!,
    );
    expect(saved.history).toHaveLength(1);
    expect(JSON.stringify(saved.history)).not.toContain("payload");
    expect(saved.history[0].operationId).toBe("get /pets");
  });
});
