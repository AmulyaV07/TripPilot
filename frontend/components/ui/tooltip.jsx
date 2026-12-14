// Implements the tooltip interface component.
import { Tooltip as TooltipPrimitive } from "radix-ui";
import { Button } from "./button";
export function Tooltip({ trigger, children }) {
  return (
    <TooltipPrimitive.Provider delayDuration={250}>
      <TooltipPrimitive.Root>
        <TooltipPrimitive.Trigger asChild>
          <Button variant="outline">{trigger}</Button>
        </TooltipPrimitive.Trigger>
        <TooltipPrimitive.Portal>
          <TooltipPrimitive.Content
            className="ui-tooltip-content"
            sideOffset={6}
          >
            {children}
          </TooltipPrimitive.Content>
        </TooltipPrimitive.Portal>
      </TooltipPrimitive.Root>
    </TooltipPrimitive.Provider>
  );
}
