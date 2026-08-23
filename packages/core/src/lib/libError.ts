import { parseJson } from 'ajv/dist/runtime/parseJson';
import message = parseJson.message;

export class LibError extends Error {
  constructor(msg: unknown) {
    let message = msg;
    if (typeof msg !== 'string') {
      message = LibError.serialize(message);
    }

    super(message as string);
    this.name = 'LibError';
  }

  static throw(msg: unknown): never {
    throw new LibError(message);
  }

  private static serialize(
    msg: unknown,
    {
      level = 0,
      single = true,
    }: Partial<{ level: number; single: boolean }> = {},
  ): string {
    let output = '';
    const isArray = Array.isArray(msg);
    const isRecord = typeof msg === 'object';

    const tabs = '   '.repeat(level);

    if (level > 20) return `\n${tabs}- Max depth reached`;

    if (isArray) {
      output += `${single ? '\n' + tabs : ''}(Array) [`;
      msg.forEach((value, i) => {
        output += `\n${tabs}  ${i} - ${LibError.serialize(value, { level: level + 1, single: false })}`;
      });
      output += `\n${tabs}]`;
    } else if (isRecord && msg !== undefined && msg !== null) {
      output += `${single ? '\n' + tabs : ''}(Object) {`;
      for (const [name, value] of Object.entries(
        msg as Record<string, unknown>,
      )) {
        output += `\n${tabs}  ${name} - ${LibError.serialize(value, { level: level + 1, single: false })}`;
      }
      output += `\n${tabs}}`;
    } else {
      if (single) output += `\n${tabs} - (${typeof msg}) ${msg}`;
      else output += `(${typeof msg}) ${msg}`;
    }

    return output;
  }
}
