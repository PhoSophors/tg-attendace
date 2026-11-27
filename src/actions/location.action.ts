"use server";

import {
  actionOk,
  actionValidationError,
  handleActionError,
  type ActionAuthInput,
} from "@/server/lib/action-helpers";
import { verifyTelegramRawInitData } from "@/server/lib/telegram-auth";
import { locationService } from "@/server/modules/location/location.service";
import {
  createLocationInputSchema,
  type CreateLocationInput,
  type UserLocationState,
} from "@/server/modules/location/location.type";
import type { ApiResponse } from "@/types/api.type";

export type CreateLocationActionInput = CreateLocationInput & ActionAuthInput;

export async function getLocationStateAction(
  input: ActionAuthInput = {}
): Promise<ApiResponse<UserLocationState>> {
  try {
    const telegramUser = verifyTelegramRawInitData(input.initData);
    const state = await locationService.getState(telegramUser);
    return actionOk(state);
  } catch (error) {
    return handleActionError(
      "getLocationStateAction",
      error,
      "Failed to load location state."
    );
  }
}

export async function createLocationAction(
  input: CreateLocationActionInput
): Promise<ApiResponse<UserLocationState>> {
  try {
    const parsed = createLocationInputSchema.safeParse({
      name: input.name,
      latitude: input.latitude,
      longitude: input.longitude,
      radiusMeters: input.radiusMeters,
    });

    if (!parsed.success) {
      return actionValidationError(
        parsed.error,
        "Please provide a valid location name, coordinates, and radius."
      );
    }

    const telegramUser = verifyTelegramRawInitData(input.initData);
    const state = await locationService.createAndActivate(
      telegramUser,
      parsed.data
    );
    return actionOk(state, "Check-in location saved");
  } catch (error) {
    return handleActionError(
      "createLocationAction",
      error,
      "Failed to save check-in location."
    );
  }
}

export async function resetLocationAction(
  input: ActionAuthInput = {}
): Promise<ApiResponse<UserLocationState>> {
  try {
    const telegramUser = verifyTelegramRawInitData(input.initData);
    const state = await locationService.resetActive(telegramUser);
    return actionOk(state, "Active location reset");
  } catch (error) {
    return handleActionError(
      "resetLocationAction",
      error,
      "Failed to reset location."
    );
  }
}
