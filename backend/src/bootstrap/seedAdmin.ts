import bcrypt from 'bcryptjs';
import Database from 'better-sqlite3';
import { UserRepository } from '../repositories/userRepository';

/**
 * Makes sure an admin account exists. Safe to call on every start-up:
 * if the email is already registered nothing is changed.
 * (Registration through the API can only ever create normal users.)
 */
export function seedAdmin(db: Database.Database, email: string, password: string): void {
  const users = new UserRepository(db);
  if (users.findByEmail(email.toLowerCase())) return;

  users.create({
    name: 'Administrator',
    email: email.toLowerCase(),
    passwordHash: bcrypt.hashSync(password, 10),
    role: 'admin',
    createdAt: new Date().toISOString(),
  });
}
