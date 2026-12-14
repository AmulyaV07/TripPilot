// Implements the input interface component.
import { forwardRef } from "react";

export const Input = forwardRef(function Input(
  { className = "", ...props },
  ref,
) {
  return <input className={`ui-input ${className}`} ref={ref} {...props} />;
});
