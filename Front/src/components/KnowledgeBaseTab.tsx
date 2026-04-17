"use client";

import React, { useState } from "react";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, Search, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import type { Article, ArticleInput } from "@/types/article";
import {
  useArticles,
  useCreateArticle,
  useUpdateArticle,
  useDeleteArticle,
  searchArticlesKeyword,
  searchArticlesSemantic,
} from "@/services/articlesApi";

function parseTags(s: string): string[] {
  return s
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
}

function snippetText(text: string, max = 120): string {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  return `${t.slice(0, max)}…`;
}

interface KnowledgeBaseTabProps {
  hasToken: boolean;
}

export function KnowledgeBaseTab({ hasToken }: KnowledgeBaseTabProps) {
  const { data: allArticles = [], isLoading, error, refetch } = useArticles(
    hasToken
  );
  const createM = useCreateArticle();
  const updateM = useUpdateArticle();
  const deleteM = useDeleteArticle();

  const [override, setOverride] = useState<Article[] | null>(null);
  const [overrideLabel, setOverrideLabel] = useState<string | null>(null);
  const [kwInput, setKwInput] = useState("");
  const [semInput, setSemInput] = useState("");
  const [semTopK, setSemTopK] = useState(5);
  const [searchBusy, setSearchBusy] = useState<"kw" | "sem" | null>(null);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Article | null>(null);
  const [formTitle, setFormTitle] = useState("");
  const [formContent, setFormContent] = useState("");
  const [formTags, setFormTags] = useState("");

  const displayed = override ?? allArticles;

  const errMsg =
    error && typeof error === "object" && "message" in error
      ? String((error as { message: unknown }).message)
      : error
        ? String(error)
        : null;

  const openNew = () => {
    setEditing(null);
    setFormTitle("");
    setFormContent("");
    setFormTags("");
    setDialogOpen(true);
  };

  const openEdit = (a: Article) => {
    setEditing(a);
    setFormTitle(a.title);
    setFormContent(a.content);
    setFormTags((a.tags ?? []).join(", "));
    setDialogOpen(true);
  };

  const submitForm = async () => {
    const payload: ArticleInput = {
      title: formTitle.trim(),
      content: formContent.trim(),
      tags: parseTags(formTags),
    };
    if (!payload.title || !payload.content) {
      toast.error("Titre et contenu requis");
      return;
    }
    try {
      if (editing) {
        await updateM.mutateAsync({ id: editing.id, data: payload });
        toast.success("Article mis a jour");
      } else {
        await createM.mutateAsync(payload);
        toast.success("Article cree");
      }
      setDialogOpen(false);
      setOverride(null);
      setOverrideLabel(null);
    } catch (e) {
      toast.error(
        e && typeof e === "object" && "message" in e
          ? String((e as { message: unknown }).message)
          : "Erreur enregistrement"
      );
    }
  };

  const handleDelete = async (a: Article) => {
    if (!confirm(`Supprimer « ${a.title} » ?`)) return;
    try {
      await deleteM.mutateAsync(a.id);
      toast.success("Article supprime");
      setOverride(null);
      setOverrideLabel(null);
    } catch (e) {
      toast.error(
        e && typeof e === "object" && "message" in e
          ? String((e as { message: unknown }).message)
          : "Erreur suppression"
      );
    }
  };

  const runKeywordSearch = async () => {
    const q = kwInput.trim();
    if (!q) {
      toast.error("Saisissez une requete");
      return;
    }
    setSearchBusy("kw");
    try {
      const rows = await searchArticlesKeyword(q);
      setOverride(rows);
      setOverrideLabel(`Mots-cles : « ${q} » (${rows.length} resultat(s))`);
    } catch (e) {
      toast.error(
        e && typeof e === "object" && "message" in e
          ? String((e as { message: unknown }).message)
          : "Recherche impossible"
      );
    } finally {
      setSearchBusy(null);
    }
  };

  const runSemanticSearch = async () => {
    const q = semInput.trim();
    if (!q) {
      toast.error("Saisissez une requete");
      return;
    }
    setSearchBusy("sem");
    try {
      const rows = await searchArticlesSemantic(q, semTopK);
      setOverride(rows);
      setOverrideLabel(
        `Semantique (top ${semTopK}) : « ${q} » (${rows.length} resultat(s))`
      );
    } catch (e) {
      toast.error(
        e && typeof e === "object" && "message" in e
          ? String((e as { message: unknown }).message)
          : "Recherche semantique impossible (MS5 / Mongo / modele HF)"
      );
    } finally {
      setSearchBusy(null);
    }
  };

  const clearOverride = () => {
    setOverride(null);
    setOverrideLabel(null);
    void refetch();
  };

  if (!hasToken) {
    return (
      <p className="text-sm text-muted-foreground">
        Obtenez un token Keycloak pour acceder a la base de connaissances (MS5).
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold">Base de connaissances (MS5)</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Articles via la gateway{" "}
            <code className="text-xs bg-muted px-1 rounded">/api/articles</code>{" "}
            — JWT requis.
          </p>
        </div>
        <Button className="gap-2 shrink-0" onClick={openNew}>
          <Plus className="w-4 h-4" /> Nouvel article
        </Button>
      </div>

      {errMsg && (
        <p className="text-sm text-amber-600 border border-amber-200 rounded-md p-3 bg-amber-50">
          {errMsg}
        </p>
      )}

      <div className="grid gap-4 md:grid-cols-2 rounded-md border p-4 bg-muted/30">
        <div className="space-y-2">
          <Label htmlFor="kb-kw">Recherche par mots-cles (index texte Mongo)</Label>
          <div className="flex gap-2 flex-wrap">
            <Input
              id="kb-kw"
              value={kwInput}
              onChange={(e) => setKwInput(e.target.value)}
              placeholder="ex. mot de passe reseau"
              onKeyDown={(e) => e.key === "Enter" && void runKeywordSearch()}
            />
            <Button
              type="button"
              variant="secondary"
              disabled={searchBusy !== null}
              onClick={() => void runKeywordSearch()}
              className="gap-1"
            >
              <Search className="w-4 h-4" />
              {searchBusy === "kw" ? "..." : "Rechercher"}
            </Button>
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="kb-sem">Recherche semantique (embeddings)</Label>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
            <Input
              id="kb-sem"
              value={semInput}
              onChange={(e) => setSemInput(e.target.value)}
              placeholder="ex. mon PC est lent"
              className="flex-1"
              onKeyDown={(e) => e.key === "Enter" && void runSemanticSearch()}
            />
            <div className="flex gap-2 items-center">
              <Input
                type="number"
                min={1}
                max={20}
                className="w-20"
                value={semTopK}
                onChange={(e) => setSemTopK(Number(e.target.value) || 5)}
              />
              <Button
                type="button"
                variant="secondary"
                disabled={searchBusy !== null}
                onClick={() => void runSemanticSearch()}
                className="gap-1 shrink-0"
              >
                <Sparkles className="w-4 h-4" />
                {searchBusy === "sem" ? "..." : "Semantique"}
              </Button>
            </div>
          </div>
        </div>
      </div>

      {overrideLabel && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm rounded-md border bg-background px-3 py-2">
          <span className="text-muted-foreground">{overrideLabel}</span>
          <Button type="button" variant="outline" size="sm" onClick={clearOverride}>
            Afficher tous les articles
          </Button>
        </div>
      )}

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[28%]">Titre</TableHead>
              <TableHead className="w-[42%]">Apercu</TableHead>
              <TableHead>Tags</TableHead>
              <TableHead className="w-[120px]" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading && !override ? (
              <TableRow>
                <TableCell colSpan={4} className="text-muted-foreground">
                  Chargement...
                </TableCell>
              </TableRow>
            ) : displayed.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="text-muted-foreground">
                  Aucun article. Creez-en un ou elargissez la recherche.
                </TableCell>
              </TableRow>
            ) : (
              displayed.map((a) => (
                <TableRow key={a.id}>
                  <TableCell className="font-medium align-top">{a.title}</TableCell>
                  <TableCell className="text-sm text-muted-foreground align-top">
                    {snippetText(a.content)}
                  </TableCell>
                  <TableCell className="text-sm align-top">
                    {(a.tags ?? []).join(", ") || "—"}
                  </TableCell>
                  <TableCell className="text-right space-x-2 align-top">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openEdit(a)}
                    >
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => void handleDelete(a)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editing ? "Modifier l'article" : "Nouvel article"}
            </DialogTitle>
            <DialogDescription>
              Contenu indexe cote serveur ; la recherche semantique recalcule
              l&apos;embedding a la sauvegarde.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div>
              <Label htmlFor="art-title">Titre</Label>
              <Input
                id="art-title"
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="art-content">Contenu</Label>
              <Textarea
                id="art-content"
                value={formContent}
                onChange={(e) => setFormContent(e.target.value)}
                className="mt-1 min-h-[200px]"
              />
            </div>
            <div>
              <Label htmlFor="art-tags">Tags (virgules)</Label>
              <Input
                id="art-tags"
                value={formTags}
                onChange={(e) => setFormTags(e.target.value)}
                placeholder="reseau, vpn, windows"
                className="mt-1"
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
              Annuler
            </Button>
            <Button
              type="button"
              onClick={() => void submitForm()}
              disabled={createM.isPending || updateM.isPending}
            >
              {createM.isPending || updateM.isPending ? "Enregistrement..." : "Enregistrer"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
