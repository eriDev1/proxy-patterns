export interface Bookmark {
  id: string;
  workId: string;
  title: string;
  coverUrl?: string;
  page: number;
  note: string;
  createdAt: string;
}

export interface NewBookmark {
  workId: string;
  page: number;
  note: string;
}

export type BookmarkQuery = { userId?: string; workId?: string };
