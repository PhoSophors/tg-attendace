"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type GeoCoordinates = {
  latitude: number;
  longitude: number;
  accuracy: number;
};

export type GeolocationStatus = "idle" | "locating" | "ready" | "error";

const PERMISSION_DENIED_CODE = 1;

function getFriendlyGeoError(error: { code: number }): string {
  switch (error.code) {
    case 1:
      return "Location access was denied. Please allow location permission to verify your check-in zone.";
    case 2:
      return "Unable to detect your GPS position right now. Try moving near a window or checking device location settings.";
    case 3:
      return "Location request timed out. Please tap refresh to try again.";
    default:
      return "Could not read your current location. Please try again.";
  }
}

type PositionAttemptResult =
  | { ok: true; coords: GeoCoordinates }
  | { ok: false; code: number };

function attemptGetPosition(
  options: PositionOptions,
  hardTimeoutMs: number
): Promise<PositionAttemptResult> {
  return new Promise((resolve) => {
    let settled = false;

    const finish = (result: PositionAttemptResult) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timerId);
      resolve(result);
    };

    // Hard JS timeout guard in case browser geolocation hangs without calling either callback
    const timerId = window.setTimeout(() => {
      finish({ ok: false, code: 3 });
    }, hardTimeoutMs);

    try {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          finish({
            ok: true,
            coords: {
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
              accuracy: Math.round(position.coords.accuracy),
            },
          });
        },
        (geoError) => {
          finish({ ok: false, code: geoError.code });
        },
        options
      );
    } catch {
      finish({ ok: false, code: 2 });
    }
  });
}

export function useGeolocation(options?: { autoStart?: boolean }) {
  const autoStart = options?.autoStart ?? false;
  const [coords, setCoords] = useState<GeoCoordinates | null>(null);
  const [status, setStatus] = useState<GeolocationStatus>("idle");
  const [error, setError] = useState<string | null>(null);

  const mountedRef = useRef(true);
  const coordsRef = useRef<GeoCoordinates | null>(null);
  const requestIdRef = useRef(0);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const requestPosition = useCallback(async (): Promise<GeoCoordinates | null> => {
    if (
      typeof window === "undefined" ||
      typeof navigator === "undefined" ||
      !("geolocation" in navigator)
    ) {
      if (mountedRef.current) {
        setStatus("error");
        setError("Location services are not supported on this device.");
      }
      return null;
    }

    const currentRequestId = ++requestIdRef.current;

    if (mountedRef.current) {
      setStatus("locating");
      setError(null);
    }

    // 1. Try high-accuracy fix first with a strict hard timeout
    let result = await attemptGetPosition(
      {
        enableHighAccuracy: true,
        timeout: 4_500,
        maximumAge: 5_000,
      },
      5_000
    );

    // 2. If high-accuracy timed out / stalled on desktop Wi-Fi, fall back to standard accuracy
    if (!result.ok && result.code !== PERMISSION_DENIED_CODE) {
      result = await attemptGetPosition(
        {
          enableHighAccuracy: false,
          timeout: 4_000,
          maximumAge: 30_000,
        },
        4_500
      );
    }

    if (!mountedRef.current || requestIdRef.current !== currentRequestId) {
      return result.ok ? result.coords : null;
    }

    if (result.ok) {
      coordsRef.current = result.coords;
      setCoords(result.coords);
      setStatus("ready");
      setError(null);
      return result.coords;
    }

    // If we already have a working GPS position and a manual refresh timed out,
    // stop spinning cleanly instead of staying stuck or wiping the existing fix.
    if (coordsRef.current && result.code !== PERMISSION_DENIED_CODE) {
      setStatus("ready");
      setError(null);
      return coordsRef.current;
    }

    setStatus("error");
    setError(getFriendlyGeoError({ code: result.code }));
    return null;
  }, []);

  useEffect(() => {
    if (!autoStart) return;
    if (
      typeof window === "undefined" ||
      typeof navigator === "undefined" ||
      !("geolocation" in navigator)
    ) {
      return;
    }

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        if (!mountedRef.current) return;
        const next: GeoCoordinates = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: Math.round(position.coords.accuracy),
        };
        coordsRef.current = next;
        setCoords(next);
        setStatus("ready");
        setError(null);
      },
      (geoError) => {
        if (!mountedRef.current) return;
        if (!coordsRef.current || geoError.code === PERMISSION_DENIED_CODE) {
          setStatus("error");
          setError(getFriendlyGeoError(geoError));
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10_000,
        maximumAge: 10_000,
      }
    );

    return () => {
      navigator.geolocation.clearWatch(watchId);
    };
  }, [autoStart]);

  return {
    coords,
    status,
    error,
    isLocating: status === "locating",
    refresh: requestPosition,
  };
}
