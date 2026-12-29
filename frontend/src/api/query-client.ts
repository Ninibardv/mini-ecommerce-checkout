import { QueryClient } from '@tanstack/react-query';

export function createQueryClient(retry: number | false = 1): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry,
        // Report a missing connection instead of loading until it returns, and
        // still load again once it does.
        networkMode: 'always',
        refetchOnReconnect: true,
      },
    },
  });
}
