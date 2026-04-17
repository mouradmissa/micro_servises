/** Article MS5 (Mongo) — champs alignés sur le backend. */
export interface Article {
  id: string;
  title: string;
  content: string;
  tags?: string[];
  embedding?: number[];
  createdAt?: string;
  updatedAt?: string;
}

/** Corps autorisé pour création / mise à jour (pas d’embedding côté client). */
export interface ArticleInput {
  title: string;
  content: string;
  tags?: string[];
}
