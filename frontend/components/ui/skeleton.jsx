// Implements the skeleton interface component.
export function Skeleton({ className = "h-4 w-full", ...props }) {
  return (
    <div aria-hidden="true" className={`ui-skeleton ${className}`} {...props} />
  );
}
