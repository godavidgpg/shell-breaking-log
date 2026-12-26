import { ViewTransition, type ReactNode } from "react";

/**
 * A template remounts on every navigation, so this is where a page leaves and the next one arrives.
 * The animations are in globals.css under "View transitions"; browsers without the API just swap pages.
 */
export default function Template({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter="page-enter" exit="page-exit" default="none">
      <div>{children}</div>
    </ViewTransition>
  );
}
