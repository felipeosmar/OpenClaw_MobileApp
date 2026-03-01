import { NODE_COMMANDS } from '../config/constants';

export type CommandHandler = (
  params: Record<string, unknown>,
) => Promise<unknown>;

export class CommandRouter {
  private handlers = new Map<string, CommandHandler>();

  register(command: string, handler: CommandHandler): void {
    this.handlers.set(command, handler);
  }

  async dispatch(
    command: string,
    params: Record<string, unknown>,
  ): Promise<
    | { ok: true; payload: unknown }
    | { ok: false; error: { code: string; message: string } }
  > {
    const handler = this.handlers.get(command);
    if (!handler) {
      return {
        ok: false,
        error: { code: 'UNKNOWN_COMMAND', message: `Unknown command: ${command}` },
      };
    }
    try {
      const payload = await handler(params);
      return { ok: true, payload };
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      return {
        ok: false,
        error: { code: 'HANDLER_ERROR', message: msg },
      };
    }
  }
}

function notImplemented(command: string): CommandHandler {
  return async () => {
    throw new Error(`NOT_IMPLEMENTED: ${command}`);
  };
}

// Create singleton with all commands registered as stubs
export const commandRouter = new CommandRouter();

for (const cmd of NODE_COMMANDS) {
  commandRouter.register(cmd, notImplemented(cmd));
}
