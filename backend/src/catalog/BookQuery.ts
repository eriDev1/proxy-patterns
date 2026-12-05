import { Book } from './Book';

export interface BookQuery {
  search?: string;
  page: number;
  pageSize: number;
}

export interface BookPage {
  items: Book[];
  total: number;
}
