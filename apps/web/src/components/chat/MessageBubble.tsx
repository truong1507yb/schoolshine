"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { formatTime } from "@/lib/utils";
import type { ChatMessage } from "@/types";
import { QuizView, tryParseQuiz } from "./QuizView";

type Props = {
  message: ChatMessage;
  currentUserName: string;
  isWaitingFirstChunk: boolean;
  /** True while this is the last message and the AI is still generating */
  isLastStreaming: boolean;
};

export function MessageBubble({ message, currentUserName, isWaitingFirstChunk, isLastStreaming }: Props) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const isQuiz = message.role === "assistant" && message.intent === "quiz";
  // Don't attempt to parse quiz JSON while the stream is still in progress —
  // the partial JSON would be invalid or misleading.
  const quizData = isQuiz && message.content && !isLastStreaming
    ? tryParseQuiz(message.content)
    : null;

  const showTypingDots = message.role === "assistant" && isWaitingFirstChunk;
  // Hide raw streaming JSON for quiz intent — show typing dots instead
  const hidePartialContent = isQuiz && isLastStreaming && !isWaitingFirstChunk;

  const handleCopy = (text: string, id: string) => {
    void navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div
      style={{
        display: "flex",
        gap: "12px",
        width: "100%",
        justifyContent: message.role === "assistant" ? "flex-start" : "flex-end",
        alignItems: "flex-start",
        margin: "6px 0",
      }}
    >
      {message.role === "assistant" && (
        <div
          className="message-avatar"
          style={{
            width: "34px",
            height: "34px",
            borderRadius: "50%",
            background: "var(--accent-subtle)",
            color: "var(--accent)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: "1.1rem",
            fontWeight: "bold",
            flexShrink: 0,
            border: "1px solid var(--border)",
            boxShadow: "var(--shadow-sm)",
          }}
        >
          ✦
        </div>
      )}
      <motion.div
        className={`msg ${message.role === "assistant" ? "msg--ai" : "msg--user"}`}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        style={{ maxWidth: "80%" }}
      >
        <div className="msg-header">
          <span className="msg-sender">
            {message.role === "assistant" ? "SchoolShine AI" : currentUserName}
          </span>
          <span className="msg-time">{formatTime(message.created_at)}</span>
          {message.intent && message.role === "assistant" ? (
            <span className="msg-intent">{message.intent.replace("_", " ")}</span>
          ) : null}
        </div>

        {showTypingDots || hidePartialContent ? (
          <div className="typing-dots"><span /><span /><span /></div>
        ) : quizData ? (
          <QuizView data={quizData} />
        ) : message.role === "assistant" ? (
          <div className="msg-body msg-body--md">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                code({ node, className, children, ...props }) {
                  const match = /language-(\w+)/.exec(className || "");
                  const codeString = String(children).replace(/\n$/, "");
                  const id = Math.random().toString(36).substring(2, 9);
                  const isInline = !match;
                  
                  if (isInline) {
                    return (
                      <code className={className} {...props}>
                        {children}
                      </code>
                    );
                  }
                  
                  return (
                    <div className="message-code-block">
                      <div className="code-block-header">
                        <span>{match[1].toUpperCase()}</span>
                        <button
                          type="button"
                          onClick={() => handleCopy(codeString, id)}
                        >
                          {copiedId === id ? "Đã chép" : "Chép mã"}
                        </button>
                      </div>
                      <pre>
                        <code className={className} {...props}>
                          {children}
                        </code>
                      </pre>
                    </div>
                  );
                },
              }}
            >
              {message.content}
            </ReactMarkdown>
          </div>
        ) : (
          <div className="msg-body">{message.content}</div>
        )}
      </motion.div>
      {message.role === "user" && (
        <div
          className="message-avatar"
          style={{
            width: "34px",
            height: "34px",
            borderRadius: "50%",
            background: "var(--border-strong)",
            color: "var(--ink-secondary)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: "0.85rem",
            fontWeight: "600",
            flexShrink: 0,
            border: "1px solid var(--border)",
            boxShadow: "var(--shadow-sm)",
          }}
        >
          {currentUserName.charAt(0).toUpperCase()}
        </div>
      )}
    </div>
  );
}
