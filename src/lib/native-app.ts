type AppWindow = Window & {
  Capacitor?: {
    isNativePlatform?: () => boolean;
    getPlatform?: () => string;
  };
  androidBridge?: unknown;
  webkit?: { messageHandlers?: { bridge?: unknown } };
};

export function inNativeApp(): boolean {
  if (typeof window === "undefined") return false;
  const view = window as AppWindow;
  if (view.Capacitor?.isNativePlatform?.()) return true;
  const platform = view.Capacitor?.getPlatform?.();
  if (platform === "ios" || platform === "android") return true;
  if (view.androidBridge || view.webkit?.messageHandlers?.bridge) return true;
  return false;
}
