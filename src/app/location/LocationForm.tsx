"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { AlertTriangle, LocateFixed, Map, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  useCreateLocation,
  useGeolocation,
  useLocationState,
  useResetLocation,
  useTelegram,
} from "@/hooks";
import {
  ALLOWED_RADIUS_METERS,
  DEFAULT_LOCATION_RADIUS_METERS,
  formatDistance,
  isWithinGeofence,
  LOCATION_NAME_PRESETS,
  type AllowedRadiusMeters,
} from "@/lib/geo";
import { ActiveLocationCard } from "./ActiveLocationCard";
import { LocationPreviewMap } from "./LocationPreviewMap";
import { FALLBACK_MAP_CENTER, type Coordinates } from "./map-tiles";

const FullScreenMapModal = dynamic(
  () => import("./FullScreenMapModal").then((mod) => mod.FullScreenMapModal),
  { ssr: false }
);

type LocationFormProps = {
  embedded?: boolean;
};

export function LocationForm({ embedded = false }: LocationFormProps) {
  const router = useRouter();
  const [isEditing, setIsEditing] = useState(false);
  const [isMapModalOpen, setIsMapModalOpen] = useState(false);
  const [customCoords, setCustomCoords] = useState<Coordinates | null>(null);
  const [locationName, setLocationName] = useState("My Office");
  const [radiusMeters, setRadiusMeters] = useState<AllowedRadiusMeters>(
    DEFAULT_LOCATION_RADIUS_METERS
  );

  const { notifyHaptic } = useTelegram();
  const { data: locationState, isPending } = useLocationState();
  const activeLocation = locationState?.activeLocation ?? null;
  const canManage = locationState?.canManageOwnLocation ?? true;

  const {
    coords: currentGps,
    isLocating,
    error: geoError,
    refresh: requestPosition,
  } = useGeolocation({
    autoStart: !isPending,
  });

  const createLocation = useCreateLocation();
  const resetLocation = useResetLocation();

  const currentGpsCoords: Coordinates | null = currentGps
    ? {
        latitude: Number(currentGps.latitude.toFixed(6)),
        longitude: Number(currentGps.longitude.toFixed(6)),
      }
    : null;

  async function requestGpsCoords(): Promise<Coordinates | null> {
    const pos = await requestPosition();
    if (!pos) return null;
    return {
      latitude: Number(pos.latitude.toFixed(6)),
      longitude: Number(pos.longitude.toFixed(6)),
    };
  }

  function handleStartChangeLocation() {
    setLocationName(activeLocation?.name ?? "My Office");
    setRadiusMeters(
      (ALLOWED_RADIUS_METERS.includes(
        activeLocation?.radiusMeters as AllowedRadiusMeters
      )
        ? activeLocation?.radiusMeters
        : DEFAULT_LOCATION_RADIUS_METERS) as AllowedRadiusMeters
    );
    setCustomCoords(null);
    setIsEditing(true);
    if (!currentGps) {
      void requestPosition();
    }
  }

  function handleCancelChange() {
    setIsEditing(false);
    setCustomCoords(null);
  }

  function handleConfirmMapPick(coords: Coordinates, suggestedName?: string) {
    setCustomCoords(coords);
    if (suggestedName) {
      const isDefaultOrBlank =
        !locationName.trim() ||
        (LOCATION_NAME_PRESETS as readonly string[]).includes(
          locationName.trim()
        );
      if (isDefaultOrBlank) {
        setLocationName(suggestedName);
      }
    }
    setIsMapModalOpen(false);
  }

  async function handleResetToCurrentGps() {
    setCustomCoords(null);
    if (!currentGps) {
      await requestPosition();
    }
  }

  async function handleSaveLocation() {
    const target = customCoords ?? currentGpsCoords ?? (await requestGpsCoords());
    if (!target) {
      notifyHaptic("error");
      return;
    }

    createLocation.mutate(
      {
        name: locationName.trim() || "My Office",
        latitude: target.latitude,
        longitude: target.longitude,
        radiusMeters,
      },
      {
        onSuccess: () => {
          setIsEditing(false);
          setCustomCoords(null);
          notifyHaptic("success");
          if (!embedded) {
            router.push("/attendance");
          }
        },
        onError: () => notifyHaptic("error"),
      }
    );
  }

  function handleResetActive() {
    resetLocation.mutate(undefined, {
      onSuccess: () => {
        setIsEditing(false);
        setCustomCoords(null);
        setLocationName("My Office");
        setRadiusMeters(DEFAULT_LOCATION_RADIUS_METERS);
        notifyHaptic("warning");
      },
      onError: () => notifyHaptic("error"),
    });
  }

  if (isPending) {
    return (
      <div className="card-shadow h-80 animate-pulse rounded-3xl border bg-card/70" />
    );
  }

  const isBusy = createLocation.isPending || resetLocation.isPending;
  const activeError =
    (!customCoords ? geoError : null) ??
    createLocation.error?.message ??
    resetLocation.error?.message ??
    null;

  if (activeLocation && !embedded && !isEditing) {
    return (
      <>
        <ActiveLocationCard
          location={activeLocation}
          currentGps={currentGpsCoords}
          canManage={canManage}
          isBusy={isBusy}
          isResetting={resetLocation.isPending}
          isMapModalOpen={isMapModalOpen}
          errorMessage={activeError}
          onExpandMap={() => setIsMapModalOpen(true)}
          onChangeLocation={handleStartChangeLocation}
          onResetLocation={handleResetActive}
        />

        {isMapModalOpen && (
          <FullScreenMapModal
            initialCoords={{
              latitude: activeLocation.latitude,
              longitude: activeLocation.longitude,
            }}
            currentGps={currentGpsCoords}
            radiusMeters={activeLocation.radiusMeters}
            isLocating={isLocating}
            readOnly
            title={activeLocation.name}
            onClose={() => setIsMapModalOpen(false)}
            onRequestGps={requestGpsCoords}
          />
        )}
      </>
    );
  }

  const isCustomLocation = Boolean(customCoords);
  const previewCoords: Coordinates =
    customCoords ?? currentGpsCoords ?? FALLBACK_MAP_CENTER;

  const customDistance =
    customCoords && currentGpsCoords
      ? isWithinGeofence(
          currentGpsCoords.latitude,
          currentGpsCoords.longitude,
          customCoords.latitude,
          customCoords.longitude,
          radiusMeters
        )
      : null;

  return (
    <>
      <div className="card-shadow overflow-hidden rounded-3xl border bg-card">
        <LocationPreviewMap
          value={previewCoords}
          currentGps={currentGpsCoords}
          radiusMeters={radiusMeters}
          height={240}
          isWaitingForGps={!isCustomLocation && !currentGpsCoords && isLocating}
          onExpand={isMapModalOpen ? undefined : () => setIsMapModalOpen(true)}
        />

        <div className="flex flex-col gap-4 border-t p-4">
          {embedded && (
            <div className="flex flex-col gap-0.5">
              <h2 className="text-sm font-semibold tracking-tight">
                Set Your Check-In Location
              </h2>
              <p className="text-xs text-muted-foreground">
                Defaults to your current GPS, or open the map to choose another
                spot.
              </p>
            </div>
          )}

          {/* Location Source Row */}
          <div className="flex items-center justify-between gap-2 rounded-2xl border bg-muted/40 px-3 py-2.5">
            <div className="flex min-w-0 items-center gap-2">
              <span
                className={`size-2 shrink-0 rounded-full ${
                  isCustomLocation
                    ? customDistance && !customDistance.inside
                      ? "bg-red-500"
                      : "bg-sky-500"
                    : currentGpsCoords
                      ? "bg-emerald-500"
                      : isLocating
                        ? "animate-pulse bg-sky-500"
                        : "bg-amber-500"
                }`}
              />
              <div className="flex min-w-0 flex-col">
                <span className="truncate text-xs font-semibold text-foreground">
                  {isCustomLocation ? "Chosen on Map" : "Current Location"}
                </span>
                <span className="truncate text-[11px] text-muted-foreground">
                  {isCustomLocation
                    ? customDistance
                      ? customDistance.inside
                        ? `Inside zone · ${formatDistance(customDistance.distanceMeters)} away`
                        : `${formatDistance(customDistance.distanceMeters)} from your GPS`
                      : "Custom map pin selected"
                    : currentGpsCoords
                      ? "Using your live GPS (default)"
                      : isLocating
                        ? "Detecting GPS..."
                        : "Allow GPS or choose on map"}
                </span>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              {isCustomLocation && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => void handleResetToCurrentGps()}
                  disabled={isBusy}
                  className="h-8 rounded-xl px-2 text-xs text-muted-foreground hover:text-foreground"
                >
                  <LocateFixed className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                  GPS
                </Button>
              )}

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsMapModalOpen(true)}
                disabled={isBusy}
                className="h-8 rounded-xl bg-card px-2.5 text-xs font-semibold"
              >
                <Map className="size-3.5 text-sky-600 dark:text-sky-400" />
                {isCustomLocation ? "Change" : "Choose on Map"}
              </Button>
            </div>
          </div>

          {/* Location Name + Presets */}
          <div className="flex flex-col gap-2">
            <label
              htmlFor="setup-location-name"
              className="text-xs font-medium text-foreground"
            >
              Location Name
            </label>
            <Input
              id="setup-location-name"
              type="text"
              className="h-10 rounded-xl px-3 text-sm"
              placeholder="e.g. My Office, School Campus"
              value={locationName}
              onChange={(event) => setLocationName(event.target.value)}
              maxLength={80}
              disabled={isBusy}
            />
            <div className="flex flex-wrap gap-1.5">
              {LOCATION_NAME_PRESETS.map((preset) => {
                const isSelected = locationName === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setLocationName(preset)}
                    disabled={isBusy}
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      isSelected
                        ? "border-sky-600 bg-sky-600 text-white"
                        : "border-border bg-muted/50 text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {preset}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Zone Radius Segmented Control */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex flex-col">
              <span className="text-xs font-medium text-foreground">
                Zone Radius
              </span>
              <span className="text-[11px] text-muted-foreground">
                {radiusMeters === 50
                  ? "Recommended indoors"
                  : radiusMeters === 20
                    ? "Tight zone"
                    : "Wide zone"}
              </span>
            </div>

            <div className="inline-flex rounded-xl border bg-muted/50 p-0.5">
              {ALLOWED_RADIUS_METERS.map((meters) => {
                const isSelected = radiusMeters === meters;
                return (
                  <button
                    key={meters}
                    type="button"
                    onClick={() => setRadiusMeters(meters)}
                    disabled={isBusy}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                      isSelected
                        ? "bg-card text-foreground shadow-xs"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {meters}m
                  </button>
                );
              })}
            </div>
          </div>

          {activeError && (
            <div className="flex items-start gap-2 rounded-2xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-700 dark:text-red-300">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" />
              <span className="leading-relaxed">{activeError}</span>
            </div>
          )}

          {/* Save / Cancel Row */}
          <div className="flex items-center gap-2 pt-0.5">
            {isEditing && (
              <Button
                type="button"
                variant="outline"
                onClick={handleCancelChange}
                disabled={isBusy}
                className="h-11 rounded-2xl px-4 text-xs font-semibold"
              >
                Cancel
              </Button>
            )}

            <Button
              type="button"
              onClick={() => void handleSaveLocation()}
              disabled={
                isBusy || (!isCustomLocation && isLocating && !currentGpsCoords)
              }
              className="h-11 flex-1 rounded-2xl bg-gradient-to-r from-sky-500 to-blue-600 text-sm font-semibold text-white hover:brightness-105 active:scale-[0.99]"
            >
              {isCustomLocation ? (
                <MapPin className="size-4" />
              ) : (
                <LocateFixed
                  className={`size-4 ${isLocating ? "animate-pulse" : ""}`}
                />
              )}
              {createLocation.isPending
                ? "Saving..."
                : isCustomLocation
                  ? "Save Chosen Location"
                  : isLocating && !currentGpsCoords
                    ? "Detecting GPS..."
                    : "Save Current Location"}
            </Button>
          </div>
        </div>
      </div>

      {isMapModalOpen && (
        <FullScreenMapModal
          initialCoords={previewCoords}
          currentGps={currentGpsCoords}
          radiusMeters={radiusMeters}
          isLocating={isLocating}
          title="Choose Location"
          onClose={() => setIsMapModalOpen(false)}
          onConfirm={handleConfirmMapPick}
          onRequestGps={requestGpsCoords}
        />
      )}
    </>
  );
}
