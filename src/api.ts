import type { GoRestComment, GoRestPost, GoRestUser, PageResponse } from './types';

const API_URL = 'https://gorest.co.in/public/v2';

type RequestOptions = {
  token: string;
  params?: Record<string, string | number>;
};

function createHeaders(token: string): HeadersInit {
  const value = token.trim();

  if (value === 'public-demo') {
    return { Accept: 'application/json' };
  }

  return { Accept: 'application/json', Authorization: `Bearer ${value}` };
}

function readPagination(headers: Headers, fallbackPage: number, fallbackLimit: number) {
  return {
    total: Number(headers.get('x-pagination-total') ?? 0),
    pages: Number(headers.get('x-pagination-pages') ?? 1),
    page: Number(headers.get('x-pagination-page') ?? fallbackPage),
    limit: Number(headers.get('x-pagination-limit') ?? fallbackLimit),
  };
}

async function request<T>(path: string, { token, params }: RequestOptions): Promise<T> {
  const url = new URL(`${API_URL}${path}`);

  Object.entries(params ?? {}).forEach(([key, value]) => {
    url.searchParams.set(key, String(value));
  });

  const response = await fetch(url, {
    headers: createHeaders(token),
  });

  if (!response.ok) {
    const message = response.status === 401
      ? 'Токен не принят API. Проверьте значение access token.'
      : `GoREST вернул ошибку ${response.status}. Попробуйте повторить запрос.`;
    throw new Error(message);
  }

  return response.json() as Promise<T>;
}

async function requestPage<T>(
  path: string,
  page: number,
  limit: number,
  token: string,
): Promise<PageResponse<T>> {
  const url = new URL(`${API_URL}${path}`);
  url.searchParams.set('page', String(page));
  url.searchParams.set('per_page', String(limit));

  const response = await fetch(url, {
    headers: createHeaders(token),
  });

  if (!response.ok) {
    const message = response.status === 401
      ? 'Токен не принят API. Проверьте значение access token.'
      : `Не удалось загрузить данные. Код ответа: ${response.status}.`;
    throw new Error(message);
  }

  const data = await response.json() as T[];

  return {
    data,
    meta: readPagination(response.headers, page, limit),
  };
}

export const goRestApi = {
  getUsers: (page: number, limit: number, token: string) =>
    requestPage<GoRestUser>('/users', page, limit, token),

  getPosts: (page: number, limit: number, token: string) =>
    requestPage<GoRestPost>('/posts', page, limit, token),

  getUser: (id: number, token: string) =>
    request<GoRestUser>(`/users/${id}`, { token }),

  getPost: (id: number, token: string) =>
    request<GoRestPost>(`/posts/${id}`, { token }),

  getPostComments: (postId: number, token: string) =>
    request<GoRestComment[]>(`/posts/${postId}/comments`, { token }),
};
