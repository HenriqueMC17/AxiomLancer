"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  Briefcase,
  Plus,
  Calendar,
  Tag,
  Users,
  Pencil,
  Trash2,
  Eye,
  Clock,
  CheckCircle2,
  XCircle,
  Loader2,
  ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { MonetaryService } from "@/core/services/monetary.service";
import type { Demand } from "@/core/domain/types";

interface DemandBoardProps {
  demands: Demand[];
  isLoading: boolean;
  onRefresh: () => Promise<void> | void;
  onViewProposals: (demandId: string) => void;
}

interface DemandFormState {
  title: string;
  category: string;
  budget: string;
  deadline: string;
  required_skills: string;
  description: string;
}

const EMPTY_DEMAND_FORM: DemandFormState = {
  title: "",
  category: "Engenharia de Software",
  budget: "",
  deadline: "",
  required_skills: "",
  description: "",
};

const CATEGORIES = [
  "Engenharia de Software",
  "Arquitetura Cloud & DevOps",
  "Product Design / UI-UX",
  "Dados & IA Aplicada",
  "FinTech & Pagamentos",
  "Segurança & Auditoria",
];

const STATUS_BADGE: Record<Demand["status"], { label: string; className: string }> = {
  OPEN: { label: "Aberta", className: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300" },
  IN_PROGRESS: { label: "Em Execução", className: "border-cyan-500/40 bg-cyan-500/10 text-cyan-300" },
  COMPLETED: { label: "Concluída", className: "border-zinc-500/40 bg-zinc-500/10 text-zinc-300" },
  CANCELED: { label: "Cancelada", className: "border-rose-500/40 bg-rose-500/10 text-rose-300" },
};

export function DemandBoard({ demands, isLoading, onRefresh, onViewProposals }: DemandBoardProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Demand | null>(null);
  const [form, setForm] = useState<DemandFormState>(EMPTY_DEMAND_FORM);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Progressive Disclosure Drawer for inspecting full scope & secondary actions
  const [inspecting, setInspecting] = useState<Demand | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Demand | null>(null);
  const [deleting, setDeleting] = useState(false);

  function openCreate() {
    setEditing(null);
    const defaultDeadline = new Date(Date.now() + 21 * 86400000).toISOString().split("T")[0];
    setForm({ ...EMPTY_DEMAND_FORM, deadline: defaultDeadline });
    setErrors({});
    setModalOpen(true);
  }

  function openEdit(demand: Demand) {
    setEditing(demand);
    setForm({
      title: demand.title,
      category: demand.category,
      budget: demand.budget.toString(),
      deadline: demand.deadline.split("T")[0],
      required_skills: demand.required_skills.join(", "),
      description: demand.description,
    });
    setErrors({});
    setInspecting(null);
    setModalOpen(true);
  }

  function validate(): boolean {
    const errs: Record<string, string> = {};
    if (form.title.trim().length < 5) errs.title = "Título deve ter ao menos 5 caracteres";
    if (form.category.trim().length < 2) errs.category = "Informe a categoria";
    const budgetVal = Number(form.budget);
    if (!Number.isFinite(budgetVal) || budgetVal <= 0) errs.budget = "Informe um orçamento positivo";
    if (!form.deadline || isNaN(Date.parse(form.deadline))) errs.deadline = "Informe um prazo válido";
    const skills = form.required_skills.split(",").map((s) => s.trim()).filter(Boolean);
    if (skills.length === 0) errs.required_skills = "Informe ao menos uma competência técnica";
    if (form.description.trim().length < 20) errs.description = "Descreva o escopo técnico com ao menos 20 caracteres";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;

    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        category: form.category.trim(),
        budget: Number(form.budget),
        deadline: form.deadline,
        required_skills: form.required_skills.split(",").map((s) => s.trim()).filter(Boolean),
        description: form.description.trim(),
      };

      const url = editing ? `/api/demands/${editing.id}` : "/api/demands";
      const method = editing ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();

      if (!res.ok) {
        throw new Error(json.message || "Falha ao salvar demanda");
      }

      toast.success(editing ? "Demanda atualizada com sucesso." : "Demanda publicada no marketplace.");
      setModalOpen(false);
      await onRefresh();
    } catch (err: unknown) {
      toast.error((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/demands/${deleteTarget.id}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || "Falha ao excluir demanda");
      }
      toast.success("Demanda removida.");
      setDeleteTarget(null);
      setInspecting(null);
      await onRefresh();
    } catch (err: unknown) {
      toast.error((err as Error).message);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Action Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-zinc-100 tracking-tight">
            Demandas Publicadas
          </h2>
          <p className="text-sm text-zinc-400">
            Publique projetos com escopo técnico claro. Clique em uma demanda para detalhes ou propostas.
          </p>
        </div>
        <Button
          onClick={openCreate}
          className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold gap-2 h-10 px-4 shrink-0 transition-colors"
        >
          <Plus className="h-4 w-4" />
          Nova Demanda
        </Button>
      </div>

      {/* Zero CLS Skeletons */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="p-6 rounded-xl border border-white/[0.08] bg-[#1A1A1A] space-y-4 animate-pulse"
            >
              <div className="flex justify-between">
                <div className="h-5 w-24 bg-zinc-800 rounded" />
                <div className="h-5 w-28 bg-zinc-800 rounded" />
              </div>
              <div className="h-6 w-3/4 bg-zinc-800 rounded" />
              <div className="h-12 bg-zinc-800/60 rounded" />
              <div className="h-9 bg-zinc-800/40 rounded" />
            </div>
          ))}
        </div>
      ) : demands.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 px-6 text-center rounded-2xl border border-dashed border-white/[0.12] bg-[#1A1A1A]/60 space-y-4">
          <div className="p-4 rounded-2xl bg-[#2D2D2D] border border-white/[0.08] text-emerald-400">
            <Briefcase className="h-7 w-7" />
          </div>
          <div className="space-y-1 max-w-md">
            <h3 className="text-base font-semibold text-zinc-100">
              Nenhuma demanda publicada ainda
            </h3>
            <p className="text-sm text-zinc-400">
              Descreva sua necessidade técnica e orçamento estimado para conectar especialistas qualificados via Smart Escrow.
            </p>
          </div>
          <Button
            onClick={openCreate}
            className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold gap-2 h-10 px-5 transition-colors"
          >
            <Plus className="h-4 w-4" />
            Publicar Primeira Demanda
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {demands.map((dem) => {
            const st = STATUS_BADGE[dem.status];
            const propCount = dem.proposals_count ?? 0;

            return (
              <div
                key={dem.id}
                className="p-6 rounded-xl border border-white/[0.08] bg-[#1A1A1A] shadow-[0_1px_2px_rgba(0,0,0,0.5),0_8px_16px_-4px_rgba(0,0,0,0.7)] flex flex-col justify-between gap-4 hover:border-white/[0.15] transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="outline" className={`text-[11px] font-mono ${st.className}`}>
                      {st.label}
                    </Badge>
                    <span className="font-mono tabular-nums text-sm font-bold text-emerald-400">
                      {MonetaryService.formatBRL(dem.budget)}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-base font-semibold text-zinc-100 leading-snug line-clamp-1">
                      {dem.title}
                    </h3>
                    <div className="flex items-center gap-3 mt-1.5 text-xs text-zinc-400">
                      <span className="inline-flex items-center gap-1">
                        <Tag className="h-3 w-3 text-zinc-500" />
                        {dem.category}
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                        <Calendar className="h-3 w-3 text-zinc-500" />
                        Prazo {new Date(dem.deadline).toLocaleDateString("pt-BR")}
                      </span>
                    </div>
                  </div>

                  <p className="text-xs text-zinc-400 leading-relaxed line-clamp-2">
                    {dem.description}
                  </p>
                </div>

                {/* Essential Card Footer Action */}
                <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onViewProposals(dem.id)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400 hover:text-emerald-300 transition-colors font-mono tabular-nums"
                  >
                    <Users className="h-3.5 w-3.5" />
                    {propCount} {propCount === 1 ? "proposta" : "propostas"}
                    <ArrowRight className="h-3 w-3" />
                  </button>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setInspecting(dem)}
                    className="h-8 text-xs border-white/[0.12] bg-[#2D2D2D]/60 hover:bg-[#2D2D2D] text-zinc-200 gap-1.5 transition-colors"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Gerenciar
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Progressive Disclosure Drawer: Demand Details & Secondary Controls */}
      <Sheet open={inspecting !== null} onOpenChange={(open) => { if (!open) setInspecting(null); }}>
        <SheetContent className="bg-[#1A1A1A] border-l border-white/[0.12] text-zinc-100 sm:max-w-lg overflow-y-auto">
          {inspecting && (
            <div className="space-y-6 py-2">
              <SheetHeader className="space-y-2 text-left">
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className={`font-mono text-xs ${STATUS_BADGE[inspecting.status].className}`}>
                    {STATUS_BADGE[inspecting.status].label}
                  </Badge>
                  <span className="text-xs font-mono text-zinc-500">{inspecting.id}</span>
                </div>
                <SheetTitle className="text-lg font-bold text-white leading-snug">
                  {inspecting.title}
                </SheetTitle>
                <SheetDescription className="text-zinc-400 text-xs">
                  {inspecting.category} • Publicada em {new Date(inspecting.created_at).toLocaleDateString("pt-BR")}
                </SheetDescription>
              </SheetHeader>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-4 rounded-xl bg-[#0D0D0D] border border-white/[0.08]">
                  <span className="text-[11px] text-zinc-500 uppercase tracking-wider">Orçamento Alvo</span>
                  <p className="text-lg font-mono tabular-nums font-bold text-emerald-400 mt-1">
                    {MonetaryService.formatBRL(inspecting.budget)}
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-[#0D0D0D] border border-white/[0.08]">
                  <span className="text-[11px] text-zinc-500 uppercase tracking-wider">Prazo Desejado</span>
                  <p className="text-lg font-mono tabular-nums font-semibold text-zinc-100 mt-1">
                    {new Date(inspecting.deadline).toLocaleDateString("pt-BR")}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  Escopo Técnico
                </h4>
                <div className="p-4 rounded-xl bg-[#0D0D0D] border border-white/[0.08] text-sm text-zinc-300 leading-relaxed whitespace-pre-wrap">
                  {inspecting.description}
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  Competências Requeridas
                </h4>
                <div className="flex flex-wrap gap-2">
                  {inspecting.required_skills.map((skill) => (
                    <Badge key={skill} variant="outline" className="border-white/[0.12] bg-[#2D2D2D] text-zinc-200 font-mono text-xs">
                      {skill}
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-white/[0.08] flex flex-col gap-2">
                <Button
                  onClick={() => {
                    const id = inspecting.id;
                    setInspecting(null);
                    onViewProposals(id);
                  }}
                  className="w-full h-10 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold gap-2 transition-colors"
                >
                  <Users className="h-4 w-4" />
                  Ver Propostas Recebidas ({inspecting.proposals_count ?? 0})
                </Button>

                {inspecting.status === "OPEN" && (
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      variant="outline"
                      onClick={() => openEdit(inspecting)}
                      className="h-9 border-white/[0.12] bg-[#2D2D2D] hover:bg-zinc-700 text-zinc-100 gap-1.5 text-xs transition-colors"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Editar Escopo
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => setDeleteTarget(inspecting)}
                      className="h-9 border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 gap-1.5 text-xs transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remover
                    </Button>
                  </div>
                )}
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>

      {/* Modal de Criacao / Edicao */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="bg-[#2D2D2D] border border-white/[0.15] text-zinc-100 max-w-lg max-h-[90vh] overflow-y-auto shadow-[0_1px_2px_rgba(0,0,0,0.5),0_8px_16px_-4px_rgba(0,0,0,0.7)]">
          <DialogHeader>
            <DialogTitle className="text-white font-semibold">
              {editing ? "Editar Demanda" : "Publicar Nova Demanda"}
            </DialogTitle>
            <DialogDescription className="text-zinc-400 text-xs">
              Forneça parâmetros objetivos para receber propostas qualificadas.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="dem_title" className="text-xs text-zinc-300">
                Título da Demanda <span className="text-rose-400">*</span>
              </Label>
              <Input
                id="dem_title"
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                placeholder="Ex: Arquitetura e Backend de Conciliação PIX"
                className="bg-[#1A1A1A] border-white/[0.12] text-white h-10 text-sm"
              />
              {errors.title && <p className="text-xs text-rose-400">{errors.title}</p>}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="dem_cat" className="text-xs text-zinc-300">
                  Categoria <span className="text-rose-400">*</span>
                </Label>
                <select
                  id="dem_cat"
                  value={form.category}
                  onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                  className="w-full h-10 rounded-md border border-white/[0.12] bg-[#1A1A1A] px-3 text-sm text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                {errors.category && <p className="text-xs text-rose-400">{errors.category}</p>}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="dem_budget" className="text-xs text-zinc-300">
                  Orçamento Estimado (R$) <span className="text-rose-400">*</span>
                </Label>
                <Input
                  id="dem_budget"
                  type="number"
                  step="0.01"
                  value={form.budget}
                  onChange={(e) => setForm((p) => ({ ...p, budget: e.target.value }))}
                  placeholder="12000.00"
                  className="bg-[#1A1A1A] border-white/[0.12] text-white h-10 text-sm font-mono tabular-nums"
                />
                {errors.budget && <p className="text-xs text-rose-400">{errors.budget}</p>}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="dem_deadline" className="text-xs text-zinc-300">
                  Prazo Desejado <span className="text-rose-400">*</span>
                </Label>
                <Input
                  id="dem_deadline"
                  type="date"
                  value={form.deadline}
                  onChange={(e) => setForm((p) => ({ ...p, deadline: e.target.value }))}
                  className="bg-[#1A1A1A] border-white/[0.12] text-white h-10 text-sm font-mono tabular-nums"
                />
                {errors.deadline && <p className="text-xs text-rose-400">{errors.deadline}</p>}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="dem_skills" className="text-xs text-zinc-300">
                  Skills (separadas por vírgula) <span className="text-rose-400">*</span>
                </Label>
                <Input
                  id="dem_skills"
                  value={form.required_skills}
                  onChange={(e) => setForm((p) => ({ ...p, required_skills: e.target.value }))}
                  placeholder="TypeScript, Next.js, Convex"
                  className="bg-[#1A1A1A] border-white/[0.12] text-white h-10 text-sm"
                />
                {errors.required_skills && <p className="text-xs text-rose-400">{errors.required_skills}</p>}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="dem_desc" className="text-xs text-zinc-300">
                Descrição e Critérios de Aceite <span className="text-rose-400">*</span>
              </Label>
              <Textarea
                id="dem_desc"
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                placeholder="Detalhe os requisitos funcionais, entregáveis esperados e integrações necessárias..."
                className="bg-[#1A1A1A] border-white/[0.12] text-white text-sm min-h-[110px]"
              />
              {errors.description && <p className="text-xs text-rose-400">{errors.description}</p>}
            </div>

            <DialogFooter className="gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setModalOpen(false)}
                className="border-white/[0.12] bg-transparent hover:bg-white/[0.06] text-zinc-300"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={saving}
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold gap-2 transition-colors"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {editing ? "Salvar Alterações" : "Publicar Demanda"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Confirmacao de Remocao */}
      <AlertDialog open={deleteTarget !== null} onOpenChange={(o) => { if (!o) setDeleteTarget(null); }}>
        <AlertDialogContent className="bg-[#2D2D2D] border border-white/[0.15] text-zinc-100">
          <AlertDialogHeader>
            <AlertDialogTitle>Remover demanda?</AlertDialogTitle>
            <AlertDialogDescription className="text-zinc-400">
              Esta ação excluirá permanentemente a demanda &ldquo;{deleteTarget?.title}&rdquo; e impedirá novas propostas.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-white/[0.12] bg-transparent hover:bg-white/[0.06] text-zinc-300">
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleting}
              className="bg-rose-600 hover:bg-rose-500 text-white font-semibold"
            >
              {deleting ? "Removendo..." : "Confirmar Remoção"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
