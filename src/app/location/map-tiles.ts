import type * as LeafletType from "leaflet";

export type Coordinates = {
  latitude: number;
  longitude: number;
};

export type TileStyle = "street" | "satellite";

export type PlaceSearchResult = {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
};

export const FALLBACK_MAP_CENTER: Coordinates = {
  latitude: 11.5564,
  longitude: 104.9282,
};

const STREET_TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const FALLBACK_STREET_TILE_URL =
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}";
const SATELLITE_TILE_URL =
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";

export function clearStaleLeafletId(container: HTMLDivElement): void {
  const element = container as HTMLDivElement & { _leaflet_id?: number };
  if (element._leaflet_id !== undefined) {
    delete element._leaflet_id;
  }
}

export function createPinIcon(L: typeof LeafletType): LeafletType.DivIcon {
  return L.divIcon({
    className: "tg-location-pin",
    html: `<div style="display:flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:9999px;background:#0284c7;color:#ffffff;border:3px solid #ffffff;box-shadow:0 4px 12px rgba(2,132,199,0.45);">
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/></svg>
    </div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  });
}

/**
 * Attaches free, zero-API-key live map tiles (OpenStreetMap with Esri street
 * fallback, or Esri satellite imagery).
 */
export function attachTileLayer(
  L: typeof LeafletType,
  map: LeafletType.Map,
  style: TileStyle
): LeafletType.TileLayer {
  if (style === "satellite") {
    return L.tileLayer(SATELLITE_TILE_URL, {
      maxZoom: 19,
      attribution: "&copy; Esri",
    }).addTo(map);
  }

  const primary = L.tileLayer(STREET_TILE_URL, {
    maxZoom: 19,
    attribution: "&copy; OpenStreetMap",
  }).addTo(map);

  let switched = false;
  primary.on("tileerror", () => {
    if (switched || !map.hasLayer(primary)) return;
    switched = true;
    map.removeLayer(primary);
    L.tileLayer(FALLBACK_STREET_TILE_URL, {
      maxZoom: 19,
      attribution: "&copy; Esri",
    }).addTo(map);
  });

  return primary;
}

export async function searchPlaces(
  query: string
): Promise<PlaceSearchResult[]> {
  const response = await fetch(
    `https://nominatim.openstreetmap.org/search?format=json&limit=5&q=${encodeURIComponent(query)}`,
    {
      headers: { Accept: "application/json" },
    }
  );

  if (!response.ok) {
    throw new Error("Search unavailable");
  }

  return (await response.json()) as PlaceSearchResult[];
}
