package dev.jautodoc.jdtls.internal;

import java.util.List;

import org.eclipse.core.runtime.IProgressMonitor;
import org.eclipse.jdt.ls.core.internal.IDelegateCommandHandler;

/**
 * Walking-skeleton handler proving the command round trip
 * client &rarr; jdt.ls {@code workspace/executeCommand} &rarr; this bundle.
 *
 * <p>Real JAutodoc commands (ticket #3 onward) replace this handler.</p>
 */
public final class PingCommandHandler implements IDelegateCommandHandler {

    /** Command id the client sends through {@code workspace/executeCommand}. */
    public static final String COMMAND_ID = "jautodoc.ping";

    /** Reply proving the round trip. */
    public static final String REPLY = "pong";

    @Override
    public Object executeCommand(String commandId, List<Object> arguments, IProgressMonitor progress) throws Exception {
        if (COMMAND_ID.equals(commandId)) {
            return REPLY;
        }
        throw new UnsupportedOperationException(String.format("Unsupported command '%s'!", commandId));
    }
}
