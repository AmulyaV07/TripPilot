// Implements the avatar interface component.
import { Avatar as AvatarPrimitive } from "radix-ui";
export function Avatar({ name, src, className = "" }) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
  return (
    <AvatarPrimitive.Root
      className={`inline-flex size-10 shrink-0 overflow-hidden rounded-full bg-secondary text-sm font-semibold text-secondary-foreground ${className}`}
    >
      {src ? (
        <AvatarPrimitive.Image
          alt={name}
          className="size-full object-cover"
          src={src}
        />
      ) : null}
      {src ? (
        <AvatarPrimitive.Fallback
          className="grid size-full place-items-center"
          delayMs={0}
        >
          {initials || "?"}
        </AvatarPrimitive.Fallback>
      ) : (
        <span className="grid size-full place-items-center">
          {initials || "?"}
        </span>
      )}
    </AvatarPrimitive.Root>
  );
}
