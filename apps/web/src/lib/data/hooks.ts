"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Card } from "@nimantran/manifest";
import { dataKeys, useProjectData, type GuestUpsertInput, type ImportRow } from "./project-data";

/**
 * Auth-aware data hooks. Components call these instead of tRPC directly; the active ProjectData
 * (local for guests, remote for signed-in) decides where the data lives. Keys are shared so cache
 * invalidation works in both modes; `mode` is appended so switching (sign-in) refetches.
 */
export function useEditorLoad(projectId: string) {
  const data = useProjectData();
  return useQuery({
    queryKey: [...dataKeys.editorLoad(projectId), data.mode],
    queryFn: () => data.editorLoad(projectId),
  });
}

export function useGuestsList(projectId: string) {
  const data = useProjectData();
  return useQuery({
    queryKey: [...dataKeys.guestsList(projectId), data.mode],
    queryFn: () => data.guestsList(projectId),
  });
}

export function useSaveManifest(projectId: string) {
  const data = useProjectData();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (v: { cardId: string; manifest: Card }) =>
      data.saveManifest(projectId, v.cardId, v.manifest),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: dataKeys.editorLoad(projectId) }),
  });
}

export function useSetColumns(projectId: string) {
  const data = useProjectData();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (columns: string[]) => data.setColumns(projectId, columns),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: dataKeys.guestsList(projectId) }),
  });
}

export function useUpsertGuest(projectId: string) {
  const data = useProjectData();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (guest: GuestUpsertInput) => data.upsertGuest(projectId, guest),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: dataKeys.guestsList(projectId) }),
  });
}

export function useDeleteGuest(projectId: string) {
  const data = useProjectData();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (guestId: string) => data.deleteGuest(projectId, guestId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: dataKeys.guestsList(projectId) }),
  });
}

export function useImportGuests(projectId: string) {
  const data = useProjectData();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (v: { columns: string[]; guests: ImportRow[] }) =>
      data.importGuests(projectId, v.columns, v.guests),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: dataKeys.guestsList(projectId) }),
  });
}
