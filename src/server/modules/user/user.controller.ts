import "server-only";

import type { NextRequest } from "next/server";
import { BaseController } from "@/server/base";
import { userService, type UserService } from "./user.service";

export class UserController extends BaseController {
  constructor(private readonly service: UserService = userService) {
    super();
  }

  getMe = (request: NextRequest) =>
    this.execute(async () => {
      const telegramUser = this.requireTelegramUser(request);
      const user = await this.service.syncFromTelegram(telegramUser);
      return this.ok(user);
    });

  syncProfile = (request: NextRequest) =>
    this.execute(async () => {
      const telegramUser = this.requireTelegramUser(request);
      const user = await this.service.syncFromTelegram(telegramUser);
      return this.ok(user, "User profile synced");
    });
}

export const userController = new UserController();
