import type { QuickAction } from "@/types";

export function formatTime(value: string): string {
  return new Intl.DateTimeFormat("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
  }).format(new Date(value));
}

export async function readFileAsBase64(file: File): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      if (typeof result !== "string") { reject(new Error("Could not read file.")); return; }
      const encoded = result.split(",")[1];
      if (!encoded) { reject(new Error("Invalid file payload.")); return; }
      resolve(encoded);
    };
    reader.onerror = () => reject(new Error("Could not read file."));
    reader.readAsDataURL(file);
  });
}

export const quickActions: QuickAction[] = [
  { label: "Quiz nhanh", prompt: "Tạo câu hỏi ôn tập ngắn về định luật bảo toàn năng lượng." },
  { label: "Tìm cách giải", prompt: "Giải và giải thích cách làm bài toán hàm số bậc hai này." },
  { label: "Tin mới nhất", prompt: "Tìm kiếm thông tin mới nhất hôm nay về xu hướng AI trong giáo dục." },
  { label: "Nghiên cứu", prompt: "Nghiên cứu và tổng hợp ưu nhược điểm của blended learning cho học sinh THPT." },
];
