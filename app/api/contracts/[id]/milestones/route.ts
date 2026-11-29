import { z } from "zod";
import { withAuth } from "@/app/api/_lib/withAuth";
import { contractRepo, escrowRepo } from "@/lib/repositories";
import { ApiResponse } from "@/lib/api-response";
import { MilestoneEscrow } from "@/core/domain/types";
import { ForbiddenError, NotFoundError } from "@/core/errors/app-error";

const createMilestoneSchema = z.object({
  title: z.string().min(3, "Titulo deve ter no minimo 3 caracteres"),
  amount: z.number().positive("Valor deve ser positivo"),
  deliverable_url: z.string().url("URL de entrega invalida").optional(),
});

/**
 * GET /api/contracts/[id]/milestones
 * Lista os marcos de entrega em custodia (Smart Escrow) para o contrato.
 */
export const GET = withAuth<{ id: string }>(async (_req, { session, params }) => {
  try {
    const contract = await contractRepo.findById(params.id, session.userId);
    if (!contract) {
      throw new NotFoundError("Contrato", params.id);
    }

    const milestones = await escrowRepo.listByContract(params.id);
    return ApiResponse.ok({ milestones });
  } catch (err) {
    return ApiResponse.error(err);
  }
});

/**
 * POST /api/contracts/[id]/milestones
 * Cria um novo marco contratual com custodia atrelada.
 */
export const POST = withAuth<{ id: string }>(async (req, { session, params }) => {
  try {
    const contract = await contractRepo.findById(params.id, session.userId);
    if (!contract) {
      throw new NotFoundError("Contrato", params.id);
    }
    if (contract.user_id !== session.userId && contract.company_id !== session.userId) {
      throw new ForbiddenError("Voce nao possui acesso a este contrato.");
    }

    const body = await req.json();
    const parsed = createMilestoneSchema.safeParse(body);
    if (!parsed.success) {
      return ApiResponse.error(parsed.error);
    }

    const newMilestone: MilestoneEscrow = {
      id: `ms_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      contract_id: params.id,
      freelancer_id: contract.user_id,
      company_id: contract.company_id,
      contract_title: contract.title,
      client_name: contract.client_name,
      title: parsed.data.title,
      amount: parsed.data.amount,
      status: "LOCKED",
      deliverable_url: parsed.data.deliverable_url,
    };

    const saved = await escrowRepo.create(newMilestone);
    return ApiResponse.ok({ milestone: saved }, 201);
  } catch (err) {
    return ApiResponse.error(err);
  }
});
