export type TextQuery = { gutenbergId: string };

export interface ReaderPage {
  workId: string;
  title: string;
  authors: string[];
  page: number;
  pageCount: number;
  text: string;
}
