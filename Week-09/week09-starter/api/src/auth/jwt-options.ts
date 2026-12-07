import type { JwtModuleOptions } from '@nestjs/jwt';

const MIN_SECRET_LENGTH = 32;

export function jwtOptions(
  env: NodeJS.ProcessEnv = process.env,
): JwtModuleOptions {
  const secret = env.JWT_SECRET?.trim();

  if (!secret) {
    throw new Error('JWT_SECRET must be set in the environment.');
  }

  if (secret.length < MIN_SECRET_LENGTH) {
    throw new Error(
      `JWT_SECRET must be at least ${MIN_SECRET_LENGTH} characters long.`,
    );
  }

  return {
    secret,
    signOptions: { expiresIn: '1h' },
  };
}