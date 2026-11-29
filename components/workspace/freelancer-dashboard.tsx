"use client";

import { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Briefcase,
  FileText,
  Receipt,
  TrendingUp,
  UserCheck,
  ShieldAlert,
  LogOut,
  ArrowRight,
  Layers,
  Zap,
  Users,
  MessageSquare,
  Calculator,
  FileSpreadsheet,
  Wallet,
  FolderGit2,
  Star,
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PanicButton } from "@/components/axiom/panic-button";
import { FreelancerMarketplace } from "@/components/workspace/freelancer-marketplace";
import { EscrowMilestones } from "@/components/axiom/escrow-milestones";
import { InvoiceManager } from "@/components/axiom/invoice-manager";
import { AutonomousRulesPanel } from "@/components/axiom/autonomous-rules-panel";
import { PredictiveCashflowChart } from "@/components/axiom/predictive-cashflow-chart";
import { PricingCalculator } from "@/components/axiom/pricing-calculator";
import { DREView } from "@/components/axiom/dre-view";
import { RevenueLeakageAlert } from "@/components/axiom/revenue-leakage-alert";
import { OpexSummaryCards } from "@/components/axiom/opex-summary-cards";
import { ProfileForm } from "@/components/axiom/profile-form";
import { MonetaryService } from "@/core/services/monetary.service";
import type { SessionPayload } from "@/lib/auth";
import type { Contract, Demand, MilestoneEscrow, Proposal } from "@/core/domain/types";
import type { DashboardSummaryReport } from "@/core/services/dashboard-summary.service";

const ClientManager = dynamic(
  () => import("@/components/axiom/client-manager").then((m) => m.ClientManager),
  { ssr: false, loading: () => <div className="text-zinc-500 text-sm py-8 text-center">Carregando clientes...</div> }
);
const ExpenseManager = dynamic(
  () => import("@/components/axiom/expense-manager").then((m) => m.ExpenseManager),
  { ssr: false, loading: () => <div className="text-zinc-500 text-sm py-8 text-center">Carregando despesas...</div> }
);
const MessageTemplateManager = dynamic(
  () => import("@/components/axiom/message-template-manager").then((m) => m.MessageTemplateManager),
  { ssr: false, loading: () => <div className="text-zinc-500 text-sm py-8 text-center">Carregando templates...</div> }
);
const ProjectManager = dynamic(
  () => import("@/components/axiom/project-manager").then((m) => m.ProjectManager),
  { ssr: false, loading: () => <div className="text-zinc-500 text-sm py-8 text-center">Carregando portfólio...</div> }
);
const ContractManager = dynamic(
  () => import("@/components/axiom/contract-manager").then((m) => m.ContractManager),
  { ssr: false, loading: () => <div className="text-zinc-500 text-sm py-8 text-center">Carregando contratos...</div> }
);
const CycleEvaluationsPanel = dynamic(
  () => import("@/components/axiom/cycle-evaluations-panel").then((m) => m.CycleEvaluationsPanel),
  { ssr: false, loading: () => <div className="text-zinc-500 text-sm py-8 text-center">Carregando ciclos...</div> }
);

interface FreelancerDashboardProps {
  session: SessionPayload;
}

type Pillar = "oportunidades" | "entregas" | "cobranca" | "bi" | "perfil";

