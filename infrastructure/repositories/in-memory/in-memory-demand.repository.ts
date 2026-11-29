import { IDemandRepository } from "@/core/domain/ports/repositories/demand.repository.port";
import { Demand, DemandStatus } from "@/core/domain/types";

export class InMemoryDemandRepository implements IDemandRepository {
  private demands: Map<string, Demand> = new Map();

  public async listOpen(): Promise<Demand[]> {
    return Array.from(this.demands.values())
      .filter((d) => d.status === "OPEN")
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  public async listByCompany(companyId: string): Promise<Demand[]> {
    return Array.from(this.demands.values())
      .filter((d) => d.company_id === companyId)
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  public async findById(id: string): Promise<Demand | null> {
    const found = this.demands.get(id);
    return found ? { ...found } : null;
  }

  public async create(demand: Demand): Promise<Demand> {
    this.demands.set(demand.id, { ...demand });
    return { ...demand };
  }

  public async update(id: string, companyId: string, data: Partial<Demand>): Promise<Demand | null> {
    const existing = this.demands.get(id);
    if (!existing || existing.company_id !== companyId) return null;
    const updated: Demand = {
      ...existing,
      ...data,
      updated_at: new Date().toISOString(),
    };
    this.demands.set(id, updated);
    return { ...updated };
  }

  public async updateStatus(id: string, status: DemandStatus): Promise<boolean> {
    const existing = this.demands.get(id);
    if (!existing) return false;
    existing.status = status;
    existing.updated_at = new Date().toISOString();
    return true;
  }

  public async delete(id: string, companyId: string): Promise<boolean> {
    const existing = this.demands.get(id);
    if (!existing || existing.company_id !== companyId) return false;
    return this.demands.delete(id);
  }
}
