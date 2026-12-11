import { Test } from '@nestjs/testing';
import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import argon2 from 'argon2';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuthService } from './auth.service.js';
import { createPrismaMock, type PrismaMock } from '../testing/prisma-mock.js';
import { aUser } from '../testing/fixtures.js';

describe('AuthService', () => {
  let service: AuthService;
  let prisma: PrismaMock;
  let passwordHash: string;
  // A fake JwtService: we test our code, not the jsonwebtoken library
  const jwt = { signAsync: vi.fn().mockResolvedValue('signed.token.here') };

  beforeAll(async () => {
    passwordHash = await argon2.hash('student-pass');
  });

  beforeEach(async () => {
    prisma = createPrismaMock();
    jwt.signAsync.mockClear();
    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prisma },
        { provide: JwtService, useValue: jwt },
      ],
    }).compile();
    service = moduleRef.get(AuthService);
  });

  it('can be created', () => {
    expect(service).toBeDefined();
  });

  // A4: register, login, and me tests
  describe('register', () => {
    it('stores a lower-case email and an argon2 hash, never the password', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      prisma.user.create.mockImplementation(async ({ data }) =>
        aUser({
          id: 5,
          email: data.email,
          name: data.name,
          role: 'STUDENT',
          passwordHash: data.passwordHash,
        }),
      );

      const result = await service.register({
        email: '  Dara@Example.EDU  ',
        password: 'student-pass',
        name: 'Dara',
      });

      const createArg = prisma.user.create.mock.calls[0][0];
      expect(createArg.data.email).toBe('  dara@example.edu  '.toLowerCase());
      expect(createArg.data.passwordHash).toMatch(/^\$argon2/);
      expect(createArg.data.passwordHash).not.toBe('student-pass');
      expect(await argon2.verify(createArg.data.passwordHash, 'student-pass')).toBe(
        true,
      );
      expect(result).not.toHaveProperty('passwordHash');
    });

    it('409 if the email is taken, in any letter case', async () => {
      prisma.user.findUnique.mockResolvedValue(
        aUser({ email: 'dara@example.edu' }),
      );

      await expect(
        service.register({
          email: 'DARA@EXAMPLE.EDU',
          password: 'student-pass',
          name: 'Dara',
        }),
      ).rejects.toThrow(ConflictException);
      expect(prisma.user.create).not.toHaveBeenCalled();
    });
  });

  describe('login', () => {
    it('signs a token with the user id as `sub`, and returns the user without the hash', async () => {
      const user = aUser({
        id: 3,
        email: 'dara@example.edu',
        role: 'STUDENT',
        passwordHash,
      });
      prisma.user.findUnique.mockResolvedValue(user);

      const result = await service.login({
        email: 'DARA@EXAMPLE.EDU',
        password: 'student-pass',
      });

      expect(jwt.signAsync).toHaveBeenCalledWith({
        sub: 3,
        email: 'dara@example.edu',
        role: 'STUDENT',
      });
      expect(result.accessToken).toBe('signed.token.here');
      expect(result.user).toEqual({
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        createdAt: user.createdAt,
      });
      expect(result.user).not.toHaveProperty('passwordHash');
    });

    it('the same 401 for a wrong password and for an unknown email', async () => {
      prisma.user.findUnique.mockResolvedValueOnce(
        aUser({ email: 'dara@example.edu', passwordHash }),
      );
      const wrongPassError = await service
        .login({ email: 'dara@example.edu', password: 'wrong-password' })
        .catch((err) => err);

      prisma.user.findUnique.mockResolvedValueOnce(null);
      const unknownEmailError = await service
        .login({ email: 'nobody@example.edu', password: 'student-pass' })
        .catch((err) => err);

      expect(wrongPassError).toBeInstanceOf(UnauthorizedException);
      expect(unknownEmailError).toBeInstanceOf(UnauthorizedException);
      expect(wrongPassError.message).toBe(unknownEmailError.message);
    });
  });

  describe('me', () => {
    it('returns the user without the hash', async () => {
      const user = aUser({ id: 3, passwordHash });
      prisma.user.findUnique.mockResolvedValue(user);

      const result = await service.me(3);

      expect(result).toEqual({
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        createdAt: user.createdAt,
      });
      expect(result).not.toHaveProperty('passwordHash');
    });

    it('401 if the account was deleted after the token was issued', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(service.me(3)).rejects.toThrow(UnauthorizedException);
    });
  });
});