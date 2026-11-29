"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Receipt, QrCode, Copy, Check, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { MonetaryService } from "@/core/services/monetary.service";
import type { Invoice } from "@/core/domain/types";

interface EmpresaInvoicesProps {
  invoices: Invoice[];
  isLoading: boolean;
}

export function EmpresaInvoices({ invoices, isLoading }: EmpresaInvoicesProps) {
  const [selectedPix, setSelectedPix] = useState<Invoice | null>(null);
  const [copied, setCopied] = useState(false);

  function handleCopy(code: string) {
    navigator.clipboard.writeText(code);
    setCopied(true);
    toast.success("Código PIX EMV copiado!");
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-zinc-100 tracking-tight">
          Faturas &amp; Comprovantes PIX
        </h2>
        <p className="text-sm text-zinc-400">
          Registro contábil das faturas emitidas e liquidações realizadas via Smart Escrow.
        </p>
      </div>

      {isLoading ? (
        <div className="h-48 rounded-xl border border-white/[0.08] bg-[#1A1A1A] animate-pulse" />
      ) : invoices.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 px-6 text-center rounded-2xl border border-dashed border-white/[0.12] bg-[#1A1A1A]/60 space-y-2">
          <Receipt className="h-8 w-8 text-zinc-500" />
          <p className="text-sm font-semibold text-zinc-200">Nenhuma fatura registrada ainda</p>
          <p className="text-xs text-zinc-400 max-w-md">
            Quando entregas em custódia forem aprovadas e liquidadas, os recibos fiscais e códigos PIX aparecerão aqui.
          </p>
        </div>
      ) : (
        <div className="rounded-xl border border-white/[0.08] bg-[#1A1A1A] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.08] text-[11px] font-mono uppercase tracking-wider text-zinc-400 bg-[#0D0D0D]/60">
                  <th className="py-3.5 px-4">Fatura</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Bruto</th>
                  <th className="py-3.5 px-4 text-right">Retenção DAS</th>
                  <th className="py-3.5 px-4 text-right">Líquido</th>
                  <th className="py-3.5 px-4 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-xs font-mono tabular-nums">
                {invoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="py-3.5 px-4 font-semibold text-zinc-100">
                      {inv.invoice_number}
                      <span className="block text-[11px] font-sans font-normal text-zinc-500">
                        {new Date(inv.created_at).toLocaleDateString("pt-BR")}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <Badge
                        variant="outline"
                        className={
                          inv.status === "PAID"
                            ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                            : "border-amber-500/40 bg-amber-500/10 text-amber-300"
                        }
                      >
                        {inv.status === "PAID" ? "Liquidada" : inv.status}
                      </Badge>
                    </td>
                    <td className="py-3.5 px-4 text-right text-zinc-100 font-semibold">
                      {MonetaryService.formatBRL(inv.gross_value)}
                    </td>
                    <td className="py-3.5 px-4 text-right text-amber-300">
                      {MonetaryService.formatBRL(inv.tax_provisioned)}
                    </td>
                    <td className="py-3.5 px-4 text-right text-emerald-400 font-semibold">
                      {MonetaryService.formatBRL(inv.net_value)}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {inv.pix_qr_code ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setSelectedPix(inv)}
                          className="h-8 text-xs border-white/[0.12] bg-[#2D2D2D] hover:bg-zinc-700 text-zinc-100 gap-1.5 transition-colors"
                        >
                          <QrCode className="h-3.5 w-3.5 text-emerald-400" />
                          PIX EMV
                        </Button>
                      ) : (
                        <span className="text-zinc-500 inline-flex items-center gap-1">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Quitado
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal PIX Payload */}
      <Dialog open={selectedPix !== null} onOpenChange={(o) => { if (!o) setSelectedPix(null); }}>
        <DialogContent className="bg-[#2D2D2D] border border-white/[0.15] text-zinc-100 max-w-md">
          {selectedPix && (
            <>
              <DialogHeader>
                <DialogTitle className="text-white flex items-center gap-2">
                  <QrCode className="h-5 w-5 text-emerald-400" />
                  Comprovante PIX BACEN ({selectedPix.invoice_number})
                </DialogTitle>
                <DialogDescription className="text-zinc-400 text-xs">
                  Payload EMV CRC16-CCITT emitido na liquidação.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="p-3.5 rounded-xl bg-[#1A1A1A] border border-white/[0.08] font-mono text-[11px] text-zinc-300 break-all max-h-40 overflow-y-auto">
                  {selectedPix.pix_qr_code}
                </div>
                <Button
                  onClick={() => selectedPix.pix_qr_code && handleCopy(selectedPix.pix_qr_code)}
                  className="w-full h-10 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold gap-2 text-xs transition-colors"
                >
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  {copied ? "Copiado!" : "Copiar Código PIX"}
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
