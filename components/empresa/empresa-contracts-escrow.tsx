"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  FileText,
  ShieldCheck,
  FileCheck,
  Clock,
  CheckCircle2,
  Lock,
  Unlock,
  ExternalLink,
  Loader2,
  UserCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { MonetaryService } from "@/core/services/monetary.service";
import type { Contract, MilestoneEscrow } from "@/core/domain/types";

interface EmpresaContractsEscrowProps {
  contracts: Contract[];
  milestones: MilestoneEscrow[];
  defaultSignerName: string;
  defaultSignerEmail: string;
  isLoading: boolean;
  onRefresh: () => Promise<void> | void;
}

export function EmpresaContractsEscrow({
  contracts,
  milestones,
  defaultSignerName,
  defaultSignerEmail,
  isLoading,
  onRefresh,
}: EmpresaContractsEscrowProps) {
  const [signingContract, setSigningContract] = useState<Contract | null>(null);
  const [signerName, setSignerName] = useState(defaultSignerName);
  const [signerEmail, setSignerEmail] = useState(defaultSignerEmail);
  const [confirmTerms, setConfirmTerms] = useState(false);
  const [signingLoading, setSigningLoading] = useState(false);

  const [releasingId, setReleasingId] = useState<string | null>(null);
  const [approvingId, setApprovingId] = useState<string | null>(null);

  function openSignModal(cnt: Contract) {
    setSigningContract(cnt);
    setSignerName(defaultSignerName);
    setSignerEmail(defaultSignerEmail);
    setConfirmTerms(false);
  }

  async function handleSignSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!signingContract) return;
    setSigningLoading(true);
    try {
      const res = await fetch(`/api/contracts/${signingContract.id}/accept`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          signer_name: signerName.trim(),
          signer_email: signerEmail.trim(),
          confirm_terms: true,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || "Falha ao registrar aceite digital");
      }

      toast.success("Contrato assinado digitalmente!", {
        description: "O freelancer já pode iniciar os trabalhos e submeter entregáveis.",
      });
      setSigningContract(null);
      await onRefresh();
    } catch (err: unknown) {
      toast.error((err as Error).message);
    } finally {
      setSigningLoading(false);
    }
  }

  async function handleApproveMilestone(ms: MilestoneEscrow) {
    setApprovingId(ms.id);
    try {
      const res = await fetch(`/api/milestones/${ms.id}/approve`, { method: "POST" });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || "Falha ao aprovar entregável");
      }
      toast.success("Entrega validada! Liberação PIX habilitada.");
      await onRefresh();
    } catch (err: unknown) {
      toast.error((err as Error).message);
    } finally {
      setApprovingId(null);
    }
  }

  async function handleReleaseFunds(ms: MilestoneEscrow) {
    setReleasingId(ms.id);
    try {
      const res = await fetch(`/api/contracts/${ms.contract_id}/milestones/${ms.id}/release`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          annualRevenueRbt12: 180000,
          simplesNacionalType: "ANEXO_III",
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || "Falha ao liberar fundos em custódia");
      }
      toast.success("Smart Escrow Liquidado via PIX!", {
        description: `Líquido de ${MonetaryService.formatBRL(json.taxSplit.netDisbursed)} liberado e guia DAS de ${MonetaryService.formatBRL(json.taxSplit.virtualSafeRetention)} retida no Cofre Virtual.`,
      });
      await onRefresh();
    } catch (err: unknown) {
      toast.error((err as Error).message);
    } finally {
      setReleasingId(null);
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[1, 2].map((i) => (
          <div key={i} className="p-6 rounded-xl border border-white/[0.08] bg-[#1A1A1A] h-32 animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Contracts Section */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-zinc-100 tracking-tight">
            Contratos &amp; Aceite Digital
          </h2>
          <p className="text-sm text-zinc-400">
            Contratos gerados ao aceitar propostas. Assine digitalmente para ativar a esteira de entregas.
          </p>
        </div>

        {contracts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 px-6 text-center rounded-2xl border border-dashed border-white/[0.12] bg-[#1A1A1A]/60 space-y-2">
            <FileText className="h-8 w-8 text-zinc-500" />
            <p className="text-sm font-semibold text-zinc-200">Nenhum contrato gerado ainda</p>
            <p className="text-xs text-zinc-400 max-w-md">
              Aceite uma proposta na aba Propostas para gerar automaticamente o contrato com custódia Smart Escrow.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {contracts.map((cnt) => {
              const isPending = cnt.status === "PENDING_SIGNATURE";
              return (
                <div
                  key={cnt.id}
                  className="p-6 rounded-xl border border-white/[0.08] bg-[#1A1A1A] shadow-[0_1px_2px_rgba(0,0,0,0.5),0_8px_16px_-4px_rgba(0,0,0,0.7)] space-y-4 flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      {isPending ? (
                        <Badge variant="outline" className="border-amber-500/40 bg-amber-500/10 text-amber-300 font-mono text-[11px] gap-1">
                          <Clock className="h-3 w-3" /> Aguardando Aceite Digital
                        </Badge>
                      ) : cnt.status === "COMPLETED" ? (
                        <Badge variant="outline" className="border-cyan-500/40 bg-cyan-500/10 text-cyan-300 font-mono text-[11px] gap-1">
                          <CheckCircle2 className="h-3 w-3" /> Concluído
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="border-emerald-500/40 bg-emerald-500/10 text-emerald-300 font-mono text-[11px] gap-1">
                          <ShieldCheck className="h-3 w-3" /> Ativo &amp; Assinado
                        </Badge>
                      )}
                      <span className="font-mono tabular-nums font-bold text-sm text-emerald-400">
                        {MonetaryService.formatBRL(cnt.contract_value)}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-base font-semibold text-zinc-100 leading-snug">{cnt.title}</h3>
                      <p className="text-xs text-zinc-400 mt-1 flex items-center gap-1.5">
                        <UserCheck className="h-3.5 w-3.5 text-zinc-500" />
                        Contratado(a): <strong className="text-zinc-200">{cnt.freelancer_name || "Freelancer"}</strong>
                      </p>
                    </div>

                    <div className="text-xs text-zinc-500 font-mono tabular-nums">
                      Vigência: {cnt.start_date} {cnt.end_date ? `→ ${cnt.end_date}` : ""}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-white/[0.06]">
                    {isPending ? (
                      <Button
                        onClick={() => openSignModal(cnt)}
                        className="w-full h-9 bg-amber-600 hover:bg-amber-500 text-white font-semibold text-xs gap-2 transition-colors"
                      >
                        <FileCheck className="h-3.5 w-3.5" />
                        Assinar Contrato Digitalmente
                      </Button>
                    ) : (
                      <div className="p-2.5 rounded-lg bg-[#0D0D0D] border border-emerald-500/20 text-[11px] font-mono text-zinc-400 space-y-0.5">
                        <div className="text-emerald-400 font-semibold flex items-center gap-1.5">
                          <ShieldCheck className="h-3.5 w-3.5" />
                          Assinado por {cnt.signer_name}
                        </div>
                        {cnt.signature_hash && (
                          <div className="truncate text-zinc-500" title={cnt.signature_hash}>
                            Hash: {cnt.signature_hash}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Smart Escrow Milestones Section */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-zinc-100 tracking-tight">
            Custódia Smart Escrow &amp; Liberação
          </h2>
          <p className="text-sm text-zinc-400">
            Valide o entregável técnico enviado pelo freelancer antes de liberar a liquidação PIX com split fiscal.
          </p>
        </div>

        {milestones.length === 0 ? (
          <div className="p-8 rounded-xl border border-dashed border-white/[0.12] bg-[#1A1A1A]/40 text-center text-xs text-zinc-500">
            Nenhum marco financeiro em custódia no momento.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {milestones.map((ms) => {
              const isLocked = ms.status === "LOCKED";
              const isSubmitted = ms.status === "SUBMITTED";
              const isApproved = ms.status === "APPROVED";
              const isReleased = ms.status === "RELEASED";

              return (
                <div
                  key={ms.id}
                  className="p-6 rounded-xl border border-white/[0.08] bg-[#1A1A1A] space-y-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <Badge
                      variant="outline"
                      className={`font-mono text-[11px] ${
                        isReleased
                          ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                          : isApproved
                          ? "border-cyan-500/40 bg-cyan-500/10 text-cyan-300"
                          : isSubmitted
                          ? "border-amber-500/40 bg-amber-500/10 text-amber-300"
                          : "border-zinc-700 bg-zinc-800/50 text-zinc-300"
                      }`}
                    >
                      {isReleased
                        ? "LIQUIDADO VIA PIX"
                        : isApproved
                        ? "APROVADO PARA PAGAMENTO"
                        : isSubmitted
                        ? "ENTREGUE • AGUARDANDO REVISÃO"
                        : "EM CUSTÓDIA"}
                    </Badge>

                    <span className="font-mono tabular-nums font-bold text-base text-white">
                      {MonetaryService.formatBRL(ms.amount)}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-sm font-semibold text-zinc-100">{ms.title}</h3>
                    {ms.contract_title && (
                      <p className="text-xs text-zinc-500 mt-0.5">{ms.contract_title}</p>
                    )}
                  </div>

                  {ms.deliverable_url && (
                    <div className="p-3 rounded-lg bg-[#0D0D0D] border border-white/[0.08] space-y-1.5">
                      <a
                        href={ms.deliverable_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-mono text-cyan-400 hover:underline break-all"
                      >
                        <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                        {ms.deliverable_url}
                      </a>
                      {ms.submitted_notes && (
                        <p className="text-xs text-zinc-400">{ms.submitted_notes}</p>
                      )}
                    </div>
                  )}

                  <div className="pt-2 flex flex-wrap gap-2">
                    {isLocked && (
                      <div className="inline-flex items-center gap-1.5 text-xs text-zinc-400 font-mono">
                        <Lock className="h-3.5 w-3.5 text-zinc-500" />
                        Aguardando envio do entregável pelo freelancer
                      </div>
                    )}

                    {isSubmitted && (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={approvingId === ms.id || releasingId === ms.id}
                          onClick={() => handleApproveMilestone(ms)}
                          className="h-9 border-cyan-500/40 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-200 text-xs gap-1.5 transition-colors"
                        >
                          {approvingId === ms.id && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                          Validar Entrega
                        </Button>
                        <Button
                          size="sm"
                          disabled={releasingId === ms.id || approvingId === ms.id}
                          onClick={() => handleReleaseFunds(ms)}
                          className="h-9 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs gap-1.5 transition-colors"
                        >
                          {releasingId === ms.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Unlock className="h-3.5 w-3.5" />
                          )}
                          Aprovar &amp; Liberar PIX
                        </Button>
                      </>
                    )}

                    {isApproved && (
                      <Button
                        size="sm"
                        disabled={releasingId === ms.id}
                        onClick={() => handleReleaseFunds(ms)}
                        className="w-full h-9 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs gap-1.5 transition-colors"
                      >
                        {releasingId === ms.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Unlock className="h-3.5 w-3.5" />
                        )}
                        Liberar Pagamento PIX &amp; Gerar Fatura
                      </Button>
                    )}

                    {isReleased && (
                      <div className="w-full p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-between text-xs font-mono tabular-nums">
                        <span className="text-emerald-300 flex items-center gap-1.5">
                          <CheckCircle2 className="h-4 w-4" />
                          Liquidado
                        </span>
                        <span className="text-zinc-300">
                          Líquido {MonetaryService.formatBRL(ms.net_disbursed ?? ms.amount * 0.94)} • DAS{" "}
                          {MonetaryService.formatBRL(ms.tax_provisioned ?? ms.amount * 0.06)}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Modal Aceite Digital */}
      <Dialog open={signingContract !== null} onOpenChange={(o) => { if (!o) setSigningContract(null); }}>
        <DialogContent className="bg-[#2D2D2D] border border-white/[0.15] text-zinc-100 max-w-lg shadow-[0_1px_2px_rgba(0,0,0,0.5),0_8px_16px_-4px_rgba(0,0,0,0.7)]">
          <DialogHeader>
            <DialogTitle className="text-white flex items-center gap-2">
              <FileCheck className="h-5 w-5 text-amber-400" />
              Aceite Digital do Contrato
            </DialogTitle>
            <DialogDescription className="text-zinc-400 text-xs">
              Carimbo imutável com hash criptográfico e registro de IP.
            </DialogDescription>
          </DialogHeader>

          {signingContract && (
            <form onSubmit={handleSignSubmit} className="space-y-4">
              <div className="p-3.5 rounded-xl bg-[#1A1A1A] border border-white/[0.08] space-y-2 text-xs">
                <div className="font-semibold text-white text-sm">{signingContract.title}</div>
                <div className="text-zinc-400">
                  Valor contratual:{" "}
                  <strong className="text-emerald-400 font-mono tabular-nums">
                    {MonetaryService.formatBRL(signingContract.contract_value)}
                  </strong>
                </div>
                <div className="p-2.5 rounded-lg bg-[#0D0D0D] border border-white/[0.06] text-zinc-400 font-mono text-[11px] max-h-28 overflow-y-auto whitespace-pre-wrap">
                  {signingContract.terms_clause}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="emp_sign_name" className="text-xs text-zinc-300">
                  Nome Completo do Signatário <span className="text-rose-400">*</span>
                </Label>
                <Input
                  id="emp_sign_name"
                  value={signerName}
                  onChange={(e) => setSignerName(e.target.value)}
                  required
                  className="bg-[#1A1A1A] border-white/[0.12] text-white h-10 text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="emp_sign_email" className="text-xs text-zinc-300">
                  E-mail Corporativo <span className="text-rose-400">*</span>
                </Label>
                <Input
                  id="emp_sign_email"
                  type="email"
                  value={signerEmail}
                  onChange={(e) => setSignerEmail(e.target.value)}
                  required
                  className="bg-[#1A1A1A] border-white/[0.12] text-white h-10 text-sm"
                />
              </div>

              <div className="flex items-start gap-2.5 pt-1">
                <Checkbox
                  id="emp_chk_terms"
                  checked={confirmTerms}
                  onCheckedChange={(v) => setConfirmTerms(v === true)}
                  className="mt-0.5 border-zinc-500 data-[state=checked]:bg-emerald-600"
                />
                <Label htmlFor="emp_chk_terms" className="text-xs text-zinc-300 cursor-pointer leading-snug">
                  Concordo com o escopo, prazo e bloqueio em Smart Escrow, autorizando o aceite digital vinculativo.
                </Label>
              </div>

              <DialogFooter className="gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setSigningContract(null)}
                  className="border-white/[0.12] bg-transparent hover:bg-white/[0.06] text-zinc-300"
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  disabled={!confirmTerms || signingLoading}
                  className="bg-amber-600 hover:bg-amber-500 text-white font-semibold gap-2 transition-colors"
                >
                  {signingLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                  Confirmar Aceite Digital
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
