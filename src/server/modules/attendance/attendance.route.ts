import "server-only";

import { BaseRoute } from "@/server/base";
import {
  attendanceController,
  type AttendanceController,
} from "./attendance.controller";

export class AttendanceRoute extends BaseRoute<AttendanceController> {
  constructor(controller: AttendanceController = attendanceController) {
    super(controller);
  }

  protected override registerRoutes(): void {
    this.get(this.controller.getAll).post(this.controller.checkIn);
  }
}

export const attendanceRoute = new AttendanceRoute();
export const GET = attendanceRoute.bind("GET");
export const POST = attendanceRoute.bind("POST");
