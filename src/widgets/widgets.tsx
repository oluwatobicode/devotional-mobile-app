import type { LambaWidgets } from "./types";

/**
 * Fallback for platforms without home screen widgets (web). The real widgets live in
 * widgets.ios.tsx and widgets.android.tsx; Metro picks the right file for each platform.
 */
export const widgets: LambaWidgets = {};
