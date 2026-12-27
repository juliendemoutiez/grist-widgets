import * as RadixPopover from '@radix-ui/react-popover';
import type { ReactElement, ReactNode } from 'react';
import './Popover.scss';

interface PopoverProps {
  /** The button that opens the popover. Cloned by Radix, so it must forward refs and props. */
  trigger: ReactElement;
  children: ReactNode;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Width in pixels. */
  width: number;
}

/**
 * Panel anchored under a button, for content that is not a list of actions (see Menu). Radix
 * owns placement, focus, Escape and outside clicks. The content is mounted only while open.
 */
export function Popover({ trigger, children, open, onOpenChange, width }: PopoverProps) {
  return (
    <RadixPopover.Root open={open} onOpenChange={onOpenChange}>
      <RadixPopover.Trigger asChild>{trigger}</RadixPopover.Trigger>
      <RadixPopover.Portal>
        <RadixPopover.Content className="ui-popover" align="start" sideOffset={2} collisionPadding={4} style={{ width }}>
          {children}
        </RadixPopover.Content>
      </RadixPopover.Portal>
    </RadixPopover.Root>
  );
}
