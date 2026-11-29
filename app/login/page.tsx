"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { Loader2, LogIn, Lock, Mail, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.message ?? data.error ?? "Credenciais inválidas");
        return;
      }
      toast.success("Bem-vindo(a), " + data.user.name + "!");
      router.push(data.redirect ?? "/dashboard");
      router.refresh();
    } catch {
      toast.error("Erro de conexão. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#0D0D0D] flex items-center justify-center p-4 font-sans">
      <div className="fixed inset-0 overflow-hidden pointer-events-none" aria-hidden>
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[560px] h-[380px] bg-emerald-500/5 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-[280px] h-[280px] bg-teal-500/5 rounded-full blur-3xl" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className="relative w-full max-w-md space-y-6"
      >
        <div className="text-center space-y-3">
          <div className="flex justify-center">
            <Link
              href="/"
              className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-[#1A1A1A] border border-emerald-500/35 p-2 shadow-[0_1px_2px_rgba(0,0,0,0.5),0_8px_16px_-4px_rgba(0,0,0,0.7)]"
            >
              <Image
                src="/logo-emblem.png"
                alt="AxiomLancer Logo"
                width={52}
                height={52}
                priority
                className="object-contain drop-shadow-[0_0_12px_rgba(16,185,129,0.35)]"
              />
            </Link>
          </div>

          <div>
            <div className="flex items-center justify-center gap-2 mb-1">
              <h1 className="text-2xl font-extrabold tracking-tight text-white">AxiomLancer</h1>
              <Badge className="bg-[#2D2D2D] text-zinc-300 text-[10px] font-mono font-bold tracking-widest border border-white/[0.12]">
                7Keys
              </Badge>
            </div>
            <p className="text-sm text-zinc-400">
              Motor de Execução Financeira &amp; Contratação Segura
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-white/[0.08] bg-[#1A1A1A] p-7 shadow-[0_1px_2px_rgba(0,0,0,0.5),0_8px_16px_-4px_rgba(0,0,0,0.7)] space-y-6">
          <div>
            <h2 className="text-base font-bold text-white">Acessar plataforma</h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Entre como Freelancer ou Empresa Contratante
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
              <Label
                htmlFor="email"
                className="text-zinc-400 text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5"
              >
                <Mail className="h-3 w-3" /> E-mail
              </Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu@email.com"
                autoComplete="email"
                required
                className="bg-[#0D0D0D] border-white/[0.12] text-white placeholder:text-zinc-600 focus-visible:border-emerald-500 h-11 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="password"
                className="text-zinc-400 text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5"
              >
                <Lock className="h-3 w-3" /> Senha
              </Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete="current-password"
                required
                className="bg-[#0D0D0D] border-white/[0.12] text-white placeholder:text-zinc-600 focus-visible:border-emerald-500 h-11 text-sm"
              />
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full h-11 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm gap-2 transition-colors"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Autenticando...
                </>
              ) : (
                <>
                  <LogIn className="h-4 w-4" />
                  Entrar na Plataforma
                </>
              )}
            </Button>
          </form>

          <div className="pt-4 border-t border-white/[0.08] flex items-center justify-between text-xs">
            <span className="text-zinc-400">Novo por aqui?</span>
            <Link
              href="/register"
              className="inline-flex items-center gap-1 text-emerald-400 hover:text-emerald-300 font-semibold transition-colors"
            >
              Criar conta grátis <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        <p className="text-center text-xs text-zinc-600">
          &copy; 2026 AxiomLancer &mdash;{" "}
          <span className="text-zinc-400 font-semibold">7Keys Studio</span>
        </p>
      </motion.div>
    </div>
  );
}
