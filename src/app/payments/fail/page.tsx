"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { AlertCircle, ShoppingCart, Loader2, ArrowLeft } from "lucide-react";

function PaymentFailContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const code = searchParams.get("code") || "";
  const message = searchParams.get("message") || "";
  const orderId = searchParams.get("orderId") || "";

  const [isProcessing, setIsProcessing] = useState(false);

  // 사용자가 결제를 직접 취소한 경우인지 확인
  const isCanceledByUser =
    code === "PAY_PROCESS_CANCELED" ||
    code === "USER_CANCEL" ||
    message.includes("사용자가 결제를 취소");

  useEffect(() => {
    if (!orderId) return;

    let isMounted = true;

    // 해당 주문을 'failed' 상태로 변경하는 API 호출
    async function markOrderFailed() {
      setIsProcessing(true);
      try {
        await fetch("/api/payments/fail", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            orderId,
            code,
            message: isCanceledByUser ? "사용자 결제 취소" : message,
          }),
        });
      } catch (err) {
        console.error("Mark order failed error:", err);
      } finally {
        if (isMounted) setIsProcessing(false);
      }
    }

    markOrderFailed();

    return () => {
      isMounted = false;
    };
  }, [orderId, code, message, isCanceledByUser]);

  return (
    <div className="min-h-screen bg-[#f8f9fa] flex items-center justify-center p-4 font-sans text-zinc-900">
      <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-zinc-200 shadow-xl text-center space-y-6">
        <div className="w-16 h-16 rounded-full bg-amber-50 text-amber-600 border border-amber-200 flex items-center justify-center mx-auto shadow-2xs">
          <AlertCircle className="w-8 h-8" />
        </div>

        <div className="space-y-2">
          <h1 className="text-xl font-black text-zinc-900">
            {isCanceledByUser ? "결제가 취소되었습니다" : "결제에 실패하였습니다"}
          </h1>
          <p className="text-xs text-zinc-500 leading-relaxed">
            {isCanceledByUser
              ? "결제 진행 도중 취소되었습니다. 장바구니에서 다시 결제를 진행하실 수 있습니다."
              : message || "결제 승인 처리 중 문제가 발생하여 결제가 완료되지 않았습니다."}
          </p>
        </div>

        {!isCanceledByUser && code && (
          <div className="bg-zinc-50 rounded-2xl p-3 border border-zinc-100 text-[11px] text-zinc-400 font-mono">
            에러 코드: {code}
          </div>
        )}

        <div className="flex flex-col gap-2.5 pt-2">
          {/* '다시 결제하기'(메인 및 장바구니로 이동) 버튼 */}
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-1.5 w-full py-3.5 px-4 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-bold transition-all shadow-sm active:scale-[0.98]"
          >
            <ShoppingCart className="w-4 h-4" />
            <span>다시 결제하기 (장바구니로 이동)</span>
          </Link>

          <button
            type="button"
            onClick={() => router.push("/")}
            className="inline-flex items-center justify-center gap-1.5 w-full py-2.5 px-4 rounded-xl border border-zinc-200 bg-white hover:bg-zinc-100 text-zinc-700 text-xs font-semibold transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>메인 페이지로</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default function PaymentFailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f8f9fa] flex items-center justify-center p-4">
          <Loader2 className="w-6 h-6 animate-spin text-zinc-600" />
        </div>
      }
    >
      <PaymentFailContent />
    </Suspense>
  );
}
