"use server";

import {
  actionOk,
  handleActionError,
  type ActionAuthInput,
} from "@/server/lib/action-helpers";
import { verifyTelegramRawInitData } from "@/server/lib/telegram-auth";
import { userService } from "@/server/modules/user/user.service";
import type { UserProfile } from "@/server/modules/user/user.type";
import type { ApiResponse } from "@/types/api.type";

export async function getCurrentUserAction(
  input: ActionAuthInput = {}
): Promise<ApiResponse<UserProfile>> {
  try {
    const telegramUser = verifyTelegramRawInitData(input.initData);
    const user = await userService.syncFromTelegram(telegramUser);
    return actionOk(user);
  } catch (error) {
    return handleActionError(
      "getCurrentUserAction",
      error,
      "Failed to load user profile."
    );
  }
}
