import { useMemo, useState } from 'react';
import { Navigate, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import { Button } from '@consta/uikit/Button';
import { Select } from '@consta/uikit/Select';
import { TextField } from '@consta/uikit/TextField';
import { goRestApi } from './api';
import { useAsyncData } from './hooks';
import type { GoRestPost, GoRestUser, PageResponse, PageSize, ViewMode } from './types';

const pageSizeItems = [
  { label: '10 строк', value: 10 as const },
  { label: '25 строк', value: 25 as const },
  { label: '50 строк', value: 50 as const },
];

const modeItems: Array<{ label: string; value: ViewMode }> = [
  { label: 'Пользователи', value: 'users' },
  { label: 'Посты', value: 'posts' },
];

function splitName(fullName: string) {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  return {
    firstName: parts[0] ?? 'Без имени',
    lastName: parts.slice(1).join(' ') || 'Не указана',
  };
}

function useStoredToken() {
  const [token, setTokenState] = useState(() => localStorage.getItem('gorest-token') ?? '');

  const setToken = (value: string) => {
    setTokenState(value);
    localStorage.setItem('gorest-token', value);
  };

  return [token, setToken] as const;
}

export function App() {
  const [token, setToken] = useStoredToken();
  const [mode, setMode] = useState<ViewMode>('users');
  const tokenReady = token.trim().length > 0;

  return (
    <div className="app-shell">
      <header className="top-panel">
        <div>
          <p className="eyebrow">GoREST API viewer</p>
          <h1>Пользователи и посты</h1>
          <p className="lead">
            Небольшая панель для просмотра данных GoREST: списки, пагинация и карточки с подробностями.
          </p>
        </div>
        <div className="token-card">
          <TextField
            label="Access token"
            placeholder="Вставьте токен GoREST или public-demo"
            value={token}
            onChange={(value) => setToken(value ?? '')}
            status={tokenReady ? undefined : 'alert'}
            caption={tokenReady ? 'Для просмотра можно использовать public-demo.' : 'Токен не должен быть пустым.'}
            type="password"
            size="m"
          />
          <Button
            label="Вставить demo token"
            view="secondary"
            size="s"
            onClick={() => setToken('public-demo')}
          />
        </div>
      </header>

      <main className="workspace">
        <div className="toolbar">
          <div className="segment-control" role="tablist" aria-label="Режим отображения">
            {modeItems.map((item) => (
              <button
                className={item.value === mode ? 'segment-control__item active' : 'segment-control__item'}
                key={item.value}
                onClick={() => setMode(item.value)}
                type="button"
              >
                {item.label}
              </button>
            ))}
          </div>
          <span className={tokenReady ? 'soft-badge success' : 'soft-badge warning'}>
            {tokenReady ? 'Токен указан' : 'Ожидание токена'}
          </span>
        </div>

        <Routes>
          <Route
            path="/"
            element={mode === 'users'
              ? <UsersPage token={token} tokenReady={tokenReady} />
              : <PostsPage token={token} tokenReady={tokenReady} />}
          />
          <Route path="/users/:id" element={<UserDetails token={token} tokenReady={tokenReady} />} />
          <Route path="/posts/:id" element={<PostDetails token={token} tokenReady={tokenReady} />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}

function UsersPage({ token, tokenReady }: { token: string; tokenReady: boolean }) {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<PageSize>(10);
  const { data, loading, error } = useAsyncData<PageResponse<GoRestUser>>(
    () => goRestApi.getUsers(page, pageSize, token),
    [page, pageSize, token],
    tokenReady,
  );

  return (
    <section className="content-panel">
      <ListHeader title="Список пользователей" description="Клик по строке откроет карточку пользователя." />
      <DataState tokenReady={tokenReady} loading={loading} error={error} empty={!data?.data.length}>
        <table className="data-table">
          <thead>
            <tr>
              <th>Имя</th>
              <th>Фамилия</th>
              <th>Email</th>
            </tr>
          </thead>
          <tbody>
            {data?.data.map((user) => {
              const name = splitName(user.name);
              return (
                <tr key={user.id} onClick={() => navigate(`/users/${user.id}`)}>
                  <td>{name.firstName}</td>
                  <td>{name.lastName}</td>
                  <td>{user.email}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </DataState>
      <Pagination
        page={page}
        pages={data?.meta.pages ?? 1}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={(value) => {
          setPageSize(value);
          setPage(1);
        }}
      />
    </section>
  );
}

function PostsPage({ token, tokenReady }: { token: string; tokenReady: boolean }) {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<PageSize>(10);
  const { data, loading, error } = useAsyncData<PageResponse<GoRestPost>>(
    () => goRestApi.getPosts(page, pageSize, token),
    [page, pageSize, token],
    tokenReady,
  );

  return (
    <section className="content-panel">
      <ListHeader title="Список постов" description="Карточка поста содержит текст и комментарии." />
      <DataState tokenReady={tokenReady} loading={loading} error={error} empty={!data?.data.length}>
        <table className="data-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Заголовок</th>
            </tr>
          </thead>
          <tbody>
            {data?.data.map((post) => (
              <tr key={post.id} onClick={() => navigate(`/posts/${post.id}`)}>
                <td className="mono">{post.id}</td>
                <td>{post.title}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </DataState>
      <Pagination
        page={page}
        pages={data?.meta.pages ?? 1}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={(value) => {
          setPageSize(value);
          setPage(1);
        }}
      />
    </section>
  );
}

function UserDetails({ token, tokenReady }: { token: string; tokenReady: boolean }) {
  const navigate = useNavigate();
  const params = useParams();
  const id = Number(params.id);
  const { data: user, loading, error } = useAsyncData(
    () => goRestApi.getUser(id, token),
    [id, token],
    tokenReady && Number.isFinite(id),
  );

  return (
    <section className="content-panel detail-panel">
      <Button label="Назад к списку" view="secondary" onClick={() => navigate('/')} />
      <DataState tokenReady={tokenReady} loading={loading} error={error} empty={!user}>
        {user && (
          <article className="detail-grid">
            <div>
              <p className="eyebrow">Пользователь #{user.id}</p>
              <h2>{user.name}</h2>
              <p className="lead">{user.email}</p>
            </div>
            <dl className="facts">
              <div><dt>Пол</dt><dd>{user.gender}</dd></div>
              <div><dt>Статус</dt><dd>{user.status}</dd></div>
            </dl>
          </article>
        )}
      </DataState>
    </section>
  );
}

function PostDetails({ token, tokenReady }: { token: string; tokenReady: boolean }) {
  const navigate = useNavigate();
  const params = useParams();
  const id = Number(params.id);
  const { data, loading, error } = useAsyncData(
    async () => {
      const [post, comments] = await Promise.all([
        goRestApi.getPost(id, token),
        goRestApi.getPostComments(id, token),
      ]);
      return { post, comments };
    },
    [id, token],
    tokenReady && Number.isFinite(id),
  );

  return (
    <section className="content-panel detail-panel">
      <Button label="Назад к списку" view="secondary" onClick={() => navigate('/')} />
      <DataState tokenReady={tokenReady} loading={loading} error={error} empty={!data}>
        {data && (
          <article className="post-layout">
            <div className="post-body">
              <p className="eyebrow">Пост #{data.post.id}</p>
              <h2>{data.post.title}</h2>
              <p>{data.post.body}</p>
            </div>
            <div className="comments">
              <div className="comments-head">
                <h3>Комментарии</h3>
                <span className="soft-badge neutral">{data.comments.length}</span>
              </div>
              {data.comments.length === 0 ? (
                <p className="muted">К этому посту пока нет комментариев.</p>
              ) : data.comments.map((comment) => (
                <div className="comment" key={comment.id}>
                  <strong>{comment.name}</strong>
                  <span>{comment.email}</span>
                  <p>{comment.body}</p>
                </div>
              ))}
            </div>
          </article>
        )}
      </DataState>
    </section>
  );
}

function ListHeader({ title, description }: { title: string; description: string }) {
  return (
    <div className="list-header">
      <div>
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
    </div>
  );
}

function DataState({
  tokenReady,
  loading,
  error,
  empty,
  children,
}: {
  tokenReady: boolean;
  loading: boolean;
  error: string | null;
  empty: boolean;
  children: React.ReactNode;
}) {
  if (!tokenReady) {
    return <div className="state-box">Укажите access token, чтобы загрузить данные.</div>;
  }

  if (loading) {
    return (
      <div className="skeleton-list" aria-label="Загрузка">
        {Array.from({ length: 6 }).map((_, index) => (
          <div className="skeleton-row" key={index} />
        ))}
      </div>
    );
  }

  if (error) {
    return <div className="state-box state-error">{error}</div>;
  }

  if (empty) {
    return <div className="state-box">Данных для отображения нет.</div>;
  }

  return <>{children}</>;
}

function Pagination({
  page,
  pages,
  pageSize,
  onPageChange,
  onPageSizeChange,
}: {
  page: number;
  pages: number;
  pageSize: PageSize;
  onPageChange: (page: number) => void;
  onPageSizeChange: (value: PageSize) => void;
}) {
  const visiblePages = useMemo(() => {
    const start = Math.max(1, page - 2);
    const end = Math.min(pages, start + 4);
    return Array.from({ length: end - start + 1 }, (_, index) => start + index);
  }, [page, pages]);

  return (
    <div className="pagination">
      <div className="page-buttons">
        <Button
          label="Предыдущая"
          view="secondary"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        />
        {visiblePages.map((item) => (
          <button
            className={item === page ? 'page-number active' : 'page-number'}
            key={item}
            onClick={() => onPageChange(item)}
            type="button"
          >
            {item}
          </button>
        ))}
        <Button
          label="Следующая"
          view="secondary"
          disabled={page >= pages}
          onClick={() => onPageChange(page + 1)}
        />
      </div>
      <Select<{ label: string; value: PageSize }>
        items={pageSizeItems}
        value={pageSizeItems.find((item) => item.value === pageSize)}
        onChange={(item) => item && onPageSizeChange(item.value)}
        getItemLabel={(item) => item.label}
        getItemKey={(item) => item.value}
        size="s"
        form="brick"
        ariaLabel="Количество элементов на странице"
      />
    </div>
  );
}
