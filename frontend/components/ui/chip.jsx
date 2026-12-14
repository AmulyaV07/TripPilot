// Implements the chip interface component.
export function Chip({ className = "", interactive = false, ...props }) {
  return (
    <span
      className={`ui-chip ${interactive ? "transition-colors hover:bg-secondary" : ""} ${className}`}
      {...props}
    />
  );
}
