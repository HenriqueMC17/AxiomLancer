"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  Inbox,
  Star,
  Clock,
  CheckCircle2,
  XCircle,
  Eye,
  FileSignature,
  Loader2,
  Filter,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { MonetaryService } from "@/core/services/monetary.service";
import type { Demand, Proposal } from "@/core/domain/types";

interface ProposalInboxProps {
  demands: Demand[];
  proposals: Proposal[];
  selectedDemandFilter: string;
  onChangeDemandFilter: (demandId: string) => void;
  isLoading: boolean;
  onAccepted: () => Promise<void> | void;
  onRefresh: () => Promise<void> | void;
}

const PROPOSAL_STATUS_STYLE: Record<Proposal["status"], { label: string; className: string }> = {
  PENDING: { label: "Pendente", className: "border-amber-500/40 bg-amber-500/10 text-amber-300" },
  ACCEPTED: { label: "Contratada", className: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300" },
  REJECTED: { label: "Recusada", className: "border-rose-500/40 bg-rose-500/10 text-rose-300" },
  WITHDRAWN: { label: "Retirada", className: "border-zinc-500/40 bg-zinc-500/10 text-zinc-400" },
};

export function ProposalInbox({
  demands,
  proposals,
  selectedDemandFilter,
  onChangeDemandFilter,
  isLoading,
  onAccepted,
  onRefresh,
}: ProposalInboxProps) {
  const [inspecting, setInspecting] = useState<Proposal | null>(null);
  const [processingId, setProcessingId] = useState<string | null>(null);

  const filtered =
    selectedDemandFilter === "ALL"
      ? proposals
      : proposals.filter((p) => p.demand_id === selectedDemandFilter);

  async function handleAccept(proposal: Proposal) {
    setProcessingId(proposal.id);
    try {
      const res = await fetch(`/api/proposals/${proposal.id}/accept`, {
        method: "POST",
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || "Falha ao aceitar proposta");
      }

      toast.success("Proposta aceita! Contrato e Smart Escrow criados.", {
        description: "Assine o contrato digitalmente na aba Contratos & Escrow para liberar o início dos entregáveis.",
      });
      setInspecting(null);
      await onAccepted();
    } catch (err: unknown) {
      toast.error((err as Error).message);
    } finally {
      setProcessingId(null);
    }
  }

  async function handleReject(proposal: Proposal) {
    setProcessingId(proposal.id);
    try {
      const res = await fetch(`/api/proposals/${proposal.id}/reject`, {
        method: "POST",
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || "Falha ao recusar proposta");
      }
      toast.success("Proposta recusada.");
      setInspecting(null);
      await onRefresh();
    } catch (err: unknown) {
      toast.error((err as Error).message);
    } finally {
      setProcessingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-zinc-100 tracking-tight">
            Propostas Recebidas
          </h2>
          <p className="text-sm text-zinc-400">
            Avalie escopo, prazo e investimento. Aceitar uma proposta gera automaticamente Contrato e Custódia Escrow.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-zinc-500 shrink-0" />
          <select
            aria-label="Filtrar propostas por demanda"
            value={selectedDemandFilter}
            onChange={(e) => onChangeDemandFilter(e.target.value)}
            className="h-9 rounded-lg border border-white/[0.12] bg-[#1A1A1A] px-3 text-xs text-zinc-200 focus:outline-none focus:ring-1 focus:ring-emerald-500"
          >
            <option value="ALL">Todas as demandas ({proposals.length})</option>
            {demands.map((d) => (
              <option key={d.id} value={d.id}>
                {d.title} ({proposals.filter((p) => p.demand_id === d.id).length})
              </option>
            ))}
          </select>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2].map((i) => (
            <div key={i} className="p-6 rounded-xl border border-white/[0.08] bg-[#1A1A1A] h-28 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 px-6 text-center rounded-2xl border border-dashed border-white/[0.12] bg-[#1A1A1A]/60 space-y-3">
          <div className="p-4 rounded-2xl bg-[#2D2D2D] border border-white/[0.08] text-zinc-400">
            <Inbox className="h-7 w-7" />
          </div>
          <h3 className="text-base font-semibold text-zinc-100">
            Nenhuma proposta recebida nesta visão
          </h3>
          <p className="text-sm text-zinc-400 max-w-md">
            Assim que freelancers responderem às suas demandas abertas, as propostas técnicas aparecerão aqui para contratação.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((prop) => {
            const st = PROPOSAL_STATUS_STYLE[prop.status];
            return (
              <div
                key={prop.id}
                className="p-5 rounded-xl border border-white/[0.08] bg-[#1A1A1A] hover:border-white/[0.15] transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline" className={`text-[11px] font-mono ${st.className}`}>
                      {st.label}
                    </Badge>
                    <span className="text-xs text-zinc-500 truncate">{prop.demand_title}</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <h3 className="text-base font-semibold text-zinc-100">
                      {prop.freelancer_name || "Especialista"}
                    </h3>
                    {prop.freelancer_score !== undefined && (
                      <span className="inline-flex items-center gap-1 text-xs font-mono tabular-nums text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded px-1.5 py-0.5">
                        <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                        {prop.freelancer_score.toFixed(2)}
                      </span>
                    )}
                    {prop.freelancer_specialty && (
                      <span className="text-xs text-zinc-400 hidden sm:inline">
                        • {prop.freelancer_specialty}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4 shrink-0">
                  <div className="text-right">
                    <div className="font-mono tabular-nums text-base font-bold text-emerald-400">
                      {MonetaryService.formatBRL(prop.proposed_value)}
                    </div>
                    <div className="text-xs text-zinc-400 font-mono tabular-nums flex items-center justify-end gap-1">
                      <Clock className="h-3 w-3" />
                      {prop.delivery_days} dias corridos
                    </div>
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setInspecting(prop)}
                    className="h-9 border-white/[0.12] bg-[#2D2D2D] hover:bg-zinc-700 text-zinc-100 gap-1.5 text-xs transition-colors"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Analisar Proposta
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Progressive Disclosure Modal: Proposal Cover Letter & Contraction Decision */}
      <Dialog open={inspecting !== null} onOpenChange={(o) => { if (!o) setInspecting(null); }}>
        <DialogContent className="bg-[#2D2D2D] border border-white/[0.15] text-zinc-100 max-w-lg shadow-[0_1px_2px_rgba(0,0,0,0.5),0_8px_16px_-4px_rgba(0,0,0,0.7)]">
          {inspecting && (
            <>
              <DialogHeader>
                <div className="flex items-center gap-2 mb-1">
                  <Badge variant="outline" className={`font-mono text-[11px] ${PROPOSAL_STATUS_STYLE[inspecting.status].className}`}>
                    {PROPOSAL_STATUS_STYLE[inspecting.status].label}
                  </Badge>
                  <span className="text-xs text-zinc-400">{inspecting.demand_title}</span>
                </div>
                <DialogTitle className="text-white text-lg">
                  Proposta de {inspecting.freelancer_name}
                </DialogTitle>
                <DialogDescription className="text-zinc-400 text-xs">
                  {inspecting.freelancer_specialty || "Especialista Técnico"} • Score {inspecting.freelancer_score?.toFixed(2) ?? "5.00"}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-xl bg-[#1A1A1A] border border-white/[0.08]">
                    <span className="text-[11px] text-zinc-500 uppercase tracking-wider">Valor Proposto</span>
                    <p className="text-lg font-mono tabular-nums font-bold text-emerald-400 mt-0.5">
                      {MonetaryService.formatBRL(inspecting.proposed_value)}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#1A1A1A] border border-white/[0.08]">
                    <span className="text-[11px] text-zinc-500 uppercase tracking-wider">Prazo de Entrega</span>
                    <p className="text-lg font-mono tabular-nums font-semibold text-zinc-100 mt-0.5">
                      {inspecting.delivery_days} dias
                    </p>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                    Abordagem Técnica
                  </h4>
                  <div className="p-4 rounded-xl bg-[#1A1A1A] border border-white/[0.08] text-sm text-zinc-200 leading-relaxed max-h-60 overflow-y-auto whitespace-pre-wrap">
                    {inspecting.cover_letter}
                  </div>
                </div>
              </div>

              <DialogFooter className="gap-2 pt-2">
                {inspecting.status === "PENDING" ? (
                  <>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={processingId === inspecting.id}
                      onClick={() => handleReject(inspecting)}
                      className="border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 gap-1.5 text-xs transition-colors"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Recusar
                    </Button>
                    <Button
                      type="button"
                      disabled={processingId === inspecting.id}
                      onClick={() => handleAccept(inspecting)}
                      className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold gap-2 text-xs transition-colors"
                    >
                      {processingId === inspecting.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <FileSignature className="h-3.5 w-3.5" />
                      )}
                      Aceitar Proposta &amp; Gerar Contrato
                    </Button>
                  </>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setInspecting(null)}
                    className="border-white/[0.12] text-zinc-200"
                  >
                    Fechar
                  </Button>
                )}
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
