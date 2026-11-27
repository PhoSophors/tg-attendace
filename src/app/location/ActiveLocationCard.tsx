"use client";

import {
  AlertTriangle,
  CheckCircle2,
  Lock,
  MapPin,
  Navigation,
  Pencil,
  RotateCcw,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  formatDistance,
  getGoogleMapsDirectionsUrl,
  isWithinGeofence,
} from "@/lib/geo";
import type { LocationItem } from "@/server/modules/location/location.type";
import { LocationPreviewMap } from "./LocationPreviewMap";
import type { Coordinates } from "./map-tiles";

type ActiveLocationCardProps = {
  location: LocationItem;
  currentGps: Coordinates | null;
  canManage: boolean;
  isBusy: boolean;
  isResetting: boolean;
  isMapModalOpen: boolean;
  errorMessage: string | null;
  onExpandMap: () => void;
  onChangeLocation: () => void;
  onResetLocation: () => void;
};

export function ActiveLocationCard({
  location,
  currentGps,
  canManage,
  isBusy,
  isResetting,
  isMapModalOpen,
  errorMessage,
  onExpandMap,
  onChangeLocation,
  onResetLocation,
}: ActiveLocationCardProps) {
  const activeCoords: Coordinates = {
    latitude: location.latitude,
    longitude: location.longitude,
  };

  const distanceInfo = currentGps
    ? isWithinGeofence(
        currentGps.latitude,
        currentGps.longitude,
        location.latitude,
        location.longitude,
        location.radiusMeters
      )
    : null;

  return (
    <div className="card-shadow overflow-hidden rounded-3xl border bg-card">
      <LocationPreviewMap
        value={activeCoords}
        currentGps={currentGps}
        radiusMeters={location.radiusMeters}
        height={250}
        onExpand={isMapModalOpen ? undefined : onExpandMap}
      />

      <div className="flex flex-col gap-4 border-t p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <MapPin className="size-5" />
            </div>
            <div className="flex min-w-0 flex-col">
              <span className="truncate text-base font-semibold">
                {location.name}
              </span>
              <span className="text-xs text-muted-foreground">
                {location.radiusMeters}m check-in zone
                {distanceInfo
                  ? ` · ${formatDistance(distanceInfo.distanceMeters)} away`
                  : ""}
              </span>
            </div>
          </div>

          {distanceInfo ? (
            <Badge
              variant={distanceInfo.inside ? "green" : "red"}
              className="h-6 shrink-0 px-2.5"
            >
              {distanceInfo.inside ? "In Location" : "Outside"}
            </Badge>
          ) : (
            <Badge variant="green" className="h-6 shrink-0 px-2.5">
              <CheckCircle2 />
              Active
            </Badge>
          )}
        </div>

        {canManage ? (
          <div className="flex items-center gap-2">
            <Button
              type="button"
              onClick={onChangeLocation}
              disabled={isBusy}
              className="h-11 flex-1 rounded-2xl bg-gradient-to-r from-sky-500 to-blue-600 text-xs font-semibold text-white hover:brightness-105"
            >
              <Pencil className="size-3.5" />
              Change Location
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={onResetLocation}
              disabled={isBusy}
              className="h-11 rounded-2xl px-3.5 text-xs font-semibold"
            >
              <RotateCcw className="size-3.5" />
              {isResetting ? "..." : "Reset"}
            </Button>

            <a
              href={getGoogleMapsDirectionsUrl(
                location.latitude,
                location.longitude
              )}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Open in Google Maps"
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-2xl border bg-card text-sky-600 transition-colors hover:bg-muted dark:text-sky-400"
            >
              <Navigation className="size-4" />
            </a>
          </div>
        ) : (
          <div className="flex items-center justify-between border-t pt-3 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Lock className="size-3.5" />
              Managed by manager
            </span>
            <a
              href={getGoogleMapsDirectionsUrl(
                location.latitude,
                location.longitude
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-sky-600 hover:underline dark:text-sky-400"
            >
              <Navigation className="size-3.5" />
              Directions
            </a>
          </div>
        )}

        {errorMessage && (
          <div className="flex items-start gap-2 rounded-2xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-700 dark:text-red-300">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}
      </div>
    </div>
  );
}
