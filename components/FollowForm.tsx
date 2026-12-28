"use client";

import { useId, useState } from "react";
import { Mail } from "@/components/Icons";

/**
 * The follow button. Pressing it swaps the button for an email field; submitting hands the address
 * straight to the mail service in a new tab (this site never stores it), where the reader confirms.
 */
export function FollowForm({ action, field, service }: { action: string; field: string; service: string }) {
  const [step, setStep] = useState<"closed" | "open" | "sent">("closed");
  const id = useId();
  if (step === "closed") {
    return (
      <button type="button" className="btn" data-pulse="follow_open" onClick={() => setStep("open")}>
        <Mail />
        팔로우
      </button>
    );
  }
  return (
    // The form stays mounted after submit: removing it in the same tick would cancel the submission.
    <form action={action} method="post" target="_blank" rel="noopener" className="follow" data-pulse-submit="follow_submit" onSubmit={() => setStep("sent")}>
      <div className="follow__row">
        <label htmlFor={id} className="sr-only">이메일 주소</label>
        {/* autoFocus: the field appears because the reader just pressed the button for it */}
        <input id={id} name={field} type="email" required autoFocus autoComplete="email" inputMode="email" placeholder="이메일 주소" className="follow__input" />
        <button type="submit" className="btn">새 글 받기</button>
      </div>
      <p className="follow__note" role="status">
        {step === "sent"
          ? "새 창에서 확인을 마치면 구독이 시작돼요. 확인 메일이 안 보이면 스팸함도 살펴봐 주세요."
          : `새 글이 올라오면 메일로 알려 드려요. 발송은 ${service}에서 하고, 받은 메일에서 언제든 끊을 수 있어요.`}
      </p>
    </form>
  );
}
