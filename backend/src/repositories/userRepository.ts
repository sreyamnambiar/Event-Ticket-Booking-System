import { Pool } from 'pg';
import { Role, User, UserWithHash } from '../domain/types';
import { QueryExecutor } from '../db/transaction';

interface UserRow {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  role: Role;
}

export interface NewUser {
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
  createdAt: string;
}

export class UserRepository {
  constructor(private readonly db: Pool) {}

  async create(user: NewUser, executor: QueryExecutor = this.db): Promise<User> {
    const result = await executor.query<{ id: number }>(
      'INSERT INTO users (name, email, password_hash, role, created_at) VALUES ($1, $2, $3, $4, $5) RETURNING id',
      [user.name, user.email, user.passwordHash, user.role, user.createdAt],
    );
    return { id: result.rows[0].id, name: user.name, email: user.email, role: user.role };
  }

  async findByEmail(email: string, executor: QueryExecutor = this.db): Promise<UserWithHash | undefined> {
    const result = await executor.query<UserRow>('SELECT * FROM users WHERE LOWER(email) = LOWER($1)', [email]);
    const row = result.rows[0];
    return row && { ...toUser(row), passwordHash: row.password_hash };
  }

  async findById(id: number, executor: QueryExecutor = this.db): Promise<User | undefined> {
    const result = await executor.query<UserRow>('SELECT * FROM users WHERE id = $1', [id]);
    const row = result.rows[0];
    return row && toUser(row);
  }
}

function toUser(row: UserRow): User {
  return { id: row.id, name: row.name, email: row.email, role: row.role };
}
