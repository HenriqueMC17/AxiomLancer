import { withAuth } from "@/app/api/_lib/withAuth";
import { contractService } from "@/lib/repositories";
import { ApiResponse } from "@/lib/api-response";

function extractContractIdFallback(url: string): string {
  const parts = url.split("?")[0].split("/");
  return parts[parts.length - 2] ?? "";
}

/**
 * POST /api/contracts/[id]/accept
 * Registra o aceite digital do contrato de forma imutavel.
 * Contratos vinculados a Empresa Contratante so podem ser assinados pela empresa proprietaria.
 */
export const POST = withAuth<{ id: string }>(async (req, { session, params }) => {
  const contractId = params?.id || extractContractIdFallback(req.url);
  const forwardedFor = req.headers.get("x-forwarded-for");
  const clientIp = forwardedFor ? forwardedFor.split(",")[0].trim() : "127.0.0.1";

  try {
    const body = await req.json();
    const accepted = await contractService.accept(contractId, session.userId, body, clientIp);
    return ApiResponse.ok({
      ok: true,
      success: true,
      message: "Contrato aceito digitalmente com sucesso.",
      contract: accepted,
    });
  } catch (err: unknown) {
    return ApiResponse.error(err);
  }
});
