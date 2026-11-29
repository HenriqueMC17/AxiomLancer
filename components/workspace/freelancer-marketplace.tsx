"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  Briefcase,
  Search,
  Building2,
  Calendar,
  Send,
  CheckCircle2,
  Clock,
  XCircle,
  Loader2,
  ArrowRight,
  Tag,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { MonetaryService } from "@/core/services/monetary.service";
import type { Demand, Proposal } from "@/core/domain/types";

interface FreelancerMarketplaceProps {
  openDemands: Demand[];
  myProposals: Proposal[];
  isLoading: boolean;
  onRefresh: () => Promise<void> | void;
  onGoToContracts: () => void;
}

const PROP_BADGE: Record<Proposal["status"], { label: string; className: string }> = {
  PENDING: { label: "Em Análise", className: "border-amber-500/40 bg-amber-500/10 text-amber-300" },
  ACCEPTED: { label: "Aceita • Contratada", className: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300" },
  REJECTED: { label: "Recusada", className: "border-rose-500/40 bg-rose-500/10 text-rose-300" },
  WITHDRAWN: { label: "Retirada", className: "border-zinc-500/40 bg-zinc-500/10 text-zinc-400" },
};

export function FreelancerMarketplace({
  openDemands,
  myProposals,
  isLoading,
  onRefresh,
  onGoToContracts,
}: FreelancerMarketplaceProps) {
  const [view, setView] = useState<"demands" | "proposals">("demands");
  const [query, setQuery] = useState("");
  const [selectedDemand, setSelectedDemand] = useState<Demand | null>(null);

  // Form de proposta dentro do Sheet (Progressive Disclosure)
  const [proposedValue, setProposedValue] = useState("");
  const [deliveryDays, setDeliveryDays] = useState("14");
  const [coverLetter, setCoverLetter] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const proposalByDemandId = new Map(myProposals.map((p) => [p.demand_id, p]));

  const filteredDemands = openDemands.filter((d) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      d.title.toLowerCase().includes(q) ||
      d.category.toLowerCase().includes(q) ||
      (d.company_name ?? "").toLowerCase().includes(q) ||
      d.required_skills.some((s) => s.toLowerCase().includes(q))
    );
  });

  function openDemandDrawer(dem: Demand) {
    setSelectedDemand(dem);
    setProposedValue(dem.budget.toString());
    setDeliveryDays("14");
    setCoverLetter("");
  }

  async function handleSubmitProposal(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedDemand) return;

    const val = Number(proposedValue);
    const days = Number(deliveryDays);
    if (!Number.isFinite(val) || val <= 0) {
      toast.error("Informe um valor proposto positivo.");
      return;
    }
    if (!Number.isInteger(days) || days < 1) {
      toast.error("Informe um prazo de entrega de pelo menos 1 dia.");
      return;
    }
    if (coverLetter.trim().length < 20) {
      toast.error("Apresente sua abordagem técnica com ao menos 20 caracteres.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/proposals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          demand_id: selectedDemand.id,
          proposed_value: val,
          delivery_days: days,
          cover_letter: coverLetter.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || "Falha ao enviar proposta");
      }

      toast.success("Proposta enviada para a empresa contratante!");
      setSelectedDemand(null);
      setView("proposals");
      await onRefresh();
    } catch (err: unknown) {
      toast.error((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Sub-navigation & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="inline-flex p-1 rounded-xl bg-[#1A1A1A] border border-white/[0.08] w-fit">
          <button
            type="button"
            onClick={() => setView("demands")}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              view === "demands"
                ? "bg-emerald-600 text-white"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            Demandas Abertas ({openDemands.length})
          </button>
          <button
            type="button"
            onClick={() => setView("proposals")}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              view === "proposals"
                ? "bg-emerald-600 text-white"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            Minhas Propostas ({myProposals.length})
          </button>
        </div>

        {view === "demands" && (
          <div className="relative w-full sm:w-72">
            <Search className="h-3.5 w-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar por stack, título ou empresa..."
              className="pl-8 h-9 bg-[#1A1A1A] border-white/[0.12] text-xs text-white placeholder:text-zinc-500"
            />
          </div>
        )}
      </div>

      {/* View 1: Open Demands Marketplace */}
      {view === "demands" && (
        <>
          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[1, 2].map((i) => (
                <div key={i} className="p-6 rounded-xl border border-white/[0.08] bg-[#1A1A1A] h-44 animate-pulse" />
              ))}
            </div>
          ) : filteredDemands.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 px-6 text-center rounded-2xl border border-dashed border-white/[0.12] bg-[#1A1A1A]/60 space-y-3">
              <div className="p-4 rounded-2xl bg-[#2D2D2D] border border-white/[0.08] text-emerald-400">
                <Briefcase className="h-7 w-7" />
              </div>
              <h3 className="text-base font-semibold text-zinc-100">
                {query ? "Nenhuma demanda corresponde ao filtro" : "Nenhuma demanda aberta no marketplace"}
              </h3>
              <p className="text-sm text-zinc-400 max-w-md">
                {query
                  ? "Tente limpar o termo de busca para visualizar todas as oportunidades."
                  : "Assim que empresas contratantes publicarem novos projetos técnicos, eles aparecerão aqui para envio de propostas."}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredDemands.map((dem) => {
                const existingProp = proposalByDemandId.get(dem.id);

                return (
                  <div
                    key={dem.id}
                    className="p-6 rounded-xl border border-white/[0.08] bg-[#1A1A1A] shadow-[0_1px_2px_rgba(0,0,0,0.5),0_8px_16px_-4px_rgba(0,0,0,0.7)] hover:border-white/[0.15] transition-colors flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant="outline" className="border-white/[0.12] bg-[#2D2D2D]/80 text-zinc-300 text-[11px]">
                          <Tag className="h-3 w-3 mr-1 text-emerald-400" />
                          {dem.category}
                        </Badge>
                        <span className="font-mono tabular-nums text-sm font-bold text-emerald-400">
                          {MonetaryService.formatBRL(dem.budget)}
                        </span>
                      </div>

                      <div>
                        <h3 className="text-base font-semibold text-zinc-100 leading-snug">
                          {dem.title}
                        </h3>
                        <div className="flex items-center gap-3 mt-1.5 text-xs text-zinc-400">
                          <span className="inline-flex items-center gap-1">
                            <Building2 className="h-3.5 w-3.5 text-zinc-500" />
                            {dem.company_name || "Empresa Contratante"}
                          </span>
                          <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                            <Calendar className="h-3.5 w-3.5 text-zinc-500" />
                            {new Date(dem.deadline).toLocaleDateString("pt-BR")}
                          </span>
                        </div>
                      </div>

                      <p className="text-xs text-zinc-400 leading-relaxed line-clamp-2">
                        {dem.description}
                      </p>

                      <div className="flex flex-wrap gap-1.5">
                        {dem.required_skills.slice(0, 3).map((sk) => (
                          <span
                            key={sk}
                            className="px-2 py-0.5 rounded bg-[#0D0D0D] border border-white/[0.08] text-[11px] font-mono text-zinc-300"
                          >
                            {sk}
                          </span>
                        ))}
                        {dem.required_skills.length > 3 && (
                          <span className="px-2 py-0.5 rounded bg-[#0D0D0D] border border-white/[0.08] text-[11px] font-mono text-zinc-500">
                            +{dem.required_skills.length - 3}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between gap-2">
                      {existingProp ? (
                        <Badge variant="outline" className={`font-mono text-[11px] ${PROP_BADGE[existingProp.status].className}`}>
                          {PROP_BADGE[existingProp.status].label}
                        </Badge>
                      ) : (
                        <span className="text-[11px] text-zinc-500 font-mono tabular-nums">
                          {dem.proposals_count ?? 0} proposta(s)
                        </span>
                      )}

                      <Button
                        size="sm"
                        onClick={() => openDemandDrawer(dem)}
                        className={
                          existingProp
                            ? "h-8 text-xs border border-white/[0.12] bg-[#2D2D2D] hover:bg-zinc-700 text-zinc-100 transition-colors"
                            : "h-8 text-xs bg-emerald-600 hover:bg-emerald-500 text-white font-semibold gap-1.5 transition-colors"
                        }
                      >
                        {existingProp ? "Ver Detalhes" : "Enviar Proposta"}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* View 2: Submitted Proposals */}
      {view === "proposals" && (
        <>
          {myProposals.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 px-6 text-center rounded-2xl border border-dashed border-white/[0.12] bg-[#1A1A1A]/60 space-y-3">
              <Send className="h-8 w-8 text-zinc-500" />
              <p className="text-sm font-semibold text-zinc-200">Nenhuma proposta enviada ainda</p>
              <p className="text-xs text-zinc-400 max-w-md">
                Explore as demandas abertas e apresente sua abordagem técnica e orçamento.
              </p>
              <Button
                size="sm"
                onClick={() => setView("demands")}
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold h-9 px-4 text-xs"
              >
                Explorar Demandas
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {myProposals.map((p) => {
                const st = PROP_BADGE[p.status];
                return (
                  <div
                    key={p.id}
                    className="p-5 rounded-xl border border-white/[0.08] bg-[#1A1A1A] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="outline" className={`font-mono text-[11px] ${st.className}`}>
                          {st.label}
                        </Badge>
                        <span className="text-xs text-zinc-400 flex items-center gap-1">
                          <Building2 className="h-3 w-3" /> {p.company_name || "Empresa Contratante"}
                        </span>
                      </div>
                      <h3 className="text-base font-semibold text-zinc-100">{p.demand_title}</h3>
                      <p className="text-xs text-zinc-400 line-clamp-2">{p.cover_letter}</p>
                    </div>

                    <div className="flex items-center gap-4 shrink-0">
                      <div className="text-right font-mono tabular-nums">
                        <div className="text-base font-bold text-emerald-400">
                          {MonetaryService.formatBRL(p.proposed_value)}
                        </div>
                        <div className="text-xs text-zinc-400 flex items-center justify-end gap-1">
                          <Clock className="h-3 w-3" /> {p.delivery_days} dias
                        </div>
                      </div>

                      {p.status === "ACCEPTED" && (
                        <Button
                          size="sm"
                          onClick={onGoToContracts}
                          className="h-9 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs gap-1.5"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Contrato &amp; Escrow
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Progressive Disclosure Drawer: Demand Scope + Proposal Submission */}
      <Sheet open={selectedDemand !== null} onOpenChange={(o) => { if (!o) setSelectedDemand(null); }}>
        <SheetContent className="bg-[#1A1A1A] border-l border-white/[0.12] text-zinc-100 sm:max-w-lg overflow-y-auto">
          {selectedDemand && (
            <div className="space-y-6 py-2">
              <SheetHeader className="text-left space-y-2">
                <Badge variant="outline" className="w-fit border-emerald-500/40 bg-emerald-500/10 text-emerald-300 text-xs">
                  {selectedDemand.category}
                </Badge>
                <SheetTitle className="text-lg font-bold text-white leading-snug">
                  {selectedDemand.title}
                </SheetTitle>
                <SheetDescription className="text-xs text-zinc-400">
                  {selectedDemand.company_name || "Empresa Contratante"} • Prazo{" "}
                  {new Date(selectedDemand.deadline).toLocaleDateString("pt-BR")}
                </SheetDescription>
              </SheetHeader>

              <div className="p-4 rounded-xl bg-[#0D0D0D] border border-white/[0.08] flex items-center justify-between">
                <span className="text-xs text-zinc-400">Orçamento Previsto</span>
                <span className="text-lg font-mono tabular-nums font-bold text-emerald-400">
                  {MonetaryService.formatBRL(selectedDemand.budget)}
                </span>
              </div>

              <div className="space-y-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  Escopo Completo
                </h4>
                <div className="p-4 rounded-xl bg-[#0D0D0D] border border-white/[0.08] text-sm text-zinc-300 leading-relaxed whitespace-pre-wrap">
                  {selectedDemand.description}
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {selectedDemand.required_skills.map((s) => (
                  <Badge key={s} variant="outline" className="border-white/[0.12] bg-[#2D2D2D] text-zinc-200 font-mono text-xs">
                    {s}
                  </Badge>
                ))}
              </div>

              {/* Conditional: Either already proposed status OR Submit Proposal Form */}
              {proposalByDemandId.get(selectedDemand.id) ? (
                <div className="p-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-xs text-emerald-200 space-y-1">
                  <p className="font-semibold">Você já enviou uma proposta para esta demanda.</p>
                  <p className="text-zinc-300">
                    Status atual: {PROP_BADGE[proposalByDemandId.get(selectedDemand.id)!.status].label}
                  </p>
                </div>
              ) : (
                <form onSubmit={handleSubmitProposal} className="pt-4 border-t border-white/[0.08] space-y-4">
                  <h4 className="text-sm font-semibold text-white">Sua Proposta</h4>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="prop_val" className="text-xs text-zinc-300">
                        Valor Proposto (R$) *
                      </Label>
                      <Input
                        id="prop_val"
                        type="number"
                        step="0.01"
                        value={proposedValue}
                        onChange={(e) => setProposedValue(e.target.value)}
                        required
                        className="bg-[#0D0D0D] border-white/[0.12] text-white h-10 text-sm font-mono tabular-nums"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="prop_days" className="text-xs text-zinc-300">
                        Prazo (dias) *
                      </Label>
                      <Input
                        id="prop_days"
                        type="number"
                        min={1}
                        max={365}
                        value={deliveryDays}
                        onChange={(e) => setDeliveryDays(e.target.value)}
                        required
                        className="bg-[#0D0D0D] border-white/[0.12] text-white h-10 text-sm font-mono tabular-nums"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="prop_cover" className="text-xs text-zinc-300">
                      Abordagem Técnica &amp; Entregáveis *
                    </Label>
                    <Textarea
                      id="prop_cover"
                      value={coverLetter}
                      onChange={(e) => setCoverLetter(e.target.value)}
                      placeholder="Explique como você resolverá o desafio, arquitetura proposta e marcos de entrega..."
                      required
                      className="bg-[#0D0D0D] border-white/[0.12] text-white text-sm min-h-[110px]"
                    />
                  </div>

                  <Button
                    type="submit"
                    disabled={submitting}
                    className="w-full h-10 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold gap-2 transition-colors"
                  >
                    {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                    Enviar Proposta
                  </Button>
                </form>
              )}
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
