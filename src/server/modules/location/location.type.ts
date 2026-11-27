import { z } from "zod";
import {
  ALLOWED_RADIUS_METERS,
  DEFAULT_LOCATION_RADIUS_METERS,
} from "@/lib/geo";

export const createLocationInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Location name is required")
    .max(80)
    .default("My Office"),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  radiusMeters: z.coerce
    .number()
    .int()
    .refine(
      (value): value is (typeof ALLOWED_RADIUS_METERS)[number] =>
        (ALLOWED_RADIUS_METERS as readonly number[]).includes(value),
      "Radius must be 20m, 50m, or 100m"
    )
    .default(DEFAULT_LOCATION_RADIUS_METERS),
});

export const activateLocationInputSchema = z.object({
  locationId: z.uuid("Invalid location ID"),
});

export type CreateLocationInput = z.infer<typeof createLocationInputSchema>;
export type ActivateLocationInput = z.infer<typeof activateLocationInputSchema>;

export type LocationItem = {
  id: string;
  userId: string;
  name: string;
  latitude: number;
  longitude: number;
  radiusMeters: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export type UserLocationState = {
  activeLocation: LocationItem | null;
  locations: LocationItem[];
  canManageOwnLocation: boolean;
};
