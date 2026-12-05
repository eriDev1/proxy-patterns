export interface Book {
  id: string;
  title: string;
  author: string;
  isbn: string;
  createdAt: string;
}

export interface NewBook {
  title: string;
  author: string;
  isbn: string;
}
