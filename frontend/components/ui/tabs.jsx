"use client";
// Implements the tabs interface component.
import { Tabs as TabsPrimitive } from "radix-ui";
export function Tabs({ label, items, defaultValue }) {
  const initialValue = defaultValue ?? items[0]?.value;
  if (!initialValue) return null;
  return (
    <TabsPrimitive.Root className="grid gap-4" defaultValue={initialValue}>
      <TabsPrimitive.List aria-label={label} className="flex flex-wrap gap-2">
        {items.map((item) => (
          <TabsPrimitive.Trigger
            className="ui-button ui-button-outline data-[state=active]:bg-secondary"
            key={item.value}
            value={item.value}
          >
            {item.label}
          </TabsPrimitive.Trigger>
        ))}
      </TabsPrimitive.List>
      {items.map((item) => (
        <TabsPrimitive.Content
          className="ui-panel p-4"
          key={item.value}
          value={item.value}
        >
          {item.content}
        </TabsPrimitive.Content>
      ))}
    </TabsPrimitive.Root>
  );
}
