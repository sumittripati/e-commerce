export interface User {
    id: string;
    name: string;
    email: string;
    created_at: Date;
}

export type CreateUserInput = Pick<User, "name" | "email"> & { password?: string };

export type UpdateUserInput = Partial<CreateUserInput>;
