import "server-only";

import { BaseRoute } from "@/server/base";
import {
  locationController,
  type LocationController,
} from "./location.controller";

export class LocationRoute extends BaseRoute<LocationController> {
  constructor(controller: LocationController = locationController) {
    super(controller);
  }

  protected override registerRoutes(): void {
    this.get(this.controller.getState)
      .post(this.controller.create)
      .patch(this.controller.activate)
      .delete(this.controller.reset);
  }
}

export const locationRoute = new LocationRoute();
export const GET = locationRoute.bind("GET");
export const POST = locationRoute.bind("POST");
export const PATCH = locationRoute.bind("PATCH");
export const DELETE = locationRoute.bind("DELETE");
