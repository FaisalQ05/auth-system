import { AuthProvider, Role } from "generated/prisma/enums";
import { Prisma } from "generated/prisma/client";
import { UserRepository } from "../repositories/user.repository";

interface createUserParams {
  email: string;
  passwordHash?: string;
  name?: string;
  role: Role;
  provider: AuthProvider;
  providerId?: string;
}

export class UserService {
  constructor(private readonly userRepository: UserRepository) {}

  async createUser(
    params: createUserParams,
    context?: Prisma.TransactionClient
  ) {
    return this.userRepository.create(params, context);
  }

  async getUsers() {
    return this.userRepository.getUsers();
  }

  async findByEmail(email: string, context?: Prisma.TransactionClient) {
    console.log("... findByEmail");
    try {
      return this.userRepository.findByEmail(email, context);
    } catch (e) {
      console.log({ e });
      return null;
    }
  }

  async findByUserId(id: string, context?: Prisma.TransactionClient) {
    return this.userRepository.findById(id, context);
  }
}
