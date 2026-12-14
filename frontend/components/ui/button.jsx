// Implements the button interface component.
// Renders the shared TripPilot button variants.
import { forwardRef } from "react";

export const Button = forwardRef(function Button(
  { className = "", type = "button", variant = "primary", ...props },
  ref,
) {
  return (
    <button
      className={`ui-button ui-button-${variant} ${className}`}
      ref={ref}
      type={type}
      {...props}
    />
  );
});
