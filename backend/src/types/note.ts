export interface Note {
  id: string;
  title: string;
  content: string;
  tags: string[];
  createdAt: string; // ISO timestamp
  updatedAt: string; // ISO timestamp
  deletedAt: string | null; // soft delete support (bonus), null = active
}

export type SortField = "createdAt" | "updatedAt" | "title";
export type SortOrder = "asc" | "desc";

export interface ListNotesQuery {
  search?: string;
  tag?: string;
  sort?: SortField;
  order?: SortOrder;
  page?: number;
  pageSize?: number;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
