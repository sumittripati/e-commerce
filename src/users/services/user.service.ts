import bcrypt from "bcrypt";
import * as userRepository from "../repositories/user.repository";
import type { CreateUserInput, User } from "../types/user.types";

export async function createUserService(data: CreateUserInput): Promise<User> {
  const passwordHash = data.password === undefined ? null : await bcrypt.hash(data.password, 12);
  return userRepository.createUserRepo(data.name.trim(), data.email.trim(), passwordHash);
}

export async function getUserService(): Promise<User[]> {
  return userRepository.getUserRepo();
}
