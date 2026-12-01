// A page's tabs: links in a row on a soft ground, the open one lifted on a
// card that slides to it. Each tab is its own address (/extensions/kits,
// /build/flow), so a tab can be opened from a link and survives a reload.

import { Link } from "react-router";
import { type ReactNode, useLayoutEffect, useRef } from "react";

import { cn } from "@/lib/utils";

export type PageTab<T extends string> = {
  id: T;
  icon: ReactNode;
  name: string;
  to: string;
};

export function PageTabs<T extends string>({
  tabs,
  tab,
  label,
}: Readonly<{ tabs: PageTab<T>[]; tab: T; label: string }>) {
  const links = useRef<Partial<Record<T, HTMLAnchorElement | null>>>({});
  const marker = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const at = links.current[tab];
    if (at && marker.current) {
      marker.current.style.left = `${String(at.offsetLeft)}px`;
      marker.current.style.width = `${String(at.offsetWidth)}px`;
      marker.current.style.display = "block";
    }
  }, [tab]);
  return (
    <div
      role="tablist"
      aria-label={label}
      className="relative inline-flex w-fit gap-1 rounded-xl bg-surface-2 p-1"
    >
      <span
        ref={marker}
        aria-hidden
        className="absolute top-1 bottom-1 hidden rounded-lg bg-card shadow-current transition-[left,width] duration-200 ease-out motion-reduce:transition-none"
      />
      {tabs.map(({ id, icon, name, to }) => (
        <Link
          key={id}
          ref={(el) => {
            links.current[id] = el;
          }}
          role="tab"
          to={to}
          aria-selected={tab === id}
          className={cn(
            "relative inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-[13px] font-medium transition-colors duration-200 [&_svg]:size-3.5",
            tab === id
              ? "text-foreground"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {icon}
          {name}
        </Link>
      ))}
    </div>
  );
}
