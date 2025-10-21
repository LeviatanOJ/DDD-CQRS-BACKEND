export class Email {
  private constructor(public readonly value: string) {}

  static create(raw: string): Email {
    const normalized = (raw || '').trim().toLowerCase();
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!re.test(normalized)) throw new Error('formato_de_email_invalido');
    return new Email(normalized);
  }
}
