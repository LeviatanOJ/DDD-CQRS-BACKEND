import * as bcrypt from 'bcrypt';

export class PasswordHash {
  private constructor(public readonly value: string) {}

  static async fromPlain(plain: string): Promise<PasswordHash> {
    if (!plain || plain.length < 6)
      throw new Error('contraseña_demasiado_corta');
    const saltRounds = 10;
    const hash = await bcrypt.hash(plain, saltRounds);
    return new PasswordHash(hash);
  }
}
