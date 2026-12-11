import {type ArchitectureProject} from '@draftr/core';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Send,
  Sparkles,
} from 'lucide-react';
import React, {useState} from 'react';

import {
  formatClipboardPrompt,
  resolveBridgePort,
  sendHandoffToLocalBridge,
} from '../../lib/agent/handoff';
import {copyTextToClipboard} from '../../lib/utils';
import {ModalShell} from '../shared/ModalShell';

export interface AgentHandoffModalProps {
  project: ArchitectureProject;
  isOpen: boolean;
  onClose: () => void;
}

/**
 * Displays the formatted XML architecture prompt and sends the specification to
 * any local coding agent bridge listening on `http://localhost:<port>/api/agent/handoff`.
 */
export const AgentHandoffModal: React.FC<AgentHandoffModalProps> = ({
  project,
  isOpen,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);
  const [sending, setSending] = useState(false);
  const [bridgeResult, setBridgeResult] = useState<{
    success: boolean;
    message: string;
  } | null>(null);

  const port =
    typeof window !== 'undefined'
      ? resolveBridgePort(window.location.search)
      : '4318';
  const bridgeEndpoint = `http://localhost:${port}/api/agent/handoff`;

  if (!isOpen) return null;

  const promptContent = formatClipboardPrompt(project);

  const handleCopy = async () => {
    if (await copyTextToClipboard(promptContent)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleSendToBridge = async () => {
    setSending(true);
    setBridgeResult(null);
    try {
      const res = await sendHandoffToLocalBridge(project, bridgeEndpoint);
      setBridgeResult(res);
    } catch (e) {
      setBridgeResult({
        success: false,
        message: e instanceof Error ? e.message : 'Unknown bridge error',
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <ModalShell
      isOpen={isOpen}
      title="Send Specification to Agent"
      icon={<Sparkles className="h-4 w-4 text-primary" />}
      onClose={onClose}
    >
      <div className="px-5 py-2.5 bg-primary/10 border-b border-primary/20 text-xs text-primary flex items-center gap-2">
        <Sparkles className="h-3.5 w-3.5 shrink-0" />
        <span>
          Transfers class definitions, method call routing, and UI hierarchies
          to your coding agent.
        </span>
      </div>

      {bridgeResult && (
        <div
          className={`px-5 py-2 border-b text-xs flex items-center gap-2 ${
            bridgeResult.success
              ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400'
              : 'bg-rose-500/10 border-rose-500/20 text-rose-600 dark:text-rose-400'
          }`}
        >
          {bridgeResult.success ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{bridgeResult.message}</span>
        </div>
      )}

      <div className="flex-1 p-5 overflow-y-auto">
        <div className="text-[11px] font-semibold text-muted-foreground uppercase mb-2">
          Formatted Agent Prompt Payload
        </div>
        <pre className="rounded-lg border border-border bg-muted/30 p-4 font-mono text-xs text-foreground overflow-x-auto whitespace-pre leading-relaxed select-all max-h-80">
          {promptContent}
        </pre>
      </div>

      <div className="flex items-center justify-between border-t border-border px-5 py-3 bg-muted/20">
        <span className="text-xs text-muted-foreground">
          Local endpoint: <code>:{port}/api/agent/handoff</code>
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border border-border bg-card hover:bg-accent text-foreground transition-colors"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-500" />
                <span>Copied to Clipboard</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Copy Prompt</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleSendToBridge}
            disabled={sending}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-primary text-primary-foreground hover:bg-primary/90 transition-colors shadow-sm disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" />
            <span>{sending ? 'Sending...' : 'Send to Agent Bridge'}</span>
          </button>
        </div>
      </div>
    </ModalShell>
  );
};
