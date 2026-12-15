/**
 * The global `JSX.Element` that Paper's slot props are typed with. React 19
 * dropped it, and Paper accepts no import, so `*.paper.tsx` files need it
 * declared here. Test-only: nothing in registry/test/ is distributed.
 */
import type { ReactElement } from "react";

declare global {
  namespace JSX {
    type Element = ReactElement;
  }
}
