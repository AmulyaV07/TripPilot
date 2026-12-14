"use client";
// Implements the checkbox interface component.
import { Checkbox as CheckboxPrimitive } from "radix-ui";
import { Check } from "lucide-react";
export function Checkbox({ label, defaultChecked, checked, onCheckedChange }) {
  return (
    <label className="inline-flex items-center gap-3">
      <CheckboxPrimitive.Root
        aria-label={label}
        checked={checked}
        className="ui-checkbox"
        defaultChecked={defaultChecked}
        onCheckedChange={onCheckedChange}
      >
        <CheckboxPrimitive.Indicator>
          <Check aria-hidden="true" className="size-3.5" />
        </CheckboxPrimitive.Indicator>
      </CheckboxPrimitive.Root>
      <span>{label}</span>
    </label>
  );
}
