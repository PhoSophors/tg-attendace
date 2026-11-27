"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createLocationAction,
  getCurrentUserAction,
  getLocationStateAction,
  resetLocationAction,
} from "@/actions";
import type {
  CreateLocationInput,
  UserLocationState,
} from "@/server/modules/location/location.type";
import type { UserProfile } from "@/server/modules/user/user.type";
import { useTelegram } from "./use-telegram";

export const userKeys = {
  all: ["user"] as const,
  me: () => [...userKeys.all, "me"] as const,
};

export const locationKeys = {
  all: ["location"] as const,
  state: () => [...locationKeys.all, "state"] as const,
};

export function useCurrentUser() {
  const { isReady, initData } = useTelegram();

  return useQuery<UserProfile, Error>({
    queryKey: userKeys.me(),
    enabled: isReady,
    staleTime: 5 * 60_000,
    queryFn: async (): Promise<UserProfile> => {
      const result = await getCurrentUserAction({
        initData: initData || undefined,
      });

      if (!result.success) {
        throw new Error(result.error.message);
      }

      return result.data;
    },
  });
}

export function useLocationState() {
  const { isReady, initData } = useTelegram();

  return useQuery<UserLocationState, Error>({
    queryKey: locationKeys.state(),
    enabled: isReady,
    staleTime: 60_000,
    queryFn: async (): Promise<UserLocationState> => {
      const result = await getLocationStateAction({
        initData: initData || undefined,
      });

      if (!result.success) {
        throw new Error(result.error.message);
      }

      return result.data;
    },
  });
}

export function useCreateLocation() {
  const queryClient = useQueryClient();
  const { initData } = useTelegram();

  return useMutation<UserLocationState, Error, CreateLocationInput>({
    mutationFn: async (input) => {
      const result = await createLocationAction({
        ...input,
        initData: initData || undefined,
      });

      if (!result.success) {
        throw new Error(result.error.message);
      }

      return result.data;
    },
    onSuccess: (nextState) => {
      queryClient.setQueryData(locationKeys.state(), nextState);
    },
  });
}

export function useResetLocation() {
  const queryClient = useQueryClient();
  const { initData } = useTelegram();

  return useMutation<UserLocationState, Error, void>({
    mutationFn: async () => {
      const result = await resetLocationAction({
        initData: initData || undefined,
      });

      if (!result.success) {
        throw new Error(result.error.message);
      }

      return result.data;
    },
    onSuccess: (nextState) => {
      // Only updates active location state — attendance history cache is untouched.
      queryClient.setQueryData(locationKeys.state(), nextState);
    },
  });
}
