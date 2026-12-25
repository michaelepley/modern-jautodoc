/**
 * Pure logic for the walking-skeleton ping round trip.
 *
 * <p>Kept free of the {@code vscode} API so it is unit-testable with
 * plain node (node:test) — see src/test/ping.test.ts.</p>
 */

/** Command exposed by the jdt.ls extension bundle via delegateCommandHandler. */
export const SERVER_PING_COMMAND = 'jautodoc.ping';

/** vscode-java's dispatcher command that forwards to the language server. */
export const EXECUTE_WORKSPACE_COMMAND = 'java.execute.workspaceCommand';

/** Extension command contributed to the palette. */
export const PALETTE_PING_COMMAND = 'modern-jautodoc.ping';

/** Minimal shape of vscode.commands.executeCommand, for dependency injection in tests. */
export type ExecuteCommand = (command: string, ...args: unknown[]) => PromiseLike<unknown>;

/** Sends the ping through vscode-java's workspace-command dispatcher. */
export async function ping(execute: ExecuteCommand): Promise<string | undefined> {
  const reply = await execute(EXECUTE_WORKSPACE_COMMAND, SERVER_PING_COMMAND);
  return typeof reply === 'string' ? reply : undefined;
}

/** Message shown when the round trip succeeds. */
export function pingReplyMessage(reply: string | undefined): string {
  return reply
    ? `Modern JAutodoc: ${reply}`
    : 'Modern JAutodoc: the server returned no response';
}

/** Message shown when the round trip fails. */
export function pingFailureMessage(error: unknown): string {
  const detail = error instanceof Error ? error.message : String(error);
  return `Modern JAutodoc ping failed: ${detail} — is redhat.java running with the JAutodoc bundle loaded?`;
}
