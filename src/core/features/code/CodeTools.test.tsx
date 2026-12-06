// @vitest-environment jsdom
import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { CodeTools } from "./CodeTools";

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

afterEach(cleanup);

describe("CodeTools", () => {
  it("exposes configurable client generation and generated model files", () => {
    render(
      <CodeTools
        spec={spec}
        server="https://example.com"
        variables={[]}
        credentials={{}}
        notify={vi.fn()}
      />,
    );
    fireEvent.change(screen.getByRole("combobox", { name: "Language" }), {
      target: { value: "csharp" },
    });
    fireEvent.click(screen.getByRole("tab", { name: "models" }));
    expect(
      (
        screen.getByRole("textbox", {
          name: "Generated code",
        }) as HTMLTextAreaElement
      ).value,
    ).toContain("namespace ApiClient");
    expect(screen.getByRole("tab", { name: "interfaces" })).toBeVisible();
  });
});
