"use client";

import { useParams } from "next/navigation";
import { FlashcardReview } from "@/components/FlashcardReview";

export default function FlashcardsStudyPage() {
  const { id } = useParams<{ id: string }>();
  return <FlashcardReview subjectId={id} />;
}
