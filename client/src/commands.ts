import * as vscode from 'vscode';
import { PALETTE_PING_COMMAND, ping, pingFailureMessage, pingReplyMessage } from './ping';

/** Registers all extension commands on the given context. */
export function registerCommands(context: vscode.ExtensionContext): void {
  context.subscriptions.push(
    vscode.commands.registerCommand(PALETTE_PING_COMMAND, async () => {
      try {
        const reply = await ping(vscode.commands.executeCommand);
        void vscode.window.showInformationMessage(pingReplyMessage(reply));
      } catch (error) {
        void vscode.window.showErrorMessage(pingFailureMessage(error));
      }
    }),
  );
}
