"use client";

import { useEffect, useRef, useState } from "react";
import "leaflet/dist/leaflet.css";
import type * as LeafletType from "leaflet";
import { Loader2, Maximize2 } from "lucide-react";
import {
  attachTileLayer,
  clearStaleLeafletId,
  createPinIcon,
  type Coordinates,
} from "./map-tiles";

type LocationPreviewMapProps = {
  value: Coordinates;
  currentGps: Coordinates | null;
  radiusMeters: number;
  height?: number;
  isWaitingForGps?: boolean;
  onExpand?: () => void;
};

export function LocationPreviewMap({
  value,
  currentGps,
  radiusMeters,
  height = 240,
  isWaitingForGps = false,
  onExpand,
}: LocationPreviewMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const leafletRef = useRef<typeof LeafletType | null>(null);
  const mapRef = useRef<LeafletType.Map | null>(null);
  const markerRef = useRef<LeafletType.Marker | null>(null);
  const circleRef = useRef<LeafletType.Circle | null>(null);
  const gpsMarkerRef = useRef<LeafletType.CircleMarker | null>(null);
  const latestValueRef = useRef(value);
  const latestRadiusRef = useRef(radiusMeters);

  const [isMapReady, setIsMapReady] = useState(false);

  useEffect(() => {
    latestValueRef.current = value;
  }, [value]);

  useEffect(() => {
    latestRadiusRef.current = radiusMeters;
  }, [radiusMeters]);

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
        latestValueRef.current.latitude,
        latestValueRef.current.longitude,
      ];

      const map = L.map(containerRef.current, {
        center: start,
        zoom: 16,
        zoomControl: false,
        attributionControl: false,
        dragging: true,
        touchZoom: true,
        scrollWheelZoom: false,
        doubleClickZoom: true,
        boxZoom: false,
      });

      attachTileLayer(L, map, "street");

      const circle = L.circle(start, {
        radius: latestRadiusRef.current,
        color: "#0284c7",
        fillColor: "#0ea5e9",
        fillOpacity: 0.16,
        weight: 2,
      }).addTo(map);

      const marker = L.marker(start, {
        interactive: false,
        icon: createPinIcon(L),
      }).addTo(map);

      mapRef.current = map;
      markerRef.current = marker;
      circleRef.current = circle;
      setIsMapReady(true);

      if (typeof ResizeObserver !== "undefined" && containerRef.current) {
        resizeObserver = new ResizeObserver(() => map.invalidateSize());
        resizeObserver.observe(containerRef.current);
      }

      window.setTimeout(() => {
        if (!cancelled) map.invalidateSize();
      }, 120);
    }

    void initMap();

    return () => {
      cancelled = true;
      resizeObserver?.disconnect();
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        markerRef.current = null;
        circleRef.current = null;
        gpsMarkerRef.current = null;
      }
      setIsMapReady(false);
    };
  }, []);

  useEffect(() => {
    if (!isMapReady) return;
    const map = mapRef.current;
    const marker = markerRef.current;
    const circle = circleRef.current;
    if (!map || !marker || !circle) return;

    marker.setLatLng([value.latitude, value.longitude]);
    circle.setLatLng([value.latitude, value.longitude]);
    map.setView([value.latitude, value.longitude], 16, { animate: true });
  }, [value.latitude, value.longitude, isMapReady]);

  useEffect(() => {
    if (isMapReady && circleRef.current) {
      circleRef.current.setRadius(radiusMeters);
    }
  }, [radiusMeters, isMapReady]);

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
        radius: 6,
        color: "#ffffff",
        weight: 2.5,
        fillColor: "#10b981",
        fillOpacity: 1,
      }).addTo(map);
    }
  }, [currentGps, isMapReady]);

  return (
    <div className="relative bg-muted">
      <div
        ref={containerRef}
        style={{ height, width: "100%" }}
        className="relative w-full"
      />

      {isWaitingForGps && (
        <div className="pointer-events-none absolute inset-0 z-[350] flex items-center justify-center bg-background/55 backdrop-blur-[1px]">
          <div className="inline-flex items-center gap-2 rounded-full border bg-card px-3.5 py-1.5 text-xs font-medium shadow-sm">
            <Loader2 className="size-3.5 animate-spin text-sky-600 dark:text-sky-400" />
            <span>Detecting your GPS...</span>
          </div>
        </div>
      )}

      {onExpand && (
        <button
          type="button"
          onClick={onExpand}
          aria-label="Open full-screen map"
          className="absolute top-3 right-3 z-[400] inline-flex size-9 items-center justify-center rounded-xl border bg-card/95 text-foreground shadow-sm backdrop-blur-sm transition-colors hover:bg-card"
        >
          <Maximize2 className="size-4" />
        </button>
      )}
    </div>
  );
}
