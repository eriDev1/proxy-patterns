export interface WorkQuery {
  workId: string;
}

export interface WorkDetails {
  workId: string;
  title: string;
  authors: string[];
  description?: string;
  subjects: string[];
  firstPublishDate?: string;
  coverUrl?: string;
}
