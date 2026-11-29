import { withAuth, withRole } from "@/app/api/_lib/withAuth";
import { proposalRepo, proposalService, resolveAuthenticatedUser } from "@/lib/repositories";
import { ApiResponse } from "@/lib/api-response";

/**
 * GET /api/proposals
 * - FREELANCER: lista propostas enviadas pelo proprio freelancer.
 * - CONTRATANTE: lista propostas recebidas para todas as demandas da empresa (evita N+1).
 */
export const GET = withAuth(async (_req, { session }) => {
  try {
    if (session.role === "CONTRATANTE") {
      const proposals = await proposalRepo.listByCompany(session.userId);
      return ApiResponse.ok({ proposals });
    }
    const proposals = await proposalService.listByFreelancer(session.userId);
    return ApiResponse.ok({ proposals });
  } catch (err) {
    return ApiResponse.error(err);
  }
});

/**
 * POST /api/proposals
 * Submete proposta tecnica e financeira para uma demanda aberta (restrito a FREELANCER).
 */
export const POST = withRole(["FREELANCER"], async (req, { session }) => {
  try {
    const body = await req.json();
    const freelancer = await resolveAuthenticatedUser(session);
    const proposal = await proposalService.submit(freelancer, body);
    return ApiResponse.ok({ proposal }, 201);
  } catch (err) {
    return ApiResponse.error(err);
  }
});
