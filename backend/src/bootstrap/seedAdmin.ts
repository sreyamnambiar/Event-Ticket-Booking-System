import bcrypt from 'bcryptjs';
import { Pool } from 'pg';
import { UserRepository } from '../repositories/userRepository';

/**
 * Makes sure an admin account exists. Safe to call on every start-up:
 * if the email is already registered nothing is changed.
 * (Registration through the API can only ever create normal users.)
 */
export async function seedAdmin(db: Pool, email: string, password: string): Promise<void> {
  const users = new UserRepository(db);
  if (await users.findByEmail(email.toLowerCase())) return;

  await users.create({
    name: 'Administrator',
    email: email.toLowerCase(),
    passwordHash: await bcrypt.hash(password, 10),
    role: 'admin',
    createdAt: new Date().toISOString(),
  });
}
