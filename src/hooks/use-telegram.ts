"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";
import type { TelegramWebApp, TelegramWebAppUser } from "@/types/telegram.type";

type TelegramState = {
  isReady: boolean;
  isInTelegram: boolean;
  initData: string;
  user: TelegramWebAppUser | null;
};

const SERVER_SNAPSHOT: TelegramState = {
  isReady: false,
  isInTelegram: false,
  initData: "",
  user: null,
};

let cachedClientSnapshot: TelegramState | null = null;
let cachedRawInitData: string | null = null;
let hasInitializedWebApp = false;

function getWebApp(): TelegramWebApp | undefined {
  if (typeof window === "undefined") return undefined;
  return window.Telegram?.WebApp;
}

function getClientSnapshot(): TelegramState {
  const webApp = getWebApp();
  const initData = webApp?.initData ?? "";

  if (cachedClientSnapshot && cachedRawInitData === initData) {
    return cachedClientSnapshot;
  }

  cachedRawInitData = initData;
  cachedClientSnapshot = {
    isReady: true,
    isInTelegram: Boolean(initData),
    initData,
    user: webApp?.initDataUnsafe?.user ?? null,
  };

  return cachedClientSnapshot;
}

function getServerSnapshot(): TelegramState {
  return SERVER_SNAPSHOT;
}

function subscribe(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }

  window.addEventListener("load", onStoreChange);
  return () => {
    window.removeEventListener("load", onStoreChange);
  };
}

export function useTelegram() {
  const state = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot
  );

  // Call Telegram WebApp ready/expand exactly once per session across all hook consumers.
  useEffect(() => {
    if (hasInitializedWebApp) return;
    const webApp = getWebApp();
    if (!webApp) return;
    hasInitializedWebApp = true;
    webApp.ready();
    webApp.expand();
  }, []);

  const notifyHaptic = useCallback((type: "success" | "error" | "warning") => {
    getWebApp()?.HapticFeedback?.notificationOccurred(type);
  }, []);

  return {
    ...state,
    notifyHaptic,
  };
}
