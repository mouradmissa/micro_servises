"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
import { createClient } from "@/services/contratClientApi";

export default function NewClientPage() {
  const router = useRouter();
  const [slaType, setSlaType] = useState("GOLD");
  const [responseTime, setResponseTime] = useState(24);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!responseTime || responseTime < 1) {
      toast.error("Le délai de réponse doit être ≥ 1 h.");
      return;
    }
    setSubmitting(true);
    try {
      await createClient({ slaType, responseTime });
      toast.success("Client créé");
      router.push("/clients");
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
        <h2 className="text-xl font-semibold">Nouveau client</h2>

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
            {submitting ? "Création…" : "Créer"}
          </Button>
          <Button variant="outline" asChild>
            <Link href="/clients">Annuler</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
