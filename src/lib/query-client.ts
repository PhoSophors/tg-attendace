import { QueryClient } from "@tanstack/react-query";

function makeQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        retry: 1,
        refetchOnWindowFocus: false,
      },
      mutations: {
        retry: 0,
      },
    },
  });
}

let browserQueryClient: QueryClient | undefined;

export function getQueryClient(): QueryClient {
  // Always create a fresh QueryClient on the server to keep requests isolated.
  if (typeof window === "undefined") {
    return makeQueryClient();
  }

  // Reuse a single QueryClient instance in the browser across renders.
  browserQueryClient ??= makeQueryClient();
  return browserQueryClient;
}
