import "server-only";

import type { NextRequest } from "next/server";
import { BaseController } from "@/server/base";
import { locationService, type LocationService } from "./location.service";
import {
  activateLocationInputSchema,
  createLocationInputSchema,
} from "./location.type";

export class LocationController extends BaseController {
  constructor(private readonly service: LocationService = locationService) {
    super();
  }

  getState = (request: NextRequest) =>
    this.execute(async () => {
      const telegramUser = this.requireTelegramUser(request);
      const state = await this.service.getState(telegramUser);
      return this.ok(state);
    });

  create = (request: NextRequest) =>
    this.execute(async () => {
      const telegramUser = this.requireTelegramUser(request);
      const input = await this.parseBody(request, createLocationInputSchema);
      const state = await this.service.createAndActivate(telegramUser, input);
      return this.created(state, "Check-in location saved");
    });

  activate = (request: NextRequest) =>
    this.execute(async () => {
      const telegramUser = this.requireTelegramUser(request);
      const input = await this.parseBody(request, activateLocationInputSchema);
      const state = await this.service.activateExisting(
        telegramUser,
        input.locationId
      );
      return this.ok(state, "Active location updated");
    });

  reset = (request: NextRequest) =>
    this.execute(async () => {
      const telegramUser = this.requireTelegramUser(request);
      const state = await this.service.resetActive(telegramUser);
      return this.ok(state, "Active location reset");
    });
}

export const locationController = new LocationController();
