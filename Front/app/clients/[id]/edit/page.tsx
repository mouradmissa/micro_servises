"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { Header } from "@/components/Header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getClient, updateClient } from "@/services/contratClientApi";

export default function EditClientPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [slaType, setSlaType] = useState("GOLD");
  const [responseTime, setResponseTime] = useState(24);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    void (async () => {
      try {
        const data = await getClient(id);
        if (cancelled) return;
        setSlaType(data.slaType ?? "GOLD");
        setResponseTime(data.responseTime ?? 24);
      } catch (e) {
        toast.error((e as Error)?.message ?? "Client introuvable");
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
      await updateClient(id, { slaType, responseTime });
      toast.success("Client mis à jour");
      router.push("/clients");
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
        <h2 className="text-xl font-semibold">Modifier le client #{id}</h2>

        {loading ? (
          <p className="text-sm text-muted-foreground">Chargement…</p>
        ) : (
          <>
            <div className="space-y-2">
              <Label>Type SLA</Label>
              <Select value={slaType} onValueChange={setSlaType}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="GOLD">Gold</SelectItem>
                  <SelectItem value="SILVER">Silver</SelectItem>
                  <SelectItem value="BRONZE">Bronze</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Délai de réponse (heures)</Label>
              <Input
                type="number"
                min={1}
                value={responseTime}
                onChange={(e) => setResponseTime(Number(e.target.value))}
              />
            </div>

            <div className="flex gap-3">
              <Button onClick={() => void handleSubmit()} disabled={submitting}>
                {submitting ? "Enregistrement…" : "Enregistrer"}
              </Button>
              <Button variant="outline" asChild>
                <Link href="/clients">Annuler</Link>
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
