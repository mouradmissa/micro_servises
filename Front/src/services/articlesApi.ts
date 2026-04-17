import {
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import type { Article, ArticleInput } from "@/types/article";

function mapArticle(raw: unknown): Article {
  const o = raw as Record<string, unknown>;
  return {
    id: String(o.id ?? ""),
    title: String(o.title ?? ""),
    content: String(o.content ?? ""),
    tags: Array.isArray(o.tags) ? (o.tags as string[]) : undefined,
    embedding: Array.isArray(o.embedding)
      ? (o.embedding as number[])
      : undefined,
    createdAt: o.createdAt != null ? String(o.createdAt) : undefined,
    updatedAt: o.updatedAt != null ? String(o.updatedAt) : undefined,
  };
}

export async function fetchArticles(): Promise<Article[]> {
  const r = await apiClient.get<unknown[]>("/articles");
  const data = r.data;
  return Array.isArray(data) ? data.map(mapArticle) : [];
}

export async function fetchArticleById(id: string): Promise<Article> {
  const r = await apiClient.get(`/articles/${encodeURIComponent(id)}`);
  return mapArticle(r.data);
}

export async function createArticle(input: ArticleInput): Promise<Article> {
  const r = await apiClient.post("/articles", input);
  return mapArticle(r.data);
}

export async function updateArticle(
  id: string,
  input: ArticleInput
): Promise<Article> {
  const r = await apiClient.put(
    `/articles/${encodeURIComponent(id)}`,
    input
  );
  return mapArticle(r.data);
}

export async function deleteArticle(id: string): Promise<void> {
  await apiClient.delete(`/articles/${encodeURIComponent(id)}`);
}

export async function searchArticlesKeyword(q: string): Promise<Article[]> {
  const r = await apiClient.get<unknown[]>("/articles/search", {
    params: { q },
  });
  const data = r.data;
  return Array.isArray(data) ? data.map(mapArticle) : [];
}

export async function searchArticlesSemantic(
  q: string,
  topK = 5
): Promise<Article[]> {
  const r = await apiClient.get<unknown[]>("/articles/semantic", {
    params: { q, topK },
  });
  const data = r.data;
  return Array.isArray(data) ? data.map(mapArticle) : [];
}

export function useArticles(enabled = true) {
  return useQuery({
    queryKey: ["articles"],
    queryFn: fetchArticles,
    enabled,
    staleTime: 1000 * 60 * 2,
  });
}

export function useArticleSearchKeyword(q: string, enabled: boolean) {
  const trimmed = q.trim();
  return useQuery({
    queryKey: ["articles", "search", trimmed],
    queryFn: () => searchArticlesKeyword(trimmed),
    enabled: enabled && trimmed.length > 0,
    staleTime: 1000 * 30,
  });
}

export function useArticleSearchSemantic(q: string, topK: number, enabled: boolean) {
  const trimmed = q.trim();
  return useQuery({
    queryKey: ["articles", "semantic", trimmed, topK],
    queryFn: () => searchArticlesSemantic(trimmed, topK),
    enabled: enabled && trimmed.length > 0,
    staleTime: 1000 * 30,
  });
}

export function useCreateArticle() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createArticle,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["articles"] });
    },
  });
}

export function useUpdateArticle() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: ArticleInput }) =>
      updateArticle(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["articles"] });
    },
  });
}

export function useDeleteArticle() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteArticle,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["articles"] });
    },
  });
}
