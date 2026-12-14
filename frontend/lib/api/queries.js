"use client";
// Provides queries frontend utilities.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient, demoMode } from ".";
export function useCollections() {
  return useQuery({
    queryKey: ["collections"],
    queryFn: () => apiClient.listCollections(),
  });
}

export function useGuides() {
  return useQuery({
    queryKey: ["guides"],
    queryFn: () => apiClient.listGuides(),
  });
}

export function useGuide(slug) {
  return useQuery({
    queryKey: ["guides", "slug", slug],
    queryFn: () => apiClient.getGuide(slug),
    enabled: Boolean(slug),
  });
}

export function useCreateCollection() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input) => apiClient.createCollection(input),
    onSuccess: async () =>
      queryClient.invalidateQueries({ queryKey: ["collections"] }),
  });
}

export function useUpdateCollection() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }) => apiClient.updateCollection(id, patch),
    onSuccess: async () =>
      queryClient.invalidateQueries({ queryKey: ["collections"] }),
  });
}

export function useDeleteCollection() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => apiClient.deleteCollection(id),
    onSuccess: async () =>
      queryClient.invalidateQueries({ queryKey: ["collections"] }),
  });
}

export function useAddCollectionItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, item }) => apiClient.addCollectionItem(id, item),
    onSuccess: async () =>
      queryClient.invalidateQueries({ queryKey: ["collections"] }),
  });
}

export function useRemoveCollectionItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, itemId }) => apiClient.removeCollectionItem(id, itemId),
    onSuccess: async () =>
      queryClient.invalidateQueries({ queryKey: ["collections"] }),
  });
}

export function useReorderCollection() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, itemIds }) => apiClient.reorderCollection(id, itemIds),
    onSuccess: async () =>
      queryClient.invalidateQueries({ queryKey: ["collections"] }),
  });
}

export function useShareCollection() {
  return useMutation({
    mutationFn: (id) => apiClient.shareCollection(id),
  });
}

export function useCreateGuide() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input) => apiClient.createGuide(input),
    onSuccess: async () =>
      queryClient.invalidateQueries({ queryKey: ["guides"] }),
  });
}

export function useUpdateGuide() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }) => apiClient.updateGuide(id, patch),
    onSuccess: async () =>
      queryClient.invalidateQueries({ queryKey: ["guides"] }),
  });
}

export function usePublishGuide() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, published }) =>
      apiClient.setGuidePublished(id, published),
    onSuccess: async () =>
      queryClient.invalidateQueries({ queryKey: ["guides"] }),
  });
}

export function useSaveGuide() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => apiClient.saveGuide(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["guides"] });
      await queryClient.invalidateQueries({ queryKey: ["saved"] });
    },
  });
}

export function useTrips() {
  return useQuery({
    queryKey: ["trips"],
    queryFn: () => apiClient.listTrips(),
  });
}
export function useTrip(id) {
  return useQuery({
    queryKey: ["trips", id],
    queryFn: () => apiClient.getTrip(id),
    enabled: id.length > 0,
  });
}
export function useSavedPlaces() {
  return useQuery({
    queryKey: ["saved"],
    queryFn: () => apiClient.listSaved(),
  });
}
export function useDiscoveries() {
  return useQuery({
    queryKey: ["discoveries"],
    queryFn: () => apiClient.listDiscoveries(),
  });
}
export function useSavePlace() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (place) => apiClient.saveItem(place),
    onSuccess: async () =>
      queryClient.invalidateQueries({ queryKey: ["saved"] }),
  });
}
export function useRemoveSavedPlace() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => apiClient.removeSavedItem(id),
    onSuccess: async () =>
      queryClient.invalidateQueries({ queryKey: ["saved"] }),
  });
}
export function useUpdateTrip() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (trip) => apiClient.updateTrip(trip),
    onSuccess: async (trip) => {
      queryClient.setQueryData(["trips", trip.id], trip);
      await queryClient.invalidateQueries({ queryKey: ["trips"], exact: true });
    },
  });
}
export function useAddBooking() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (booking) => apiClient.addBooking(booking),
    onSuccess: async () =>
      queryClient.invalidateQueries({ queryKey: ["bookings"] }),
  });
}
const POLL_MS = 60_000;

const WATCH_POLL_MS = 10_000;

export function useWatchCapabilities() {
  return useQuery({
    queryKey: ["watch-capabilities"],
    queryFn: () => apiClient.watchCapabilities(),
  });
}

export function useWatches() {
  return useQuery({
    queryKey: ["watches"],
    queryFn: () => apiClient.listWatches(),
    refetchInterval: (query) =>
      !demoMode && query.state.data?.some((watch) => watch.status === "active")
        ? WATCH_POLL_MS
        : false,
  });
}

export function useWatchChecks(id, refreshing) {
  return useQuery({
    queryKey: ["watches", id, "checks"],
    queryFn: () => apiClient.listWatchChecks(id),
    refetchInterval: refreshing ? WATCH_POLL_MS : false,
  });
}

export function useCreateWatch() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input) => apiClient.createWatch(input),
    onSuccess: async () =>
      queryClient.invalidateQueries({ queryKey: ["watches"] }),
  });
}

export function useSetWatchStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }) => apiClient.setWatchStatus(id, status),
    onSuccess: async () =>
      queryClient.invalidateQueries({ queryKey: ["watches"] }),
  });
}

export function useDeleteWatch() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => apiClient.deleteWatch(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["watches"] });
      await queryClient.invalidateQueries({ queryKey: ["updates"] });
    },
  });
}

export function useWatchResults(id, refreshing) {
  return useQuery({
    queryKey: ["watches", id, "results"],
    queryFn: () => apiClient.listWatchResults(id),
    refetchInterval: refreshing ? WATCH_POLL_MS : false,
    enabled: Boolean(id),
  });
}

export function useUpdates() {
  return useQuery({
    queryKey: ["updates"],
    queryFn: () => apiClient.listUpdates(),
    refetchInterval: POLL_MS,
  });
}

export function useUnreadUpdates() {
  return useQuery({
    queryKey: ["updates", "unread"],
    queryFn: () => apiClient.unreadUpdateCount(),
    refetchInterval: POLL_MS,
  });
}

export function useMarkUpdateRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => apiClient.markUpdateRead(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["updates"] });
    },
  });
}

export function useMarkAllUpdatesRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => apiClient.markAllUpdatesRead(),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["updates"] });
    },
  });
}

export function useSavePreferences() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (preferences) => apiClient.savePreferences(preferences),
    onSuccess: async () =>
      queryClient.invalidateQueries({ queryKey: ["preferences"] }),
  });
}
