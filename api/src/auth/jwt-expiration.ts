function parseExpiresInToSeconds(expiresIn: string): number {
  const match = /^(\d+)d$/.exec(expiresIn);
  if (!match) {
    throw new Error(`Formato de JWT_EXPIRES_IN não suportado: ${expiresIn}`);
  }
  return Number(match[1]) * 24 * 60 * 60;
}

export function jwtExpiresInSeconds(): number {
  return parseExpiresInToSeconds(process.env.JWT_EXPIRES_IN ?? '7d');
}
