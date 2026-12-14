"use client";
// Implements the textarea interface component.
import { useState } from "react";
export function Textarea({
  className = "",
  defaultValue,
  value,
  onChange,
  micSlot,
  maxLength,
  showCharacterCount = true,
  ...props
}) {
  const [internalValue, setInternalValue] = useState(
    String(defaultValue ?? ""),
  );
  const currentValue = value ?? internalValue;
  function handleChange(event) {
    if (value === undefined) setInternalValue(event.currentTarget.value);
    onChange?.(event);
  }
  return (
    <div className="grid gap-2">
      <div className="relative">
        <textarea
          className={`ui-textarea ${micSlot ? "pr-14" : ""} ${className}`}
          maxLength={maxLength}
          onChange={handleChange}
          value={currentValue}
          {...props}
        />
        {micSlot ? (
          <div className="absolute bottom-3 right-3">{micSlot}</div>
        ) : null}
      </div>
      {showCharacterCount && maxLength ? (
        <p className="text-right text-xs text-muted" aria-live="polite">
          {currentValue.length} / {maxLength}
        </p>
      ) : null}
    </div>
  );
}
