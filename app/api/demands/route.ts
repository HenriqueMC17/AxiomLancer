import { withAuth, withRole } from "@/app/api/_lib/withAuth";
import { demandService, resolveAuthenticatedUser } from "@/lib/repositories";
import { ApiResponse } from "@/lib/api-response";

/**
 * GET /api/demands
 * - FREELANCER (ou ?scope=open): lista demandas abertas no marketplace.
 * - CONTRATANTE: lista demandas publicadas pela propria empresa (Zero Trust / BOLA-safe).
 */
export const GET = withAuth(async (req, { session }) => {
  try {
    const scope = new URL(req.url).searchParams.get("scope");

    if (scope === "open" || session.role === "FREELANCER") {
      const demands = await demandService.listOpen();
      return ApiResponse.ok({ demands });
    }

    const demands = await demandService.listByCompany(session.userId);
    return ApiResponse.ok({ demands });
  } catch (err) {
    return ApiResponse.error(err);
  }
});

/**
 * POST /api/demands
 * Publica nova demanda tecnica (restrito ao perfil CONTRATANTE).
 */
export const POST = withRole(["CONTRATANTE"], async (req, { session }) => {
  try {
    const body = await req.json();
    const user = await resolveAuthenticatedUser(session);
    const companyName = user.company_name || session.companyName || user.name;

    const demand = await demandService.create(session.userId, companyName, body);
    return ApiResponse.ok({ demand }, 201);
  } catch (err) {
    return ApiResponse.error(err);
  }
});
