import { DemandService } from "@/core/services/demand.service";
import { ProposalService } from "@/core/services/proposal.service";
import { ContractService } from "@/core/services/contract.service";
import { ReleaseMilestoneUseCase } from "@/core/use-cases/release-milestone.use-case";
import { DatabaseDemandRepository } from "@/infrastructure/repositories/in-memory/database-demand.repository";
import { DatabaseProposalRepository } from "@/infrastructure/repositories/in-memory/database-proposal.repository";
import { DatabaseEscrowRepository } from "@/infrastructure/repositories/in-memory/database-escrow.repository";
import { InMemoryContractRepository } from "@/infrastructure/repositories/in-memory/in-memory-contract.repository";
import { InMemoryInvoiceRepository } from "@/infrastructure/repositories/in-memory/in-memory-invoice.repository";
import { TransactionalOutboxAdapter } from "@/infrastructure/resilience/transactional-outbox.adapter";
import { userRegistry } from "@/lib/user-registry";
import { Database } from "@/lib/db";
import type { SessionPayload } from "@/lib/auth";
import type { User } from "@/core/domain/types";

/**
 * Composition Root centralizado para adaptadores e services do runtime Next.js.
 * Garante instancia unica de Outbox e repositorios conectados ao Database singleton.
 */
declare global {
  // eslint-disable-next-line no-var
  var __axiomOutboxRepo: TransactionalOutboxAdapter | undefined;
}

export const demandRepo = new DatabaseDemandRepository();
export const proposalRepo = new DatabaseProposalRepository();
export const escrowRepo = new DatabaseEscrowRepository();
export const contractRepo = new InMemoryContractRepository();
export const invoiceRepo = new InMemoryInvoiceRepository();
export const outboxRepo =
  globalThis.__axiomOutboxRepo ?? (globalThis.__axiomOutboxRepo = new TransactionalOutboxAdapter());

export const demandService = new DemandService(demandRepo);
export const proposalService = new ProposalService(proposalRepo, demandRepo, contractRepo, escrowRepo);
export const contractService = new ContractService(contractRepo);
export const releaseMilestoneUseCase = new ReleaseMilestoneUseCase(escrowRepo, contractRepo, outboxRepo);

/**
 * Resolve o usuario autenticado no servidor a partir do payload JWT verificado.
 * Zero Trust: nunca confia em dados de usuario vindos do request body.
 */
export async function resolveAuthenticatedUser(session: SessionPayload): Promise<User> {
  const registered = await userRegistry.findById(session.userId);
  if (registered) {
    return registered;
  }

  const state = Database.getState();
  if (session.userId === state.user.id) {
    return {
      ...state.user,
      specialty: state.user.specialty ?? "Arquiteto de Software & FinTech",
      pix_key: state.user.pix_key ?? "pix@7keys.dev",
    };
  }

  return {
    id: session.userId,
    email: session.email,
    name: session.name,
    role: session.role,
    billing_paused: false,
    current_score: 5.0,
    created_at: new Date().toISOString(),
  };
}
