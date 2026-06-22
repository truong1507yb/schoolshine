"use client";

import type { RefObject } from "react";

import { MessageBubble } from "./MessageBubble";
import type { ChatMessage, User } from "@/types";

type Props = {
  messages: ChatMessage[];
  currentUser: User;
  isWaitingFirstChunk: boolean;
  isSending: boolean;
  transcriptRef: RefObject<HTMLDivElement | null>;
};

export function Transcript({ messages, currentUser, isWaitingFirstChunk, isSending, transcriptRef }: Props) {
  return (
    <div className="transcript" ref={transcriptRef}>
      {messages.length === 0 ? (
        <div className="transcript-empty">
          <span className="brand-logo transcript-logo">✦</span>
          <p>Xin chào, {currentUser.name}!</p>
          <span>Hỏi bất cứ điều gì, hoặc thử các gợi ý nhanh phía trên.</span>
        </div>
      ) : null}

      {messages.map((message, i) => {
        const isLast = i === messages.length - 1;
        return (
          <MessageBubble
            key={message.id}
            message={message}
            currentUserName={currentUser.name}
            isWaitingFirstChunk={isWaitingFirstChunk && isLast}
            isLastStreaming={isSending && isLast}
          />
        );
      })}
    </div>
  );
}
