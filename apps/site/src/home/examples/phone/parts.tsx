import type { ReactNode } from "react";
import { Menu } from "griddy-icons";

import { cn } from "@/lib/cn";
import { Button } from "@/ui/button";
import { Header } from "@/ui/header";

/*
 * The parts every phone screen shares (Paper: "Mobile examples", 334 × 724).
 *
 * Each screen is a still picture of an app, inert inside its tab panel, so
 * nothing here holds state or needs a name a screen reader would hear.
 */

export function PhoneScreen({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn("relative flex h-full w-full flex-col overflow-clip bg-surface font-body text-ink-primary", className)}>
      {children}
    </div>
  );
}

interface PhoneHeaderProps {
  title: ReactNode;
  /** The menu button at the start. The library's own screen has none. */
  hasMenu?: boolean;
  /** Beside the title: a status, a chevron. */
  titleEnd?: ReactNode;
  children?: ReactNode;
}

/** The app's bar: 56px, its 32px controls 12 from the edge. */
export function PhoneHeader({ title, hasMenu = true, titleEnd, children }: PhoneHeaderProps) {
  return (
    <Header className={cn("h-14 shrink-0 justify-between bg-transparent px-md", !hasMenu && "ps-lg")}>
      <Header.Start className="min-w-0 shrink">
        {hasMenu && <Button variant="ghost" shape="full" isIconOnly aria-label="Menu" icon={<Menu />} className="text-ink-primary" />}
        <span className="truncate text-body-lg leading-6 font-bold">{title}</span>
        {titleEnd}
      </Header.Start>
      {children && <Header.End className="gap-xs">{children}</Header.End>}
    </Header>
  );
}

/**
 * The library Drawer's panel and handle, drawn open in place.
 *
 * Not the Drawer itself: that is a modal dialog in a portal over the whole
 * viewport, so an open one would cover this page, hold its scroll and take
 * its focus. The inset, corner, edge and handle are the Drawer's own.
 */
export function PhoneDrawer({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn("absolute inset-x-xs bottom-xs flex flex-col overflow-clip rounded-lg border border-edge-subtle bg-base shadow-lg-up", className)}>
      <span className="flex h-6 shrink-0 items-center justify-center">
        <span className="h-sm w-22 rounded-full bg-sunken" />
      </span>
      {children}
    </div>
  );
}
