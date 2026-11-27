"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getAttendanceAction } from "@/actions/attendance.action";
import {
  attendanceKeys,
  type AttendanceQuery,
  type AttendanceRecord,
  type AttendanceScanResult,
  type CheckInInput,
} from "@/app/attendance/attendance.type";
import { apiClient } from "@/lib/api-client";
import { useTelegram } from "./use-telegram";

/**
 * Shared filter tuple so Home, Attendance, and History reuse one single
 * TanStack Query cache entry instead of firing duplicate database queries.
 */
export const MY_ATTENDANCE_FILTERS = {
  scope: "mine",
  limit: 50,
} as const satisfies Partial<AttendanceQuery>;

export function useAttendanceList(filters?: Partial<AttendanceQuery>) {
  const { isReady, initData } = useTelegram();

  return useQuery<AttendanceRecord[], Error>({
    queryKey: attendanceKeys.list(filters),
    enabled: isReady,
    queryFn: async (): Promise<AttendanceRecord[]> => {
      const result = await getAttendanceAction({
        ...filters,
        initData: initData || undefined,
      });

      if (!result.success) {
        throw new Error(result.error.message);
      }

      return result.data;
    },
  });
}

export function useMyAttendance() {
  return useAttendanceList(MY_ATTENDANCE_FILTERS);
}

export function useRecordAttendance() {
  const queryClient = useQueryClient();

  return useMutation<AttendanceScanResult, Error, CheckInInput>({
    mutationFn: (payload) =>
      apiClient.post<AttendanceScanResult, CheckInInput>(
        "/api/attendance",
        payload
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: attendanceKeys.all });
    },
  });
}
