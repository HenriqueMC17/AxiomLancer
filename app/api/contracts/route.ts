import { withAuth, withRole } from "@/app/api/_lib/withAuth";
import { contractService } from "@/lib/repositories";
import { ApiResponse } from "@/lib/api-response";

/**
 * GET /api/contracts
 * - CONTRATANTE: lista contratos onde a empresa e a parte contratante.
 * - FREELANCER: lista contratos do freelancer autenticado.
 */
export const GET = withAuth(async (_req, { session }) => {
  try {
    const contracts =
      session.role === "CONTRATANTE"
        ? await contractService.listByCompany(session.userId)
        : await contractService.listByUser(session.userId);
    return ApiResponse.ok({ contracts });
  } catch (err: unknown) {
    return ApiResponse.error(err);
  }
});

/**
 * POST /api/contracts
 * Emite novo contrato de prestacao de servicos com calculo decimal.js (perfil Freelancer).
 */
export const POST = withRole(["FREELANCER"], async (req, { session }) => {
  try {
    const body = await req.json();
    const created = await contractService.create(session.userId, body);
    return ApiResponse.ok({ contract: created }, 201);
  } catch (err: unknown) {
    return ApiResponse.error(err);
  }
});
