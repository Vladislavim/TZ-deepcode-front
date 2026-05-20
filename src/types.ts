export type ViewMode = 'users' | 'posts';

export type GoRestUser = {
  id: number;
  name: string;
  email: string;
  gender: string;
  status: string;
};

export type GoRestPost = {
  id: number;
  user_id: number;
  title: string;
  body: string;
};

export type GoRestComment = {
  id: number;
  post_id: number;
  name: string;
  email: string;
  body: string;
};

export type PaginationMeta = {
  total: number;
  pages: number;
  page: number;
  limit: number;
};

export type PageSize = 10 | 25 | 50;

export type PageResponse<T> = {
  data: T[];
  meta: PaginationMeta;
};
