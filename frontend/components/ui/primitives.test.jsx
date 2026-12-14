// @vitest-environment jsdom
// Tests the primitives test module.
import { render, screen, cleanup } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { Avatar } from "./avatar";
import { Button } from "./button";
import { Card } from "./card";
import { Checkbox } from "./checkbox";
import { Chip } from "./chip";
import { Counter } from "./counter";
import { Drawer } from "./drawer";
import { DropdownMenu } from "./dropdown-menu";
import { EmptyState } from "./empty-state";
import { Input } from "./input";
import { Modal } from "./modal";
import { Popover } from "./popover";
import { Select } from "./select";
import { Skeleton } from "./skeleton";
import { Switch } from "./switch";
import { Tabs } from "./tabs";
import { Textarea } from "./textarea";
import { Toast } from "./toast";
import { Tooltip } from "./tooltip";
afterEach(cleanup);
const primitiveCases = [
  {
    name: "Button",
    element: <Button>Primary action</Button>,
    query: () => screen.getByRole("button", { name: "Primary action" }),
  },
  {
    name: "Card",
    element: <Card>Card content</Card>,
    query: () => screen.getByText("Card content"),
  },
  {
    name: "Modal",
    element: (
      <Modal defaultOpen title="Demo dialog">
        Dialog body
      </Modal>
    ),
    query: () => screen.getByRole("dialog", { name: "Demo dialog" }),
  },
  {
    name: "Tabs",
    element: (
      <Tabs
        label="Demo tabs"
        items={[{ value: "one", label: "First", content: "First panel" }]}
      />
    ),
    query: () => screen.getByRole("tab", { name: "First" }),
  },
  {
    name: "Chip",
    element: <Chip>Short label</Chip>,
    query: () => screen.getByText("Short label"),
  },
  {
    name: "Input",
    element: <Input aria-label="Destination" />,
    query: () => screen.getByRole("textbox", { name: "Destination" }),
  },
  {
    name: "Textarea",
    element: <Textarea aria-label="Trip details" maxLength={120} />,
    query: () => screen.getByRole("textbox", { name: "Trip details" }),
  },
  {
    name: "Popover",
    element: (
      <Popover defaultOpen label="Quick details" trigger="Open details">
        Popover body
      </Popover>
    ),
    query: () => screen.getByText("Popover body"),
  },
  {
    name: "Counter",
    element: <Counter defaultValue={2} label="Adults" />,
    query: () => screen.getByRole("button", { name: "Increase Adults" }),
  },
  {
    name: "Avatar",
    element: <Avatar name="Mira Chen" />,
    query: () => screen.getByText("MC"),
  },
  {
    name: "Skeleton",
    element: <Skeleton data-testid="skeleton" />,
    query: () => screen.getByTestId("skeleton"),
  },
  {
    name: "Toast",
    element: <Toast />,
    query: () => screen.getByRole("button", { name: "Show toast" }),
  },
  {
    name: "Tooltip",
    element: <Tooltip trigger="Help">A short hint</Tooltip>,
    query: () => screen.getByRole("button", { name: "Help" }),
  },
  {
    name: "Dropdown menu",
    element: <DropdownMenu trigger="More" items={[{ label: "Edit" }]} />,
    query: () => screen.getByRole("button", { name: "More" }),
  },
  {
    name: "Drawer",
    element: (
      <Drawer defaultOpen title="Details">
        Drawer body
      </Drawer>
    ),
    query: () => screen.getByText("Drawer body"),
  },
  {
    name: "Switch",
    element: <Switch label="Email updates" />,
    query: () => screen.getByRole("switch", { name: "Email updates" }),
  },
  {
    name: "Checkbox",
    element: <Checkbox label="Save this place" />,
    query: () => screen.getByRole("checkbox", { name: "Save this place" }),
  },
  {
    name: "Select",
    element: (
      <Select
        label="Travel pace"
        options={[{ value: "easy", label: "Easygoing" }]}
      />
    ),
    query: () => screen.getByRole("combobox", { name: "Travel pace" }),
  },
  {
    name: "Empty state",
    element: <EmptyState title="No trips yet" description="Start planning." />,
    query: () => screen.getByRole("heading", { name: "No trips yet" }),
  },
];
describe("UI primitives render", () => {
  it.each(primitiveCases)("renders $name", ({ element, query }) => {
    render(element);
    expect(query()).toBeTruthy();
  });
});
describe("keyboard access", () => {
  it("opens and closes the modal from the keyboard", async () => {
    const user = userEvent.setup();
    render(
      <Modal title="Keyboard dialog" trigger="Open modal">
        Dialog content
      </Modal>,
    );
    await user.tab();
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "Open modal" }),
    );
    await user.keyboard("{Enter}");
    expect(
      screen.getByRole("dialog", { name: "Keyboard dialog" }),
    ).toBeTruthy();
    await user.keyboard("{Escape}");
    expect(
      screen.queryByRole("dialog", { name: "Keyboard dialog" }),
    ).toBeNull();
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "Open modal" }),
    );
  });
  it("moves between tabs with the arrow keys", async () => {
    const user = userEvent.setup();
    render(
      <Tabs
        label="Keyboard tabs"
        items={[
          { value: "overview", label: "Overview", content: "Overview panel" },
          { value: "details", label: "Details", content: "Details panel" },
        ]}
      />,
    );
    await user.tab();
    expect(document.activeElement).toBe(
      screen.getByRole("tab", { name: "Overview" }),
    );
    await user.keyboard("{ArrowRight}");
    expect(
      screen
        .getByRole("tab", { name: "Details" })
        .getAttribute("aria-selected"),
    ).toBe("true");
    expect(screen.getByText("Details panel")).toBeTruthy();
  });
});