export function FreelancerDashboard({ session }: FreelancerDashboardProps) {
  const router = useRouter();
  const [activePillar, setActivePillar] = useState<Pillar>("oportunidades");
  const [isPanicActive, setIsPanicActive] = useState(false);

  // Sub-navegacao progressiva dentro de cada pilar
  const [entregasTab, setEntregasTab] = useState<"contracts" | "escrow">("contracts");
  const [cobrancaTab, setCobrancaTab] = useState<"invoices" | "clients" | "engine" | "templates">("invoices");
  const [biTab, setBiTab] = useState<"cashflow" | "pricing" | "dre" | "expenses">("cashflow");
  const [perfilTab, setPerfilTab] = useState<"profile" | "portfolio" | "cycles">("profile");

  // Dados reais carregados do backend (Zero mocks estaticos)
  const [openDemands, setOpenDemands] = useState<Demand[]>([]);
  const [myProposals, setMyProposals] = useState<Proposal[]>([]);
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [milestones, setMilestones] = useState<MilestoneEscrow[]>([]);
  const [summary, setSummary] = useState<DashboardSummaryReport | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadWorkspace = useCallback(async () => {
    setIsLoading(true);
    try {
      const [demRes, propRes, cntRes, msRes, sumRes] = await Promise.all([
        fetch("/api/demands?scope=open", { credentials: "include" }),
        fetch("/api/proposals", { credentials: "include" }),
        fetch("/api/contracts", { credentials: "include" }),
        fetch("/api/milestones", { credentials: "include" }),
        fetch("/api/dashboard/summary", { credentials: "include" }),
      ]);

      if (demRes.ok) setOpenDemands((await demRes.json()).demands || []);
      if (propRes.ok) setMyProposals((await propRes.json()).proposals || []);
      if (cntRes.ok) setContracts((await cntRes.json()).contracts || []);
      if (msRes.ok) setMilestones((await msRes.json()).milestones || []);
      if (sumRes.ok) setSummary((await sumRes.json()).summary ?? null);
    } catch {
      toast.error("Erro ao sincronizar dados do workspace.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadWorkspace();
  }, [loadWorkspace]);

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

  const lockedEscrowTotal = milestones
    .filter((m) => m.status !== "RELEASED")
    .reduce((acc, m) => acc + m.amount, 0);
  const pendingDeliverablesCount = milestones.filter(
    (m) => m.company_id && m.status === "LOCKED"
  ).length;
  const acceptedProposalsCount = myProposals.filter((p) => p.status === "ACCEPTED").length;

  // Orientacao clara do proximo passo (Progressive Disclosure)
  const nextStep =
    pendingDeliverablesCount > 0
      ? {
          title: `${pendingDeliverablesCount} entrega(s) contratada(s) aguardando envio`,
          desc: "Envie o link do repositório ou entrega em Smart Escrows para validação da empresa.",
          actionLabel: "Ir para Smart Escrows",
          onAction: () => {
            setActivePillar("entregas");
            setEntregasTab("escrow");
          },
        }
      : openDemands.length > 0 && myProposals.length === 0
      ? {
          title: `${openDemands.length} demanda(s) aberta(s) no marketplace`,
          desc: "Explore os projetos publicados pelas empresas e envie sua proposta técnica.",
          actionLabel: "Explorar Demandas",
          onAction: () => setActivePillar("oportunidades"),
        }
      : {
          title: `Bem-vindo(a), ${session.name}`,
          desc: "Acompanhe oportunidades abertas, contratos ativos e faturamento via PIX.",
          actionLabel: "Ver Oportunidades",
          onAction: () => setActivePillar("oportunidades"),
        };

  return (
    <div
      className="min-h-screen bg-[#0D0D0D] text-zinc-100 flex flex-col font-sans selection:bg-emerald-500/30"
    >
      {/* Liquid Glass Topbar */}
      <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#0D0D0D]/80 backdrop-blur-xl transform-gpu">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1A1A1A] border border-emerald-500/35 p-1 shrink-0">
              <Image
                src="/logo-emblem.png"
                alt="AxiomLancer"
                width={28}
                height={28}
                priority
                className="object-contain"
              />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold tracking-tight text-base text-white">AxiomLancer</span>
                <Badge variant="outline" className="border-emerald-500/40 bg-emerald-500/10 text-emerald-300 font-mono text-[10px]">
                  FREELANCER
                </Badge>
              </div>
              <p className="text-xs text-zinc-400">{session.name}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <PanicButton onStateChange={setIsPanicActive} />
            <Button
              variant="ghost"
              size="sm"
              onClick={handleLogout}
              className="text-zinc-400 hover:text-rose-300 hover:bg-rose-500/10 gap-1.5 text-xs transition-colors"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sair
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {isPanicActive && (
          <div className="rounded-xl border border-rose-500/50 bg-rose-950/30 p-4 text-sm text-rose-300 flex items-center gap-4">
            <ShieldAlert className="h-6 w-6 text-rose-400 shrink-0" />
            <div>
              <p className="font-bold text-white text-sm">SAFE MODE ATIVADO: Todas as cobranças estão congeladas</p>
              <p className="text-xs text-rose-200">
                Nenhuma mensagem automática será disparada até a desativação da trava de pânico.
              </p>
            </div>
          </div>
        )}

        {/* Next Step Focus + 3 Real Live Essential KPIs */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-6 p-6 rounded-2xl border border-white/[0.08] bg-[#1A1A1A] shadow-[0_1px_2px_rgba(0,0,0,0.5),0_8px_16px_-4px_rgba(0,0,0,0.7)] flex flex-col justify-between gap-4">
            <div className="space-y-1">
              <span className="text-[11px] font-mono uppercase tracking-wider text-emerald-400">
                Foco do Momento
              </span>
              <h1 className="text-xl font-bold text-white tracking-tight">{nextStep.title}</h1>
              <p className="text-sm text-zinc-400">{nextStep.desc}</p>
            </div>
            <div>
              <Button
                size="sm"
                onClick={nextStep.onAction}
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold gap-2 h-9 px-4 text-xs transition-colors"
              >
                {nextStep.actionLabel}
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>

          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-5 rounded-2xl border border-white/[0.08] bg-[#1A1A1A] flex flex-col justify-between">
              <span className="text-xs text-zinc-400 font-medium">Receita Recebida (Ano)</span>
              <p className="text-xl font-mono tabular-nums font-bold text-emerald-400 mt-2">
                {isLoading ? "—" : MonetaryService.formatBRL(summary?.totalReceivedYear ?? 0)}
              </p>
              <span className="text-[11px] text-zinc-500 font-mono tabular-nums mt-1">
                A receber: {MonetaryService.formatBRL(summary?.totalReceivable ?? 0)}
              </span>
            </div>

            <div className="p-5 rounded-2xl border border-white/[0.08] bg-[#1A1A1A] flex flex-col justify-between">
              <span className="text-xs text-zinc-400 font-medium">Em Custódia Escrow</span>
              <p className="text-xl font-mono tabular-nums font-bold text-cyan-300 mt-2">
                {isLoading ? "—" : MonetaryService.formatBRL(lockedEscrowTotal)}
              </p>
              <span className="text-[11px] text-zinc-500 font-mono tabular-nums mt-1">
                {milestones.length} marco(s) no total
              </span>
            </div>

            <div className="p-5 rounded-2xl border border-white/[0.08] bg-[#1A1A1A] flex flex-col justify-between">
              <span className="text-xs text-zinc-400 font-medium">Propostas &amp; Contratos</span>
              <p className="text-2xl font-mono tabular-nums font-bold text-white mt-2">
                {isLoading ? "—" : contracts.length}
              </p>
              <span className="text-[11px] text-amber-300 font-mono tabular-nums mt-1">
                {myProposals.length} env. / {acceptedProposalsCount} aceita(s)
              </span>
            </div>
          </div>
        </section>

        {/* 5 Clean Top-Level Pillars */}
        <Tabs value={activePillar} onValueChange={(v) => setActivePillar(v as Pillar)} className="space-y-6">
          <TabsList className="bg-[#1A1A1A] border border-white/[0.08] p-1 rounded-xl flex flex-wrap gap-1 h-auto w-fit">
            <TabsTrigger
              value="oportunidades"
              className="data-[state=active]:bg-emerald-600 data-[state=active]:text-white text-xs font-medium py-2 px-3.5 gap-2"
            >
              <Briefcase className="h-3.5 w-3.5" />
              Oportunidades
              {openDemands.length > 0 && (
                <span className="ml-1 px-1.5 py-0.5 text-[10px] font-mono tabular-nums rounded-full bg-emerald-500/20 text-emerald-200">
                  {openDemands.length}
                </span>
              )}
            </TabsTrigger>

            <TabsTrigger
              value="entregas"
              className="data-[state=active]:bg-emerald-600 data-[state=active]:text-white text-xs font-medium py-2 px-3.5 gap-2"
            >
              <Layers className="h-3.5 w-3.5" />
              Contratos &amp; Escrow
            </TabsTrigger>

            <TabsTrigger
              value="cobranca"
              className="data-[state=active]:bg-emerald-600 data-[state=active]:text-white text-xs font-medium py-2 px-3.5 gap-2"
            >
              <Receipt className="h-3.5 w-3.5" />
              Cobrança &amp; PIX
            </TabsTrigger>

            <TabsTrigger
              value="bi"
              className="data-[state=active]:bg-emerald-600 data-[state=active]:text-white text-xs font-medium py-2 px-3.5 gap-2"
            >
              <TrendingUp className="h-3.5 w-3.5" />
              BI &amp; Fiscal
            </TabsTrigger>

            <TabsTrigger
              value="perfil"
              className="data-[state=active]:bg-emerald-600 data-[state=active]:text-white text-xs font-medium py-2 px-3.5 gap-2"
            >
              <UserCheck className="h-3.5 w-3.5" />
              Perfil &amp; Reputação
            </TabsTrigger>
          </TabsList>

          {/* 1. OPORTUNIDADES (Marketplace + Propostas) */}
          <TabsContent value="oportunidades" className="mt-0 focus:outline-none">
            <FreelancerMarketplace
              openDemands={openDemands}
              myProposals={myProposals}
              isLoading={isLoading}
              onRefresh={loadWorkspace}
              onGoToContracts={() => {
                setActivePillar("entregas");
                setEntregasTab("escrow");
              }}
            />
          </TabsContent>

          {/* 2. CONTRATOS & SMART ESCROW */}
          <TabsContent value="entregas" className="mt-0 space-y-6 focus:outline-none">
            <div className="inline-flex p-1 rounded-xl bg-[#1A1A1A] border border-white/[0.08]">
              <button
                type="button"
                onClick={() => setEntregasTab("contracts")}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  entregasTab === "contracts" ? "bg-emerald-600 text-white" : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <FileText className="h-3.5 w-3.5" /> Contratos
              </button>
              <button
                type="button"
                onClick={() => setEntregasTab("escrow")}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  entregasTab === "escrow" ? "bg-emerald-600 text-white" : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <Layers className="h-3.5 w-3.5" /> Smart Escrows &amp; Entregas
              </button>
            </div>
            {entregasTab === "contracts" ? <ContractManager /> : <EscrowMilestones />}
          </TabsContent>

          {/* 3. COBRANCA & PIX */}
          <TabsContent value="cobranca" className="mt-0 space-y-6 focus:outline-none">
            <div className="inline-flex flex-wrap p-1 rounded-xl bg-[#1A1A1A] border border-white/[0.08] gap-1">
              {[
                { id: "invoices", label: "Faturas & PIX", icon: Receipt },
                { id: "clients", label: "Clientes", icon: Users },
                { id: "engine", label: "Motor Cobrança", icon: Zap },
                { id: "templates", label: "Templates", icon: MessageSquare },
              ].map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setCobrancaTab(id as typeof cobrancaTab)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    cobrancaTab === id ? "bg-emerald-600 text-white" : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" /> {label}
                </button>
              ))}
            </div>
            {cobrancaTab === "invoices" && <InvoiceManager />}
            {cobrancaTab === "clients" && <ClientManager />}
            {cobrancaTab === "engine" && <AutonomousRulesPanel />}
            {cobrancaTab === "templates" && <MessageTemplateManager />}
          </TabsContent>

          {/* 4. BI & FISCAL */}
          <TabsContent value="bi" className="mt-0 space-y-6 focus:outline-none">
            <div className="inline-flex flex-wrap p-1 rounded-xl bg-[#1A1A1A] border border-white/[0.08] gap-1">
              {[
                { id: "cashflow", label: "Previsão BI", icon: TrendingUp },
                { id: "pricing", label: "Precificação", icon: Calculator },
                { id: "dre", label: "DRE Contábil", icon: FileSpreadsheet },
                { id: "expenses", label: "Despesas & OPEX", icon: Wallet },
              ].map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setBiTab(id as typeof biTab)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    biTab === id ? "bg-emerald-600 text-white" : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" /> {label}
                </button>
              ))}
            </div>
            <OpexSummaryCards />
            <RevenueLeakageAlert />
            {biTab === "cashflow" && <PredictiveCashflowChart />}
            {biTab === "pricing" && <PricingCalculator />}
            {biTab === "dre" && <DREView />}
            {biTab === "expenses" && <ExpenseManager />}
          </TabsContent>

          {/* 5. PERFIL & REPUTACAO */}
          <TabsContent value="perfil" className="mt-0 space-y-6 focus:outline-none">
            <div className="inline-flex flex-wrap p-1 rounded-xl bg-[#1A1A1A] border border-white/[0.08] gap-1">
              {[
                { id: "profile", label: "Perfil Cadastral", icon: UserCheck },
                { id: "portfolio", label: "Portfólio LGPD", icon: FolderGit2 },
                { id: "cycles", label: "Ciclos 360°", icon: Star },
              ].map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setPerfilTab(id as typeof perfilTab)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    perfilTab === id ? "bg-emerald-600 text-white" : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" /> {label}
                </button>
              ))}
            </div>
            {perfilTab === "profile" && <ProfileForm />}
            {perfilTab === "portfolio" && <ProjectManager />}
            {perfilTab === "cycles" && <CycleEvaluationsPanel />}
          </TabsContent>
        </Tabs>
      </main>

      <footer className="border-t border-white/[0.08] bg-[#0D0D0D] py-4 text-center text-xs text-zinc-500 font-mono">
        AxiomLancer SaaS &bull; Equipe <strong className="text-zinc-300">7Keys</strong> &bull; Clean Architecture &amp; decimal.js
      </footer>
    </div>
  );
}
