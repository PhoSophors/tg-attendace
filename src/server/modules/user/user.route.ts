import "server-only";

import { BaseRoute } from "@/server/base";
import { userController, type UserController } from "./user.controller";

export class UserRoute extends BaseRoute<UserController> {
  constructor(controller: UserController = userController) {
    super(controller);
  }

  protected override registerRoutes(): void {
    this.get(this.controller.getMe).post(this.controller.syncProfile);
  }
}

export const userRoute = new UserRoute();
export const GET = userRoute.bind("GET");
export const POST = userRoute.bind("POST");
