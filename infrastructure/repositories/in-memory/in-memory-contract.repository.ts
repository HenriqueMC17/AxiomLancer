import { IContractRepository } from "@/core/domain/ports/repositories/contract.repository.port";
import { Contract } from "@/core/domain/types";
import { Database } from "@/lib/db";

export class InMemoryContractRepository implements IContractRepository {
  public async listByUser(userId: string): Promise<Contract[]> {
    return Database.listContracts(userId);
  }

  public async listByCompany(companyId: string): Promise<Contract[]> {
    return Database.getState().contracts.filter((c) => c.company_id === companyId);
  }

  public async findById(id: string, userId: string): Promise<Contract | null> {
    const found = Database.findContract(id, userId);
    if (found) return found;
    const companyContract = Database.getState().contracts.find(
      (c) => c.id === id && c.company_id === userId
    );
    return companyContract ? { ...companyContract } : null;
  }

  public async findByIdGlobal(id: string): Promise<Contract | null> {
    const found = Database.getState().contracts.find((c) => c.id === id);
    return found ? { ...found } : null;
  }

  public async create(contract: Contract): Promise<Contract> {
    return Database.createContract(contract);
  }

  public async update(id: string, userId: string, data: Partial<Contract>): Promise<Contract | null> {
    return Database.updateContract(id, userId, data);
  }

  public async delete(id: string, userId: string): Promise<boolean> {
    return Database.deleteContract(id, userId);
  }

  public async countCompletedByClient(userId: string, clientId: string): Promise<number> {
    return Database.countCompletedContractsByClient(userId, clientId);
  }

  public async getFirstContractDate(userId: string, clientId: string): Promise<string | null> {
    return Database.getClientFirstContractDate(userId, clientId);
  }
}
