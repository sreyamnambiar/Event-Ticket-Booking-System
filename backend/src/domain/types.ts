export type Role = 'user' | 'admin';

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
}

export interface UserWithHash extends User {
  passwordHash: string;
}
