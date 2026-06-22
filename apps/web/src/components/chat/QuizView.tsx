"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { QuizCard, QuizData } from "@/types";

type Props = {
  data: QuizData;
};

function FlashCard({ card, index, total }: { card: QuizCard; index: number; total: number }) {
  const [selected, setSelected] = useState<string | null>(null);
  const answered = selected !== null;
  const correct = selected === card.answer;

  return (
    <div className="quiz-card">
      <div className="quiz-card-header">
        <span className="quiz-card-counter">Câu hỏi {index + 1} / {total}</span>
      </div>
      <p className="quiz-card-question">{card.question}</p>
      <ul className="quiz-options">
        {card.options.map((opt) => {
          let cls = "quiz-option";
          let statusIcon = null;
          if (answered) {
            if (opt === card.answer) {
              cls += " quiz-option--correct";
              statusIcon = <span className="quiz-option-status-icon" style={{ color: "#10b981" }}>✓</span>;
            } else if (opt === selected) {
              cls += " quiz-option--incorrect";
              statusIcon = <span className="quiz-option-status-icon" style={{ color: "#ef4444" }}>✗</span>;
            }
          }
          return (
            <li key={opt} style={{ listStyle: "none" }}>
              <button
                className={cls}
                disabled={answered}
                onClick={() => setSelected(opt)}
                style={{ display: "flex", width: "100%", justifyContent: "space-between", alignItems: "center" }}
              >
                <span>{opt}</span>
                {statusIcon}
              </button>
            </li>
          );
        })}
      </ul>
      <AnimatePresence>
        {answered && (
          <motion.div
            initial={{ opacity: 0, height: 0, marginTop: 0 }}
            animate={{ opacity: 1, height: "auto", marginTop: 14 }}
            exit={{ opacity: 0, height: 0, marginTop: 0 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="quiz-explanation"
            style={{ overflow: "hidden" }}
          >
            <strong>{correct ? "Đúng!" : `Chưa chính xác. Đáp án đúng: ${card.answer}`}</strong>
            {" — "}{card.explanation}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function QuizView({ data }: Props) {
  return (
    <div className="quiz-view">
      <h2 className="quiz-title">{data.title}</h2>
      <div className="quiz-cards">
        {data.cards.map((card, i) => (
          <FlashCard key={i} card={card} index={i} total={data.cards.length} />
        ))}
      </div>
    </div>
  );
}

export function tryParseQuiz(content: string): QuizData | null {
  try {
    const start = content.indexOf("{");
    const end = content.lastIndexOf("}");
    if (start === -1 || end === -1) return null;
    const parsed = JSON.parse(content.slice(start, end + 1)) as unknown;
    if (
      typeof parsed === "object" &&
      parsed !== null &&
      "title" in parsed &&
      "cards" in parsed &&
      Array.isArray((parsed as QuizData).cards)
    ) {
      return parsed as QuizData;
    }
    return null;
  } catch {
    return null;
  }
}
