import Database from 'better-sqlite3';
import { Role, User, UserWithHash } from '../domain/types';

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
  constructor(private readonly db: Database.Database) {}

  create(user: NewUser): User {
    const result = this.db
      .prepare(
        'INSERT INTO users (name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)',
      )
      .run(user.name, user.email, user.passwordHash, user.role, user.createdAt);
    return { id: Number(result.lastInsertRowid), name: user.name, email: user.email, role: user.role };
  }

  findByEmail(email: string): UserWithHash | undefined {
    const row = this.db.prepare('SELECT * FROM users WHERE email = ?').get(email) as UserRow | undefined;
    return row && { ...toUser(row), passwordHash: row.password_hash };
  }

  findById(id: number): User | undefined {
    const row = this.db.prepare('SELECT * FROM users WHERE id = ?').get(id) as UserRow | undefined;
    return row && toUser(row);
  }
}

function toUser(row: UserRow): User {
  return { id: row.id, name: row.name, email: row.email, role: row.role };
}
