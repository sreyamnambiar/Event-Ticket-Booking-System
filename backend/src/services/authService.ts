import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Clock } from '../clock';
import { isUniqueViolation } from '../db/postgresErrors';
import { Role, User } from '../domain/types';
import { ConflictError, UnauthorizedError } from '../errors';
import { UserRepository } from '../repositories/userRepository';

export interface AuthSettings {
  jwtSecret: string;
  jwtExpiresIn: string;
}

export interface TokenPayload {
  sub: number;
  role: Role;
}

const BCRYPT_ROUNDS = 10;

export class AuthService {
  constructor(
    private readonly users: UserRepository,
    private readonly clock: Clock,
    private readonly settings: AuthSettings,
  ) {}

  async register(input: { name: string; email: string; password: string }): Promise<User> {
    const email = input.email.toLowerCase();
    if (await this.users.findByEmail(email)) {
      throw new ConflictError('EMAIL_TAKEN', 'An account with this email already exists');
    }
    const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
    // Public registration always creates a normal user; admins are seeded separately.
    try {
      return await this.users.create({
        name: input.name,
        email,
        passwordHash,
        role: 'user',
        createdAt: this.clock.now().toISOString(),
      });
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictError('EMAIL_TAKEN', 'An account with this email already exists');
      }
      throw error;
    }
  }

  async login(email: string, password: string): Promise<{ token: string; user: User }> {
    const found = await this.users.findByEmail(email.toLowerCase());
    // Same error for "no such user" and "wrong password" so emails can't be probed.
    const passwordOk = found ? await bcrypt.compare(password, found.passwordHash) : false;
    if (!found || !passwordOk) {
      throw new UnauthorizedError('Invalid email or password', 'INVALID_CREDENTIALS');
    }
    const { passwordHash: _omit, ...user } = found;
    return { token: this.signToken(user), user };
  }

  verifyToken(token: string): TokenPayload {
    try {
      const decoded = jwt.verify(token, this.settings.jwtSecret) as unknown as TokenPayload;
      return { sub: Number(decoded.sub), role: decoded.role };
    } catch {
      throw new UnauthorizedError('Invalid or expired token', 'INVALID_TOKEN');
    }
  }

  private signToken(user: User): string {
    return jwt.sign({ role: user.role }, this.settings.jwtSecret, {
      subject: String(user.id),
      expiresIn: this.settings.jwtExpiresIn as jwt.SignOptions['expiresIn'],
    });
  }
}
