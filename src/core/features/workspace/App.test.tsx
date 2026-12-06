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
import { App, uiAssetUrl } from "./App";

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
HTMLDialogElement.prototype.showModal = function () {
  this.setAttribute("open", "");
};
HTMLDialogElement.prototype.close = function () {
  this.removeAttribute("open");
};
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

describe("App shell", () => {
  it("shows the OpenAPI UI logo and a GitHub repository link", () => {
    render(<App initialSpec={spec} storage={localStorage} />);
    expect(
      screen.getByRole("img", { name: "OpenAPI UI logo" }),
    ).toHaveAttribute("src", "/openapi-ui.png");
    expect(
      screen.getByRole("link", { name: "Open OpenAPI UI on GitHub" }),
    ).toHaveAttribute("href", "https://github.com/jakubkozera/openapi-ui");
    expect(
      screen
        .getByRole("button", { name: "Runner" })
        .querySelector('[data-icon="codicon-play"]'),
    ).not.toBeNull();
  });

  it("resolves UI assets below the configured UI path", () => {
    expect(uiAssetUrl("openapi-ui.png")).toBe("/openapi-ui.png");
    history.replaceState({}, "", "/custom-openapi-ui/");
    expect(uiAssetUrl("openapi-ui.png")).toBe(
      "/custom-openapi-ui/openapi-ui.png",
    );
  });

  it("reconciles tabs when reimporting a changed specification with the same identity", () => {
    render(
      <App
        initialSpec={spec}
        initialSource="pasted-spec"
        storage={localStorage}
      />,
    );
    openRequest("GET List pets");
    fireEvent.click(screen.getByRole("button", { name: "Import" }));
    const dialog = screen.getByRole("dialog");
    fireEvent.click(within(dialog).getByRole("tab", { name: "Paste" }));
    fireEvent.change(
      within(dialog).getByRole("textbox", { name: "Specification content" }),
      {
        target: {
          value: JSON.stringify({
            ...spec,
            paths: { "/new": { get: { summary: "New request" } } },
          }),
        },
      },
    );
    fireEvent.click(within(dialog).getByRole("button", { name: "Import" }));
    expect(
      screen.getByRole("heading", { name: "Pet collection" }),
    ).toBeVisible();
    expect(screen.queryByRole("tab", { name: "GET List pets" })).toBeNull();
    expect(
      within(screen.getByLabelText("Collection navigation")).getByRole(
        "button",
        { name: "GET New request" },
      ),
    ).toBeVisible();
  });

  it("persists standalone theme choice", () => {
    render(<App initialSpec={spec} storage={localStorage} />);
    const themePicker = screen.getByRole("combobox", { name: "Theme" });
    expect(
      within(themePicker)
        .getAllByRole("option")
        .map((option) => option.textContent),
    ).toEqual(
      expect.arrayContaining([
        "GitHub Light",
        "GitHub Dark",
        "Visual Studio Light",
        "Visual Studio Dark",
        "Dark+",
        "Dark Modern",
      ]),
    );
    expect(
      within(themePicker)
        .getAllByRole("option")
        .slice(0, 4)
        .map((option) => option.textContent),
    ).toEqual(["System", "Light", "Dark+", "Dark Modern"]);
    for (const theme of [
      "dark-plus",
      "dark-modern",
      "github-light",
      "github-dark",
      "visual-studio-light",
      "visual-studio-dark",
    ]) {
      fireEvent.change(themePicker, { target: { value: theme } });
      expect(document.body.dataset.theme).toBe(theme);
      expect(localStorage.getItem("openapi-ui:theme")).toBe(theme);
    }
  });
});
