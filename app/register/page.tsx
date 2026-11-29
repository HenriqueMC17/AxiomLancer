"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import {
  Loader2, UserPlus, Zap, Lock, Mail, User, Building2, Briefcase, Wallet,
  ArrowRight, Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";

type Role = "FREELANCER" | "CONTRATANTE";

export default function RegisterPage() {
  const router = useRouter();
  const [role, setRole] = useState<Role>("FREELANCER");
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    company_name: "",
    specialty: "",
    pix_key: "",
  });

  function field(key: keyof typeof form) {
    return {
      value: form[key],
      onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
        setForm((p) => ({ ...p, [key]: e.target.value })),
    };
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const payload: Record<string, string> = {
        name: form.name,
        email: form.email,
        password: form.password,
        role,
      };
      if (role === "CONTRATANTE") payload.company_name = form.company_name;
      if (role === "FREELANCER") {
        if (form.specialty) payload.specialty = form.specialty;
        if (form.pix_key) payload.pix_key = form.pix_key;
      }

      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        const msg =
          data.context?.fields
            ? Object.values(data.context.fields as Record<string, string[]>).flat().join(" • ")
            : data.message ?? "Erro ao criar conta.";
        toast.error(msg);
        return;
      }

      toast.success("Conta criada! Bem-vindo(a) à plataforma.");
      router.push(data.redirect ?? "/dashboard");
      router.refresh();
    } catch {
      toast.error("Erro de conexão. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }

  const isFreelancer = role === "FREELANCER";

  return (
    <div className="min-h-screen bg-[#0D0D0D] flex items-center justify-center p-4" style={{ fontFamily: "var(--font-geist-sans, sans-serif)" }}>
      {/* Background glows */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none" aria-hidden>
        <div className="absolute top-1/4 left-1/3 w-[500px] h-[400px] bg-emerald-500/4 rounded-full blur-3xl" />
        <div className="absolute bottom-1/3 right-1/4 w-[400px] h-[300px] bg-teal-400/3 rounded-full blur-3xl" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: "easeOut" }}
        className="relative w-full max-w-md space-y-7"
      >
        {/* Logo */}
        <div className="text-center space-y-3">
          <div className="flex justify-center">
            <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-zinc-900 border border-emerald-500/30 p-2 shadow-2xl shadow-emerald-500/20 backdrop-blur-xl">
              <Image src="/logo-emblem.png" alt="AxiomLancer" width={52} height={52} priority className="object-contain drop-shadow-[0_0_10px_rgba(16,185,129,0.35)]" />
              <span className="absolute -top-1 -right-1 flex h-4 w-4">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-40" />
                <span className="relative inline-flex rounded-full h-4 w-4 bg-emerald-500 border-2 border-zinc-950" />
              </span>
            </div>
          </div>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-white">Criar sua conta</h1>
            <p className="text-xs text-zinc-500 mt-1">Escolha seu perfil e comece agora</p>
          </div>
        </div>

        {/* Role selector */}
        <div className="grid grid-cols-2 gap-3">
          {(["FREELANCER", "CONTRATANTE"] as Role[]).map((r) => {
            const active = role === r;
            return (
              <button
                key={r}
                type="button"
                onClick={() => setRole(r)}
                className={[
                  "relative flex flex-col items-center gap-2 rounded-xl border p-4 text-sm font-semibold transition-colors duration-200",
                  active
                    ? "border-emerald-500/60 bg-emerald-500/10 text-emerald-300"
                    : "border-white/[0.08] bg-[#1A1A1A] text-zinc-400 hover:border-white/[0.2] hover:text-zinc-200",
                ].join(" ")}
              >
                {r === "FREELANCER" ? <Briefcase className="h-5 w-5" /> : <Building2 className="h-5 w-5" />}
                <span className="text-xs">{r === "FREELANCER" ? "Freelancer" : "Empresa Contratante"}</span>
                {active && (
                  <span className="absolute top-2 right-2">
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Form card */}
        <div className="rounded-2xl border border-white/[0.08] bg-[#1A1A1A] backdrop-blur-xl p-7 shadow-[0_1px_2px_rgba(0,0,0,0.5),0_8px_16px_-4px_rgba(0,0,0,0.7)] space-y-5">
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Nome */}
            <div className="space-y-1.5">
              <Label htmlFor="name" className="text-zinc-400 text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5">
                <User className="h-3 w-3" /> {isFreelancer ? "Nome completo" : "Responsável"}
              </Label>
              <Input id="name" required placeholder="Seu nome" {...field("name")} className="bg-zinc-800/60 border-zinc-700 text-white placeholder:text-zinc-600 focus-visible:border-emerald-500 h-11 text-sm" />
            </div>

            {/* Email */}
            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-zinc-400 text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5">
                <Mail className="h-3 w-3" /> E-mail
              </Label>
              <Input id="email" type="email" required placeholder="seu@email.com" {...field("email")} className="bg-zinc-800/60 border-zinc-700 text-white placeholder:text-zinc-600 focus-visible:border-emerald-500 h-11 text-sm" />
            </div>

            {/* Senha */}
            <div className="space-y-1.5">
              <Label htmlFor="password" className="text-zinc-400 text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5">
                <Lock className="h-3 w-3" /> Senha
              </Label>
              <Input id="password" type="password" required placeholder="Mínimo 8 caracteres" {...field("password")} className="bg-zinc-800/60 border-zinc-700 text-white placeholder:text-zinc-600 focus-visible:border-emerald-500 h-11 text-sm" />
            </div>

            {/* Campos condicionais por role */}
            <AnimatePresence mode="wait">
              {!isFreelancer && (
                <motion.div
                  key="empresa-fields"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-4 overflow-hidden"
                >
                  <div className="space-y-1.5">
                    <Label htmlFor="company_name" className="text-zinc-400 text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5">
                      <Building2 className="h-3 w-3" /> Nome da empresa <span className="text-red-400">*</span>
                    </Label>
                    <Input id="company_name" required={role === "CONTRATANTE"} placeholder="Acme Ltda." {...field("company_name")} className="bg-zinc-800/60 border-zinc-700 text-white placeholder:text-zinc-600 focus-visible:border-emerald-500 h-11 text-sm" />
                  </div>
                </motion.div>
              )}
              {isFreelancer && (
                <motion.div
                  key="freelancer-fields"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-4 overflow-hidden"
                >
                  <div className="space-y-1.5">
                    <Label htmlFor="specialty" className="text-zinc-400 text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5">
                      <Briefcase className="h-3 w-3" /> Especialidade
                    </Label>
                    <Input id="specialty" placeholder="Ex: Desenvolvedor Full Stack" {...field("specialty")} className="bg-zinc-800/60 border-zinc-700 text-white placeholder:text-zinc-600 focus-visible:border-emerald-500 h-11 text-sm" />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="pix_key" className="text-zinc-400 text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5">
                      <Wallet className="h-3 w-3" /> Chave PIX
                    </Label>
                    <Input id="pix_key" placeholder="CPF, email ou telefone" {...field("pix_key")} className="bg-zinc-800/60 border-zinc-700 text-white placeholder:text-zinc-600 focus-visible:border-emerald-500 h-11 text-sm" />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <Button type="submit" disabled={loading} className="w-full h-11 bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white font-semibold text-sm shadow-lg shadow-emerald-500/20 gap-2 mt-2" style={{ transition: "background-color 0.15s ease, box-shadow 0.15s ease" }}>
              {loading ? (
                <><Loader2 className="h-4 w-4 animate-spin" /> Criando conta...</>
              ) : (
                <><UserPlus className="h-4 w-4" /> Criar conta <ArrowRight className="h-4 w-4 ml-auto" /></>
              )}
            </Button>
          </form>
        </div>

        <p className="text-center text-xs text-zinc-600">
          Já tem uma conta?{" "}
          <Link href="/login" className="text-emerald-400 hover:text-emerald-300 font-semibold" style={{ transition: "color 0.15s ease" }}>
            Fazer login
          </Link>
        </p>

        <p className="text-center text-[11px] text-zinc-800">
          © 2026 AxiomLancer — <span className="text-zinc-700 font-semibold">7Keys Studio</span>
        </p>
      </motion.div>
    </div>
  );
}
