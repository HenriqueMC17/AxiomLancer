import { IProposalRepository } from "@/core/domain/ports/repositories/proposal.repository.port";
import { Proposal, ProposalStatus } from "@/core/domain/types";
import { Database } from "@/lib/db";

/**
 * Adaptador Hexagonal de IProposalRepository sobre o Database singleton.
 */
export class DatabaseProposalRepository implements IProposalRepository {
  public async listByDemand(demandId: string, companyId: string): Promise<Proposal[]> {
    return Database.getState()
      .proposals.filter((p) => p.demand_id === demandId && p.company_id === companyId)
      .map((p) => ({ ...p }))
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  public async listByCompany(companyId: string): Promise<Proposal[]> {
    return Database.getState()
      .proposals.filter((p) => p.company_id === companyId)
      .map((p) => ({ ...p }))
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  public async listByFreelancer(freelancerId: string): Promise<Proposal[]> {
    return Database.getState()
      .proposals.filter((p) => p.freelancer_id === freelancerId)
      .map((p) => ({ ...p }))
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  public async findById(id: string): Promise<Proposal | null> {
    const found = Database.getState().proposals.find((p) => p.id === id);
    return found ? { ...found } : null;
  }

  public async findByDemandAndFreelancer(
    demandId: string,
    freelancerId: string
  ): Promise<Proposal | null> {
    const found = Database.getState().proposals.find(
      (p) => p.demand_id === demandId && p.freelancer_id === freelancerId
    );
    return found ? { ...found } : null;
  }

  public async create(proposal: Proposal): Promise<Proposal> {
    Database.getState().proposals.unshift({ ...proposal });
    return { ...proposal };
  }

  public async updateStatus(id: string, status: ProposalStatus): Promise<Proposal | null> {
    const proposals = Database.getState().proposals;
    const idx = proposals.findIndex((p) => p.id === id);
    if (idx === -1) return null;
    proposals[idx] = {
      ...proposals[idx],
      status,
      updated_at: new Date().toISOString(),
    };
    return { ...proposals[idx] };
  }

  public async rejectOthersForDemand(demandId: string, acceptedProposalId: string): Promise<void> {
    const now = new Date().toISOString();
    for (const p of Database.getState().proposals) {
      if (p.demand_id === demandId && p.id !== acceptedProposalId && p.status === "PENDING") {
        p.status = "REJECTED";
        p.updated_at = now;
      }
    }
  }
}
