import { strict as assert } from 'node:assert';
import { describe, it } from 'node:test';
import {
  EXECUTE_WORKSPACE_COMMAND,
  PALETTE_PING_COMMAND,
  SERVER_PING_COMMAND,
  ping,
  pingFailureMessage,
  pingReplyMessage,
} from '../ping';

describe('ping command wiring', () => {
  it('forwards the server command through the vscode-java dispatcher', async () => {
    let recorded: { command: string; args: unknown[] } | undefined;
    const execute = async (command: string, ...args: unknown[]) => {
      recorded = { command, args };
      return 'pong';
    };

    const reply = await ping(execute);

    assert.equal(reply, 'pong');
    assert.deepEqual(recorded, {
      command: EXECUTE_WORKSPACE_COMMAND,
      args: [SERVER_PING_COMMAND],
    });
  });

  it('maps a non-string server reply to undefined', async () => {
    const execute = async () => 42;
    const reply = await ping(execute);
    assert.equal(reply, undefined);
  });

  it('lets a dispatcher failure propagate to the command handler', async () => {
    const execute = async () => {
      throw new Error('No delegateCommandHandler for jautodoc.ping');
    };
    await assert.rejects(() => ping(execute), /No delegateCommandHandler/);
  });
});

describe('ping messages', () => {
  it('shows the server reply', () => {
    assert.equal(pingReplyMessage('pong'), 'Modern JAutodoc: pong');
  });

  it('covers an empty reply', () => {
    assert.match(pingReplyMessage(undefined), /no response/);
    assert.match(pingReplyMessage(''), /no response/);
  });

  it('includes the cause and a hint in failure messages', () => {
    const message = pingFailureMessage(new Error('boom'));
    assert.match(message, /boom/);
    assert.match(message, /redhat\.java/);
    assert.match(pingFailureMessage('kaboom'), /kaboom/);
  });
});

describe('command ids', () => {
  it('keeps palette and server ids distinct', () => {
    assert.equal(PALETTE_PING_COMMAND, 'modern-jautodoc.ping');
    assert.equal(SERVER_PING_COMMAND, 'jautodoc.ping');
    assert.notEqual(PALETTE_PING_COMMAND, SERVER_PING_COMMAND);
  });
});
