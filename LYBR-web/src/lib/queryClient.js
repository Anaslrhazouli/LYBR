import { QueryClient } from '@tanstack/react-query';

// Shared QueryClient instance - used by main.jsx and can be accessed for cache operations
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60 * 1000,
      refetchOnWindowFocus: false,
    },
  },
});
