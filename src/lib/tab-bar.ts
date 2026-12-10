// Screens that hide the tab bar. The fixed footer and the tab bar both use this
// so they never drift apart.
export const TAB_BAR_HIDDEN_PATHS = ["/start", "/start/debrief"] as const;

export function isTabBarHidden(pathname: string): boolean {
  return (TAB_BAR_HIDDEN_PATHS as readonly string[]).includes(pathname);
}
