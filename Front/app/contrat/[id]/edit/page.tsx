"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { Header } from "@/components/Header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getContratById, updateContrat } from "@/services/contratClientApi";

export default function EditContratPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    void (async () => {
      try {
        const c = await getContratById(id);
        if (cancelled) return;
        setName(c.name ?? "");
      } catch (e) {
        toast.error((e as Error)?.message ?? "Contrat introuvable");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const handleSubmit = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      await updateContrat(id, { name: name.trim() });
      toast.success("Contrat mis à jour");
      router.back();
    } catch (e) {
      toast.error((e as Error)?.message ?? "Mise à jour impossible");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <div className="px-6 py-6 max-w-md space-y-6">
        <Button
          type="button"
          variant="link"
          className="px-0 h-auto text-muted-foreground"
          onClick={() => router.back()}
        >
          ← Retour
        </Button>

        <h2 className="text-xl font-semibold">Modifier le contrat #{id}</h2>

        {loading ? (
          <p className="text-sm text-muted-foreground">Chargement…</p>
        ) : (
          <>
            <div className="space-y-2">
              <Label>Nom du contrat</Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div className="flex gap-3">
              <Button onClick={() => void handleSubmit()} disabled={submitting}>
                {submitting ? "Enregistrement…" : "Enregistrer"}
              </Button>
              <Button
                variant="outline"
                type="button"
                onClick={() => router.back()}
              >
                Annuler
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
