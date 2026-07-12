import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryKey,
} from "@tanstack/react-query";
import * as api from "../api/notesApi";
import type { ListNotesParams, Note, PaginatedNotes } from "../types/note";

const notesListKey = (params: ListNotesParams): QueryKey => ["notes", params];
const noteKey = (id: string): QueryKey => ["note", id];
const tagsKey: QueryKey = ["tags"];

export function useNotesList(params: ListNotesParams) {
  return useQuery({
    queryKey: notesListKey(params),
    queryFn: () => api.fetchNotes(params),
    placeholderData: (prev) => prev, // keep old list visible while refetching (no flash to loading)
  });
}

export function useNote(id: string | null) {
  return useQuery({
    queryKey: noteKey(id ?? ""),
    queryFn: () => api.fetchNote(id as string),
    enabled: !!id,
  });
}

export function useTags() {
  return useQuery({ queryKey: tagsKey, queryFn: api.fetchTags });
}

// --- Mutations with optimistic updates ---
//
// Pattern used by all three mutations below (create/update/delete):
//   1. onMutate: cancel in-flight refetches, snapshot current cache,
//      write the optimistic result into the cache immediately.
//   2. onError: if the server rejects it, restore the exact snapshot —
//      this is the "rollback on API failure" the brief asks for.
//   3. onSettled: refetch from the server so the cache is eventually
//      consistent with reality, regardless of success or failure.
//
// All list queries (any filter/sort/page combo currently cached) are
// updated together via the ["notes"] key prefix, so the optimistic change
// shows up immediately no matter which view the user is looking at.

export function useCreateNote() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: api.createNote,
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: ["notes"] });
      const previous = queryClient.getQueriesData<PaginatedNotes>({
        queryKey: ["notes"],
      });

      const optimisticNote: Note = {
        id: `optimistic-${Date.now()}`,
        title: input.title,
        content: input.content ?? "",
        tags: input.tags ?? [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        deletedAt: null,
      };

      queryClient.setQueriesData<PaginatedNotes>(
        { queryKey: ["notes"] },
        (old) =>
          old && {
            ...old,
            items: [optimisticNote, ...old.items],
            total: old.total + 1,
          }
      );

      return { previous, optimisticNote };
    },
    onError: (_err, _input, context) => {
      context?.previous.forEach(([key, data]) => {
        queryClient.setQueryData(key, data);
      });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["notes"] });
      queryClient.invalidateQueries({ queryKey: tagsKey });
    },
  });
}

export function useUpdateNote() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: Partial<{ title: string; content: string; tags: string[] }>;
    }) => api.updateNote(id, input),
    onMutate: async ({ id, input }) => {
      await queryClient.cancelQueries({ queryKey: ["notes"] });
      await queryClient.cancelQueries({ queryKey: noteKey(id) });

      const previousLists = queryClient.getQueriesData<PaginatedNotes>({
        queryKey: ["notes"],
      });
      const previousNote = queryClient.getQueryData<Note>(noteKey(id));

      const patch = { ...input, updatedAt: new Date().toISOString() };

      queryClient.setQueriesData<PaginatedNotes>(
        { queryKey: ["notes"] },
        (old) =>
          old && {
            ...old,
            items: old.items.map((n) => (n.id === id ? { ...n, ...patch } : n)),
          }
      );
      queryClient.setQueryData<Note>(
        noteKey(id),
        (old) => old && { ...old, ...patch }
      );

      return { previousLists, previousNote, id };
    },
    onError: (_err, _vars, context) => {
      context?.previousLists.forEach(([key, data]) => {
        queryClient.setQueryData(key, data);
      });
      if (context) {
        queryClient.setQueryData(noteKey(context.id), context.previousNote);
      }
    },
    onSettled: (_data, _err, { id }) => {
      queryClient.invalidateQueries({ queryKey: ["notes"] });
      queryClient.invalidateQueries({ queryKey: noteKey(id) });
      queryClient.invalidateQueries({ queryKey: tagsKey });
    },
  });
}

export function useDeleteNote() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: api.deleteNote,
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ["notes"] });
      const previous = queryClient.getQueriesData<PaginatedNotes>({
        queryKey: ["notes"],
      });

      queryClient.setQueriesData<PaginatedNotes>(
        { queryKey: ["notes"] },
        (old) =>
          old && {
            ...old,
            items: old.items.filter((n) => n.id !== id),
            total: Math.max(0, old.total - 1),
          }
      );

      return { previous };
    },
    onError: (_err, _id, context) => {
      context?.previous.forEach(([key, data]) => {
        queryClient.setQueryData(key, data);
      });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["notes"] });
      queryClient.invalidateQueries({ queryKey: tagsKey });
    },
  });
}
