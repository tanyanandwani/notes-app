export interface Note {
  id: string;
  title: string;
  content: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export type SortField = "createdAt" | "updatedAt" | "title";
export type SortOrder = "asc" | "desc";

export interface ListNotesParams {
  search?: string;
  tag?: string;
  sort: SortField;
  order: SortOrder;
  page: number;
  pageSize: number;
}

export interface PaginatedNotes {
  items: Note[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface TagCount {
  tag: string;
  count: number;
}

export interface ApiError {
  error: {
    message: string;
    code: string;
    details?: Record<string, string[]>;
  };
}
