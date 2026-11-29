"use client";

import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Unlock,
  CheckCircle,
  GitBranch,
  PiggyBank,
  Upload,
  Clock,
  Layers,
  Loader2,
} from "lucide-react";
import { MonetaryService } from "@/core/services/monetary.service";
import { toast } from "sonner";
import type { MilestoneEscrow } from "@/core/domain/types";

export function EscrowMilestones() {
  const [milestones, setMilestones] = useState<MilestoneEscrow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isReleasing, setIsReleasing] = useState<string | null>(null);

  // Modal de envio de entregavel (Freelancer)
  const [submittingTarget, setSubmittingTarget] = useState<MilestoneEscrow | null>(null);
  const [deliverableUrl, setDeliverableUrl] = useState("");
  const [submittedNotes, setSubmittedNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchMilestones = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/milestones", { credentials: "include" });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Falha ao carregar marcos Smart Escrow");
      }
      setMilestones(data.milestones || []);
    } catch (err: unknown) {
      toast.error((err as Error).message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchMilestones();
  }, [fetchMilestones]);

  const handleReleaseLegacy = async (milestone: MilestoneEscrow) => {
    setIsReleasing(milestone.id);
    try {
      const res = await fetch(
        `/api/contracts/${milestone.contract_id}/milestones/${milestone.id}/release`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            annualRevenueRbt12: 180000.0,
            simplesNacionalType: "ANEXO_III",
          }),
        }
      );

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || "Falha ao liberar milestone");
      }

      toast.success("Marco Contratual Liberado com Sucesso!", {
        description: `Líquido de ${MonetaryService.formatBRL(json.taxSplit.netDisbursed)} transferido via PIX. ${MonetaryService.formatBRL(json.taxSplit.virtualSafeRetention)} (${json.taxSplit.effectiveTaxRate}%) retido no Cofre Virtual do DAS.`,
      });
      await fetchMilestones();
    } catch (err: unknown) {
      toast.error((err as Error).message);
    } finally {
      setIsReleasing(null);
    }
  };

  const handleSubmitDeliverable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!submittingTarget) return;
    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/milestones/${submittingTarget.id}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          deliverable_url: deliverableUrl.trim(),
          submitted_notes: submittedNotes.trim() || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || "Erro ao submeter entregável");
      }

      toast.success("Entregável submetido! Aguardando validação da Empresa Contratante.");
      setSubmittingTarget(null);
      setDeliverableUrl("");
      setSubmittedNotes("");
      await fetchMilestones();
    } catch (err: unknown) {
      toast.error((err as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card className="border-white/[0.08] bg-[#1A1A1A] backdrop-blur-sm">
      <CardHeader>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <CardTitle className="text-xl font-bold tracking-tight text-white">
                Smart Escrows &amp; Split Tributário
              </CardTitle>
              <Badge variant="outline" className="border-amber-500/40 text-amber-300 bg-amber-500/10 text-xs">
                Garantia Simples Nacional
              </Badge>
            </div>
            <CardDescription className="text-sm text-zinc-400 mt-1">
              Submeta entregáveis vinculados aos seus contratos e acompanhe a retenção de DAS no Cofre Virtual.
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        <div className="p-3.5 rounded-xl border border-emerald-500/30 bg-emerald-950/20 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5">
            <PiggyBank className="h-5 w-5 text-emerald-400 shrink-0" />
            <div>
              <span className="font-semibold text-emerald-300 block">
                Retenção Preventiva do DAS no Momento da Liquidação
              </span>
              <span className="text-zinc-400">
                Segregação automática da alíquota efetiva (Simples Nacional LC 123/2006) no recebimento via PIX.
              </span>
            </div>
          </div>
          <Badge variant="outline" className="border-emerald-500/40 text-emerald-300 shrink-0 font-mono">
            Fator R ≥ 28% (Anexo III 6%)
          </Badge>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2].map((i) => (
              <div key={i} className="p-5 rounded-xl border border-white/[0.08] bg-[#0D0D0D] h-52 animate-pulse" />
            ))}
          </div>
        ) : milestones.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center rounded-xl border border-dashed border-white/[0.12] bg-[#0D0D0D]/50 space-y-2">
            <Layers className="h-8 w-8 text-zinc-500" />
            <p className="text-sm font-semibold text-zinc-200">Nenhum marco Smart Escrow ativo</p>
            <p className="text-xs text-zinc-400 max-w-md">
              Marcos em custódia são criados automaticamente quando uma empresa aceita sua proposta ou quando você adiciona marcos a um contrato.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {milestones.map((ms) => {
              const isReleased = ms.status === "RELEASED";
              const isSubmitted = ms.status === "SUBMITTED";
              const isApproved = ms.status === "APPROVED";
              const isMarketplace = Boolean(ms.company_id);

              const estTax = ms.tax_provisioned ?? ms.amount * 0.06;
              const estNet = ms.net_disbursed ?? ms.amount * 0.94;

              return (
                <div
                  key={ms.id}
                  className={`p-4 rounded-xl border transition-colors space-y-3.5 flex flex-col justify-between ${
                    isReleased
                      ? "border-emerald-500/40 bg-emerald-950/10"
                      : "border-white/[0.08] bg-[#0D0D0D]/80 hover:border-white/[0.15]"
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <Badge
                        variant="outline"
                        className={`text-[10px] font-mono ${
                          isReleased
                            ? "border-emerald-500/50 text-emerald-400 bg-emerald-500/10"
                            : isApproved
                            ? "border-cyan-500/50 text-cyan-300 bg-cyan-500/10"
                            : isSubmitted
                            ? "border-amber-500/50 text-amber-300 bg-amber-500/10"
                            : "border-zinc-700 text-zinc-300 bg-zinc-800/40"
                        }`}
                      >
                        {isReleased
                          ? "LIQUIDADO"
                          : isApproved
                          ? "APROVADO"
                          : isSubmitted
                          ? "ENTREGUE"
                          : "EM CUSTÓDIA"}
                      </Badge>
                      <span className="font-mono tabular-nums font-bold text-sm text-white">
                        {MonetaryService.formatBRL(ms.amount)}
                      </span>
                    </div>

                    <div>
                      <h4 className="font-semibold text-xs text-white line-clamp-2 leading-snug">
                        {ms.title}
                      </h4>
                      <span className="text-[11px] text-zinc-400 mt-1 block">
                        {ms.client_name || "Cliente"}
                      </span>
                    </div>

                    <div className="p-2.5 rounded-lg bg-[#1A1A1A] border border-white/[0.06] space-y-1.5 text-[11px] font-mono tabular-nums">
                      <div className="flex justify-between text-zinc-400">
                        <span>Líquido Freelancer:</span>
                        <span className="text-emerald-400 font-semibold">
                          {MonetaryService.formatBRL(estNet)}
                        </span>
                      </div>
                      <div className="flex justify-between text-zinc-400">
                        <span>Cofre Virtual (DAS 6%):</span>
                        <span className="text-amber-400 font-semibold">
                          {MonetaryService.formatBRL(estTax)}
                        </span>
                      </div>
                    </div>

                    {ms.deliverable_url && (
                      <a
                        href={ms.deliverable_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] text-cyan-400 hover:underline truncate max-w-full"
                      >
                        <GitBranch className="h-3 w-3 shrink-0" />
                        Ver Entregável
                      </a>
                    )}
                  </div>

                  <div className="pt-1 space-y-2">
                    {isReleased ? (
                      <div className="flex items-center justify-center gap-1.5 text-xs text-emerald-400 font-semibold py-1">
                        <CheckCircle className="h-4 w-4" /> Fundos Liquidados via PIX
                      </div>
                    ) : isMarketplace ? (
                      ms.status === "LOCKED" ? (
                        <Button
                          size="sm"
                          onClick={() => {
                            setSubmittingTarget(ms);
                            setDeliverableUrl(ms.deliverable_url || "");
                            setSubmittedNotes("");
                          }}
                          className="w-full h-8 text-xs bg-emerald-600 hover:bg-emerald-500 text-white font-semibold gap-1.5 transition-colors"
                        >
                          <Upload className="h-3.5 w-3.5" />
                          Enviar Entregável
                        </Button>
                      ) : (
                        <div className="flex items-center justify-center gap-1.5 text-[11px] text-amber-300 font-mono py-1.5 px-2 rounded bg-amber-500/10 border border-amber-500/20">
                          <Clock className="h-3.5 w-3.5 shrink-0" />
                          Aguardando liberação pela Empresa
                        </div>
                      )
                    ) : (
                      <Button
                        size="sm"
                        disabled={isReleasing === ms.id}
                        onClick={() => handleReleaseLegacy(ms)}
                        className="w-full h-8 text-xs bg-amber-600 hover:bg-amber-700 text-white font-semibold gap-1.5 transition-colors"
                      >
                        <Unlock className="h-3.5 w-3.5" />
                        {isReleasing === ms.id ? "Processando Split..." : "Aprovar e Liberar Fundos"}
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>

      {/* Modal Envio de Entregavel */}
      <Dialog open={submittingTarget !== null} onOpenChange={(o) => { if (!o) setSubmittingTarget(null); }}>
        <DialogContent className="bg-[#2D2D2D] border border-white/[0.15] text-zinc-100 max-w-md">
          <DialogHeader>
            <DialogTitle className="text-white flex items-center gap-2">
              <Upload className="h-4 w-4 text-emerald-400" />
              Submeter Entregável Técnico
            </DialogTitle>
            <DialogDescription className="text-zinc-400 text-xs">
              {submittingTarget?.title}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmitDeliverable} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="deliv_url" className="text-xs text-zinc-300">
                Link do Entregável (GitHub, Staging, Figma) *
              </Label>
              <Input
                id="deliv_url"
                type="url"
                required
                value={deliverableUrl}
                onChange={(e) => setDeliverableUrl(e.target.value)}
                placeholder="https://github.com/org/repo/pull/42"
                className="bg-[#1A1A1A] border-white/[0.12] text-white h-10 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="deliv_notes" className="text-xs text-zinc-300">
                Notas da Entrega (opcional)
              </Label>
              <Textarea
                id="deliv_notes"
                value={submittedNotes}
                onChange={(e) => setSubmittedNotes(e.target.value)}
                placeholder="Descreva instruções de homologação, credenciais de teste ou observações..."
                className="bg-[#1A1A1A] border-white/[0.12] text-white text-sm min-h-[90px]"
              />
            </div>

            <DialogFooter className="gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setSubmittingTarget(null)}
                className="border-white/[0.12] bg-transparent hover:bg-white/[0.06] text-zinc-300"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold gap-2 transition-colors"
              >
                {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                Enviar para Validação
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
