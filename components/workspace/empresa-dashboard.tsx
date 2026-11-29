"use client";

import { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Briefcase,
  Inbox,
  ShieldCheck,
  Receipt,
  LogOut,
  Building2,
  ArrowRight,
  Lock,
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DemandBoard } from "@/components/empresa/demand-board";
import { ProposalInbox } from "@/components/empresa/proposal-inbox";
import { EmpresaContractsEscrow } from "@/components/empresa/empresa-contracts-escrow";
import { EmpresaInvoices } from "@/components/empresa/empresa-invoices";
import { MonetaryService } from "@/core/services/monetary.service";
import type { SessionPayload } from "@/lib/auth";
import type { Contract, Demand, Invoice, MilestoneEscrow, Proposal } from "@/core/domain/types";

interface EmpresaDashboardProps {
  session: SessionPayload;
}

type EmpresaTab = "demands" | "proposals" | "contracts" | "invoices";

export function EmpresaDashboard({ session }: EmpresaDashboardProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<EmpresaTab>("demands");
  const [demandFilter, setDemandFilter] = useState<string>("ALL");

  const [demands, setDemands] = useState<Demand[]>([]);
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [milestones, setMilestones] = useState<MilestoneEscrow[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadWorkspaceData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [demRes, propRes, cntRes, msRes, invRes] = await Promise.all([
        fetch("/api/demands", { credentials: "include" }),
        fetch("/api/proposals", { credentials: "include" }),
        fetch("/api/contracts", { credentials: "include" }),
        fetch("/api/milestones", { credentials: "include" }),
        fetch("/api/invoices", { credentials: "include" }),
      ]);

      if (demRes.ok) setDemands((await demRes.json()).demands || []);
      if (propRes.ok) setProposals((await propRes.json()).proposals || []);
      if (cntRes.ok) setContracts((await cntRes.json()).contracts || []);
      if (msRes.ok) setMilestones((await msRes.json()).milestones || []);
      if (invRes.ok) setInvoices((await invRes.json()).invoices || []);
    } catch {
      toast.error("Erro ao sincronizar dados da empresa.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadWorkspaceData();
  }, [loadWorkspaceData]);

  async function handleLogout() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      toast.success("Sessão encerrada");
      router.push("/login");
      router.refresh();
    } catch {
      toast.error("Erro ao encerrar sessão");
    }
  }

  const openDemandsCount = demands.filter((d) => d.status === "OPEN").length;
  const pendingProposalsCount = proposals.filter((p) => p.status === "PENDING").length;
  const pendingContractsCount = contracts.filter((c) => c.status === "PENDING_SIGNATURE").length;
  const submittedMilestonesCount = milestones.filter((m) => m.status === "SUBMITTED").length;
  const escrowActiveTotal = milestones
    .filter((m) => m.status !== "RELEASED")
    .reduce((acc, m) => acc + m.amount, 0);

  // Orientação contextual para o próximo passo (baixa carga cognitiva)
  const nextStep =
    demands.length === 0
      ? {
          title: "Publique sua primeira demanda técnica",
          desc: "Descreva escopo e orçamento para receber propostas de especialistas qualificados.",
          actionLabel: "Ir para Demandas",
          targetTab: "demands" as EmpresaTab,
        }
      : pendingProposalsCount > 0
      ? {
          title: `${pendingProposalsCount} proposta(s) aguardando decisão`,
          desc: "Compare valores e prazos para contratar com custódia Smart Escrow.",
          actionLabel: "Avaliar Propostas",
          targetTab: "proposals" as EmpresaTab,
        }
      : pendingContractsCount > 0
      ? {
          title: `${pendingContractsCount} contrato(s) aguardando Aceite Digital`,
          desc: "Assine digitalmente para liberar o início das entregas.",
          actionLabel: "Assinar Contratos",
          targetTab: "contracts" as EmpresaTab,
        }
      : submittedMilestonesCount > 0
      ? {
          title: `${submittedMilestonesCount} entrega(s) pronta(s) para aprovação`,
          desc: "Inspecione o entregável e libere o pagamento PIX com split tributário.",
          actionLabel: "Revisar Entregas",
          targetTab: "contracts" as EmpresaTab,
        }
      : {
          title: "Operação sob controle",
          desc: "Acompanhe seus contratos em custódia ou abra novas frentes técnicas.",
          actionLabel: "Ver Demandas",
          targetTab: "demands" as EmpresaTab,
        };

  return (
    <div
      className="min-h-screen bg-[#0D0D0D] text-zinc-100 flex flex-col"
      style={{ fontFamily: "var(--font-geist-sans, sans-serif)" }}
    >
      {/* Liquid Glass Header (GPU Accelerated) */}
      <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#0D0D0D]/80 backdrop-blur-xl transform-gpu">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-9 w-9 rounded-xl bg-[#1A1A1A] border border-white/[0.12] flex items-center justify-center p-1 shrink-0">
              <Image
                src="/logo-emblem.png"
                alt="AxiomLancer"
                width={28}
                height={28}
                priority
                className="object-contain"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-bold text-base tracking-tight text-white">AxiomLancer</span>
                <Badge variant="outline" className="border-cyan-500/40 bg-cyan-500/10 text-cyan-300 font-mono text-[10px]">
                  <Building2 className="h-3 w-3 mr-1" />
                  EMPRESA
                </Badge>
              </div>
              <p className="text-xs text-zinc-400 truncate">
                {session.companyName || session.name}
              </p>
            </div>
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={handleLogout}
            className="text-xs text-zinc-400 hover:text-rose-300 hover:bg-rose-500/10 gap-1.5 transition-colors"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sair
          </Button>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Clean Next-Step Banner + 3 Essential Metrics */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-6 p-6 rounded-2xl border border-white/[0.08] bg-[#1A1A1A] shadow-[0_1px_2px_rgba(0,0,0,0.5),0_8px_16px_-4px_rgba(0,0,0,0.7)] flex flex-col justify-between gap-4">
            <div className="space-y-1">
              <span className="text-[11px] font-mono uppercase tracking-wider text-emerald-400">
                Próximo Passo
              </span>
              <h1 className="text-xl font-bold text-white tracking-tight">{nextStep.title}</h1>
              <p className="text-sm text-zinc-400">{nextStep.desc}</p>
            </div>
            <div>
              <Button
                size="sm"
                onClick={() => setActiveTab(nextStep.targetTab)}
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold gap-2 h-9 px-4 text-xs transition-colors"
              >
                {nextStep.actionLabel}
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>

          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-5 rounded-2xl border border-white/[0.08] bg-[#1A1A1A] flex flex-col justify-between">
              <span className="text-xs text-zinc-400 font-medium">Demandas Abertas</span>
              <p className="text-2xl font-mono tabular-nums font-bold text-white mt-2">
                {isLoading ? "—" : openDemandsCount}
              </p>
              <span className="text-[11px] text-zinc-500 font-mono tabular-nums mt-1">
                {proposals.length} proposta(s) totais
              </span>
            </div>

            <div className="p-5 rounded-2xl border border-white/[0.08] bg-[#1A1A1A] flex flex-col justify-between">
              <span className="text-xs text-zinc-400 font-medium">Contratos</span>
              <p className="text-2xl font-mono tabular-nums font-bold text-cyan-300 mt-2">
                {isLoading ? "—" : contracts.length}
              </p>
              <span className="text-[11px] text-amber-300 font-mono tabular-nums mt-1">
                {pendingContractsCount} aguardando aceite
              </span>
            </div>

            <div className="p-5 rounded-2xl border border-white/[0.08] bg-[#1A1A1A] flex flex-col justify-between">
              <span className="text-xs text-zinc-400 font-medium flex items-center gap-1">
                <Lock className="h-3 w-3 text-emerald-400" /> Em Custódia
              </span>
              <p className="text-xl font-mono tabular-nums font-bold text-emerald-400 mt-2">
                {isLoading ? "—" : MonetaryService.formatBRL(escrowActiveTotal)}
              </p>
              <span className="text-[11px] text-zinc-500 font-mono tabular-nums mt-1">
                {submittedMilestonesCount} pronta(s) p/ revisão
              </span>
            </div>
          </div>
        </section>

        {/* 4 Focused Workspace Tabs */}
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as EmpresaTab)} className="space-y-6">
          <TabsList className="bg-[#1A1A1A] border border-white/[0.08] p-1 rounded-xl flex flex-wrap gap-1 h-auto w-fit">
            <TabsTrigger
              value="demands"
              className="data-[state=active]:bg-emerald-600 data-[state=active]:text-white text-xs font-medium py-2 px-3.5 gap-2"
            >
              <Briefcase className="h-3.5 w-3.5" />
              Demandas
            </TabsTrigger>
            <TabsTrigger
              value="proposals"
              className="data-[state=active]:bg-emerald-600 data-[state=active]:text-white text-xs font-medium py-2 px-3.5 gap-2"
            >
              <Inbox className="h-3.5 w-3.5" />
              Propostas
              {pendingProposalsCount > 0 && (
                <span className="ml-1 px-1.5 py-0.5 text-[10px] font-mono tabular-nums rounded-full bg-amber-500/20 text-amber-200">
                  {pendingProposalsCount}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger
              value="contracts"
              className="data-[state=active]:bg-emerald-600 data-[state=active]:text-white text-xs font-medium py-2 px-3.5 gap-2"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Contratos &amp; Escrow
            </TabsTrigger>
            <TabsTrigger
              value="invoices"
              className="data-[state=active]:bg-emerald-600 data-[state=active]:text-white text-xs font-medium py-2 px-3.5 gap-2"
            >
              <Receipt className="h-3.5 w-3.5" />
              Faturas
            </TabsTrigger>
          </TabsList>

          <TabsContent value="demands" className="mt-0 focus:outline-none">
            <DemandBoard
              demands={demands}
              isLoading={isLoading}
              onRefresh={loadWorkspaceData}
              onViewProposals={(demandId) => {
                setDemandFilter(demandId);
                setActiveTab("proposals");
              }}
            />
          </TabsContent>

          <TabsContent value="proposals" className="mt-0 focus:outline-none">
            <ProposalInbox
              demands={demands}
              proposals={proposals}
              selectedDemandFilter={demandFilter}
              onChangeDemandFilter={setDemandFilter}
              isLoading={isLoading}
              onRefresh={loadWorkspaceData}
              onAccepted={async () => {
                await loadWorkspaceData();
                setActiveTab("contracts");
              }}
            />
          </TabsContent>

          <TabsContent value="contracts" className="mt-0 focus:outline-none">
            <EmpresaContractsEscrow
              contracts={contracts}
              milestones={milestones}
              defaultSignerName={session.name}
              defaultSignerEmail={session.email}
              isLoading={isLoading}
              onRefresh={loadWorkspaceData}
            />
          </TabsContent>

          <TabsContent value="invoices" className="mt-0 focus:outline-none">
            <EmpresaInvoices invoices={invoices} isLoading={isLoading} />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
