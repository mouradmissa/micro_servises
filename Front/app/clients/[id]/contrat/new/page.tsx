"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { Header } from "@/components/Header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createContrat } from "@/services/contratClientApi";

export default function NewContratPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [name, setName] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!id) return;
    if (!name.trim()) {
      toast.error("Le nom du contrat est requis.");
      return;
    }
    setSubmitting(true);
    try {
      await createContrat({
        name: name.trim(),
        client: { id: Number(id) },
      });
      toast.success("Contrat créé");
      router.push(`/clients/${id}/contrat`);
    } catch (e) {
      toast.error((e as Error)?.message ?? "Création impossible");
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

        <h2 className="text-xl font-semibold">
          Nouveau contrat{" "}
          <span className="text-muted-foreground text-base font-normal">
            (client #{id})
          </span>
        </h2>

        <div className="space-y-2">
          <Label>Nom du contrat</Label>
          <Input
            placeholder="Ex. Contrat maintenance 2025"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>

        <div className="flex gap-3">
          <Button onClick={() => void handleSubmit()} disabled={submitting}>
            {submitting ? "Création…" : "Créer"}
          </Button>
          <Button variant="outline" type="button" onClick={() => router.back()}>
            Annuler
          </Button>
        </div>
      </div>
    </div>
  );
}
