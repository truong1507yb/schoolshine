"use client";

import { quickActions } from "@/lib/utils";

type Props = {
  isSending: boolean;
  onSend: (prompt: string) => void;
};

export function QuickActions({ isSending, onSend }: Props) {
  return (
    <div className="quick-actions">
      {quickActions.map((action) => (
        <button
          key={action.label}
          type="button"
          className="quick-action-chip"
          disabled={isSending}
          onClick={() => onSend(action.prompt)}
        >
          {action.label}
        </button>
      ))}
    </div>
  );
}
