"use client";

import { useEffect, useRef, useState } from "react";
import "leaflet/dist/leaflet.css";
import type * as LeafletType from "leaflet";
import {
  Check,
  ChevronLeft,
  Layers,
  Loader2,
  LocateFixed,
  MapPin,
  Minus,
  Plus,
  Search,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDistance, isWithinGeofence } from "@/lib/geo";
import {
  attachTileLayer,
  clearStaleLeafletId,
  createPinIcon,
  searchPlaces,
  type Coordinates,
  type PlaceSearchResult,
  type TileStyle,
} from "./map-tiles";

export type FullScreenMapModalProps = {
  initialCoords: Coordinates;
  currentGps: Coordinates | null;
  radiusMeters: number;
  isLocating: boolean;
  readOnly?: boolean;
  title?: string;
  onClose: () => void;
  onConfirm?: (coords: Coordinates, suggestedName?: string) => void;
  onRequestGps: () => Promise<Coordinates | null>;
};

export function FullScreenMapModal({
  initialCoords,
  currentGps,
  radiusMeters,
  isLocating,
  readOnly = false,
  title = "Choose Location",
  onClose,
  onConfirm,
  onRequestGps,
}: FullScreenMapModalProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const leafletRef = useRef<typeof LeafletType | null>(null);
  const mapRef = useRef<LeafletType.Map | null>(null);
  const tileLayerRef = useRef<LeafletType.TileLayer | null>(null);
  const circleRef = useRef<LeafletType.Circle | null>(null);
  const fixedMarkerRef = useRef<LeafletType.Marker | null>(null);
  const gpsMarkerRef = useRef<LeafletType.CircleMarker | null>(null);
  const initialCoordsRef = useRef(initialCoords);
  const radiusRef = useRef(radiusMeters);
  const readOnlyRef = useRef(readOnly);

  const [isMapReady, setIsMapReady] = useState(false);
  const [tileStyle, setTileStyle] = useState<TileStyle>("street");
  const [selectedCoords, setSelectedCoords] =
    useState<Coordinates>(initialCoords);
  const [suggestedPlaceName, setSuggestedPlaceName] = useState<
    string | undefined
  >(undefined);
  const [isDragging, setIsDragging] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<PlaceSearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    let resizeObserver: ResizeObserver | null = null;

    async function initMap() {
      const container = containerRef.current;
      if (!container || mapRef.current) return;

      const leafletModule = await import("leaflet");
      if (cancelled || !containerRef.current) return;

      const L = (leafletModule.default ?? leafletModule) as typeof LeafletType;
      leafletRef.current = L;
      clearStaleLeafletId(containerRef.current);

      const start: [number, number] = [
        initialCoordsRef.current.latitude,
        initialCoordsRef.current.longitude,
      ];

      const map = L.map(containerRef.current, {
        center: start,
        zoom: 16,
        zoomControl: false,
      });

      tileLayerRef.current = attachTileLayer(L, map, "street");

      const circle = L.circle(start, {
        radius: radiusRef.current,
        color: "#0284c7",
        fillColor: "#0ea5e9",
        fillOpacity: 0.16,
        weight: 2,
      }).addTo(map);

      if (readOnlyRef.current) {
        fixedMarkerRef.current = L.marker(start, {
          interactive: false,
          icon: createPinIcon(L),
        }).addTo(map);
      } else {
        map.on("movestart", () => setIsDragging(true));
        map.on("move", () => circle.setLatLng(map.getCenter()));
        map.on("moveend", () => {
          setIsDragging(false);
          const center = map.getCenter();
          circle.setLatLng(center);
          setSelectedCoords({
            latitude: Number(center.lat.toFixed(6)),
            longitude: Number(center.lng.toFixed(6)),
          });
        });
        map.on("click", (event: LeafletType.LeafletMouseEvent) => {
          map.panTo(event.latlng, { animate: true });
        });
      }

      mapRef.current = map;
      circleRef.current = circle;
      setIsMapReady(true);

      if (typeof ResizeObserver !== "undefined" && containerRef.current) {
        resizeObserver = new ResizeObserver(() => map.invalidateSize());
        resizeObserver.observe(containerRef.current);
      }

      window.setTimeout(() => {
        if (!cancelled) map.invalidateSize();
      }, 150);
    }

    void initMap();

    return () => {
      cancelled = true;
      resizeObserver?.disconnect();
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        tileLayerRef.current = null;
        circleRef.current = null;
        fixedMarkerRef.current = null;
        gpsMarkerRef.current = null;
      }
      setIsMapReady(false);
    };
  }, []);

  useEffect(() => {
    if (!isMapReady) return;
    const L = leafletRef.current;
    const map = mapRef.current;
    if (!L || !map) return;

    if (tileLayerRef.current && map.hasLayer(tileLayerRef.current)) {
      map.removeLayer(tileLayerRef.current);
    }
    tileLayerRef.current = attachTileLayer(L, map, tileStyle);
  }, [tileStyle, isMapReady]);

  useEffect(() => {
    if (!isMapReady) return;
    const L = leafletRef.current;
    const map = mapRef.current;
    if (!L || !map) return;

    if (!currentGps) {
      gpsMarkerRef.current?.remove();
      gpsMarkerRef.current = null;
      return;
    }

    const pos: [number, number] = [currentGps.latitude, currentGps.longitude];
    if (gpsMarkerRef.current) {
      gpsMarkerRef.current.setLatLng(pos);
    } else {
      gpsMarkerRef.current = L.circleMarker(pos, {
        radius: 7,
        color: "#ffffff",
        weight: 3,
        fillColor: "#10b981",
        fillOpacity: 1,
      }).addTo(map);
    }
  }, [currentGps, isMapReady]);

  async function handleSearch() {
    const query = searchQuery.trim();
    if (!query) return;

    setIsSearching(true);
    setSearchError(null);
    setSearchResults([]);

    try {
      const items = await searchPlaces(query);
      if (items.length === 0) {
        setSearchError("No places found. Drag the map to pick your spot.");
      } else {
        setSearchResults(items);
      }
    } catch {
      setSearchError("Search unavailable right now. Drag the map directly.");
    } finally {
      setIsSearching(false);
    }
  }

  function handleSelectSearchResult(result: PlaceSearchResult) {
    const latitude = Number(parseFloat(result.lat).toFixed(6));
    const longitude = Number(parseFloat(result.lon).toFixed(6));
    if (Number.isNaN(latitude) || Number.isNaN(longitude)) return;

    const shortName = result.display_name.split(",")[0]?.trim();
    if (shortName) {
      setSuggestedPlaceName(shortName.slice(0, 80));
    }

    setSelectedCoords({ latitude, longitude });
    mapRef.current?.setView([latitude, longitude], 17, { animate: true });
    setSearchResults([]);
    setSearchError(null);
    setSearchQuery("");
  }

  async function handleFlyToMyGps() {
    const gps = currentGps ?? (await onRequestGps());
    if (!gps) return;

    setSuggestedPlaceName(undefined);
    setSelectedCoords(gps);
    mapRef.current?.setView([gps.latitude, gps.longitude], 17, {
      animate: true,
    });
  }

  const distanceInfo = currentGps
    ? isWithinGeofence(
        currentGps.latitude,
        currentGps.longitude,
        selectedCoords.latitude,
        selectedCoords.longitude,
        radiusMeters
      )
    : null;

  return (
    <div className="fixed inset-0 z-[1000] flex flex-col bg-background">
      {/* Top Bar */}
      <header className="z-20 flex flex-col gap-2 border-b bg-card px-3 py-2.5 shadow-xs">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1 rounded-full py-1 pr-2 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ChevronLeft className="size-4" />
            <span>Back</span>
          </button>

          <span className="text-sm font-semibold tracking-tight">{title}</span>

          <button
            type="button"
            onClick={() =>
              setTileStyle((prev) =>
                prev === "street" ? "satellite" : "street"
              )
            }
            className="inline-flex h-8 items-center gap-1.5 rounded-full border bg-background px-2.5 text-[11px] font-medium text-foreground transition-colors hover:bg-muted"
          >
            <Layers className="size-3.5 text-sky-600 dark:text-sky-400" />
            <span>{tileStyle === "street" ? "Satellite" : "Street"}</span>
          </button>
        </div>

        {!readOnly && (
          <div className="relative">
            <div className="flex items-center gap-1.5">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="text"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      void handleSearch();
                    }
                  }}
                  placeholder="Search street, office, school, or landmark..."
                  className="h-10 rounded-xl bg-muted/40 pr-8 pl-8 text-xs"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setSearchResults([]);
                      setSearchError(null);
                    }}
                    aria-label="Clear search"
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    <X className="size-3.5" />
                  </button>
                )}
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={() => void handleSearch()}
                disabled={isSearching || !searchQuery.trim()}
                className="h-10 rounded-xl px-3.5 text-xs"
              >
                {isSearching ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  "Search"
                )}
              </Button>
            </div>

            {searchError && (
              <p className="mt-1.5 text-[11px] text-muted-foreground">
                {searchError}
              </p>
            )}

            {searchResults.length > 0 && (
              <ul className="absolute right-0 left-0 z-30 mt-1.5 flex max-h-56 flex-col divide-y overflow-y-auto rounded-2xl border bg-card text-xs shadow-lg">
                {searchResults.map((result) => (
                  <li key={result.place_id}>
                    <button
                      type="button"
                      onClick={() => handleSelectSearchResult(result)}
                      className="flex w-full items-start gap-2.5 px-3.5 py-2.5 text-left transition-colors hover:bg-muted"
                    >
                      <MapPin className="mt-0.5 size-4 shrink-0 text-sky-600 dark:text-sky-400" />
                      <span className="line-clamp-2 text-xs leading-snug">
                        {result.display_name}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </header>

      {/* Full-Height Map Canvas */}
      <div className="relative flex-1 bg-muted">
        <div ref={containerRef} className="h-full w-full" />

        {!readOnly && (
          <div className="pointer-events-none absolute inset-0 z-[400] flex items-center justify-center">
            <div className="relative flex flex-col items-center">
              <div
                className={`flex size-10 items-center justify-center rounded-full border-[3px] border-white bg-sky-600 text-white shadow-lg transition-transform duration-150 ${
                  isDragging ? "-translate-y-2.5 scale-110" : "translate-y-0"
                }`}
              >
                <MapPin className="size-5" />
              </div>
              <span
                className={`mt-1 h-1.5 rounded-full bg-black/25 transition-all duration-150 ${
                  isDragging ? "w-2 opacity-40" : "w-3.5 opacity-70"
                }`}
              />
            </div>
          </div>
        )}

        <div className="absolute right-3.5 bottom-5 z-[400] flex flex-col gap-2">
          <div className="flex flex-col overflow-hidden rounded-2xl border bg-card/95 shadow-md backdrop-blur-sm">
            <button
              type="button"
              onClick={() => mapRef.current?.zoomIn()}
              aria-label="Zoom in"
              className="flex size-10 items-center justify-center text-foreground transition-colors hover:bg-muted"
            >
              <Plus className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => mapRef.current?.zoomOut()}
              aria-label="Zoom out"
              className="flex size-10 items-center justify-center border-t text-foreground transition-colors hover:bg-muted"
            >
              <Minus className="size-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => void handleFlyToMyGps()}
            disabled={isLocating}
            aria-label="Center on my current GPS location"
            className="flex size-10 items-center justify-center rounded-2xl border bg-card/95 text-emerald-600 shadow-md backdrop-blur-sm transition-colors hover:bg-muted disabled:opacity-60 dark:text-emerald-400"
          >
            <LocateFixed
              className={`size-4 ${isLocating ? "animate-pulse" : ""}`}
            />
          </button>
        </div>
      </div>

      {/* Bottom Action Sheet */}
      <footer className="z-20 border-t bg-card px-4 py-3.5 shadow-[0_-4px_20px_rgba(0,0,0,0.06)]">
        <div className="mx-auto flex w-full max-w-md flex-col gap-3">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-muted-foreground">
              {readOnly
                ? `${radiusMeters}m check-in zone`
                : "Move map or tap to position the pin"}
            </span>

            {distanceInfo && (
              <span
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  distanceInfo.inside
                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                    : "bg-red-500/15 text-red-700 dark:text-red-400"
                }`}
              >
                <span
                  className={`size-1.5 rounded-full ${
                    distanceInfo.inside ? "bg-emerald-500" : "bg-red-500"
                  }`}
                />
                {distanceInfo.inside
                  ? `In zone · ${formatDistance(distanceInfo.distanceMeters)}`
                  : `${formatDistance(distanceInfo.distanceMeters)} away`}
              </span>
            )}
          </div>

          {readOnly ? (
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="h-11 w-full rounded-2xl text-sm font-semibold"
            >
              Close Map
            </Button>
          ) : (
            <>
              <Button
                type="button"
                onClick={() => onConfirm?.(selectedCoords, suggestedPlaceName)}
                className="h-11 w-full rounded-2xl bg-gradient-to-r from-sky-500 to-blue-600 text-sm font-semibold text-white hover:brightness-105"
              >
                <Check className="size-4" />
                Confirm This Location
              </Button>
              <p className="text-center text-[11px] leading-snug text-muted-foreground">
                Built in my free time for learning — editing is open so you can
                freely test inside &amp; outside locations.
              </p>
            </>
          )}
        </div>
      </footer>
    </div>
  );
}
