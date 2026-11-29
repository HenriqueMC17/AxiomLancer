import { IProposalRepository } from "@/core/domain/ports/repositories/proposal.repository.port";
import { Proposal, ProposalStatus } from "@/core/domain/types";

export class InMemoryProposalRepository implements IProposalRepository {
  private proposals: Map<string, Proposal> = new Map();

  public async listByDemand(demandId: string, companyId: string): Promise<Proposal[]> {
    return Array.from(this.proposals.values())
      .filter((p) => p.demand_id === demandId && p.company_id === companyId)
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  public async listByFreelancer(freelancerId: string): Promise<Proposal[]> {
    return Array.from(this.proposals.values())
      .filter((p) => p.freelancer_id === freelancerId)
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  public async findById(id: string): Promise<Proposal | null> {
    const found = this.proposals.get(id);
    return found ? { ...found } : null;
  }

  public async findByDemandAndFreelancer(
    demandId: string,
    freelancerId: string
  ): Promise<Proposal | null> {
    for (const p of this.proposals.values()) {
      if (p.demand_id === demandId && p.freelancer_id === freelancerId) {
        return { ...p };
      }
    }
    return null;
  }

  public async create(proposal: Proposal): Promise<Proposal> {
    this.proposals.set(proposal.id, { ...proposal });
    return { ...proposal };
  }

  public async updateStatus(id: string, status: ProposalStatus): Promise<Proposal | null> {
    const existing = this.proposals.get(id);
    if (!existing) return null;
    const updated: Proposal = {
      ...existing,
      status,
      updated_at: new Date().toISOString(),
    };
    this.proposals.set(id, updated);
    return { ...updated };
  }

  public async rejectOthersForDemand(demandId: string, acceptedProposalId: string): Promise<void> {
    for (const p of this.proposals.values()) {
      if (p.demand_id === demandId && p.id !== acceptedProposalId && p.status === "PENDING") {
        p.status = "REJECTED";
        p.updated_at = new Date().toISOString();
      }
    }
  }
}
