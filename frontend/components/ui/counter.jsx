"use client";
// Implements the counter interface component.
import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { Button } from "./button";
export function Counter({
  label,
  value,
  defaultValue = 0,
  min = 0,
  max = 99,
  onChange,
}) {
  const [internalValue, setInternalValue] = useState(defaultValue);
  const currentValue = value ?? internalValue;
  function update(nextValue) {
    const next = Math.max(min, Math.min(max, nextValue));
    if (value === undefined) setInternalValue(next);
    onChange?.(next);
  }
  return (
    <div className="flex items-center justify-between gap-4">
      <span>{label}</span>
      <div className="flex items-center gap-2">
        <Button
          aria-label={`Decrease ${label}`}
          className="size-9 min-h-9 p-0"
          disabled={currentValue <= min}
          onClick={() => update(currentValue - 1)}
          variant="outline"
        >
          <Minus aria-hidden="true" className="size-4" />
        </Button>
        <output
          aria-label={`${label} count`}
          className="min-w-8 text-center font-semibold"
        >
          {currentValue}
        </output>
        <Button
          aria-label={`Increase ${label}`}
          className="size-9 min-h-9 p-0"
          disabled={currentValue >= max}
          onClick={() => update(currentValue + 1)}
          variant="outline"
        >
          <Plus aria-hidden="true" className="size-4" />
        </Button>
      </div>
    </div>
  );
}
