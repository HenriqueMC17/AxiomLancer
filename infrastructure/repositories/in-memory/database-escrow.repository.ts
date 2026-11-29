import { IEscrowRepository } from "@/core/domain/ports/repositories/escrow.repository.port";
import { MilestoneEscrow } from "@/core/domain/types";
import { Database } from "@/lib/db";

/**
 * Adaptador Hexagonal de IEscrowRepository sobre o Database singleton.
 * Mantem milestones sincronizados entre Contratos, Smart Escrows e Liberacao de Fundos.
 */
export class DatabaseEscrowRepository implements IEscrowRepository {
  public async listByContract(contractId: string): Promise<MilestoneEscrow[]> {
    return Database.listMilestones(contractId).map((m) => ({ ...m }));
  }

  public async listByParticipant(userId: string): Promise<MilestoneEscrow[]> {
    const state = Database.getState();
    const userContractIds = new Set(
      state.contracts
        .filter((c) => c.user_id === userId || c.company_id === userId)
        .map((c) => c.id)
    );

    return state.milestones
      .filter(
        (m) =>
          m.freelancer_id === userId ||
          m.company_id === userId ||
          userContractIds.has(m.contract_id)
      )
      .map((m) => {
        const contract = state.contracts.find((c) => c.id === m.contract_id);
        return {
          ...m,
          contract_title: m.contract_title ?? contract?.title,
          client_name: m.client_name ?? contract?.client_name,
        };
      });
  }

  public async listAll(): Promise<MilestoneEscrow[]> {
    return Database.listMilestones().map((m) => ({ ...m }));
  }

  public async findById(id: string): Promise<MilestoneEscrow | null> {
    return Database.findMilestone(id);
  }

  public async create(milestone: MilestoneEscrow): Promise<MilestoneEscrow> {
    return Database.createMilestone(milestone);
  }

  public async update(id: string, data: Partial<MilestoneEscrow>): Promise<MilestoneEscrow | null> {
    return Database.updateMilestone(id, data);
  }
}
