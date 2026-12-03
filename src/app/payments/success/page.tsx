"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { Loader2, CheckCircle2, AlertCircle, ShoppingCart } from "lucide-react";
import { useCart } from "@/contexts/CartContext";

function PaymentSuccessContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { refreshCart, showToast } = useCart();

  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isConfirmed, setIsConfirmed] = useState(false);

  useEffect(() => {
    const paymentKey = searchParams.get("paymentKey");
    const orderId = searchParams.get("orderId");
    const amountStr = searchParams.get("amount");

    if (!paymentKey || !orderId || !amountStr) {
      setErrorMessage("결제 승인에 필요한 정보가 누락되었습니다.");
      setIsLoading(false);
      return;
    }

    const amount = Number(amountStr);

    let isMounted = true;

    async function confirmPayment() {
      try {
        const response = await fetch("/api/payments/confirm", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            paymentKey,
            orderId,
            amount,
          }),
        });

        const data = await response.json();

        if (!response.ok) {
          if (isMounted) {
            setErrorMessage(data.error || "결제 승인 처리 중 오류가 발생했습니다.");
            setIsLoading(false);
          }
          return;
        }

        if (isMounted) {
          setIsConfirmed(true);
          setIsLoading(false);

          // 장바구니 새로고침
          await refreshCart();

          // 성공 토스트 알림
          showToast("수강신청이 완료되었습니다!", "info");

          // 1.5초 뒤 /orders로 이동
          setTimeout(() => {
            router.push("/orders");
          }, 1500);
        }
      } catch (err: any) {
        console.error("Payment confirm error:", err);
        if (isMounted) {
          setErrorMessage(err?.message || "결제 승인 요청 중 오류가 발생했습니다.");
          setIsLoading(false);
        }
      }
    }

    confirmPayment();

    return () => {
      isMounted = false;
    };
  }, [searchParams, router, refreshCart, showToast]);

  return (
    <div className="min-h-screen bg-[#f8f9fa] flex items-center justify-center p-4 font-sans text-zinc-900">
      <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-zinc-200 shadow-xl text-center space-y-6">
        {isLoading ? (
          /* 1. 처리 중 상태 (Mascot.jpg + '결제를 확인하고 있습니다') */
          <div className="space-y-5 animate-in fade-in duration-200">
            <div className="relative w-32 h-32 mx-auto rounded-3xl overflow-hidden shadow-md border-2 border-zinc-100 bg-zinc-50">
              <Image
                src="/Mascot.jpg"
                alt="INU Mascot"
                fill
                className="object-cover"
                priority
              />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-center gap-2">
                <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
                <h2 className="text-lg font-black text-zinc-900">결제를 확인하고 있습니다</h2>
              </div>
              <p className="text-xs text-zinc-400">
                토스페이먼츠에서 결제 승인을 진행하고 있습니다. 잠시만 기다려 주세요.
              </p>
            </div>
          </div>
        ) : isConfirmed ? (
          /* 2. 결제 승인 완료 상태 */
          <div className="space-y-4 animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center mx-auto shadow-2xs">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-xl font-black text-zinc-900">수강신청 결제 완료!</h2>
              <p className="text-xs text-zinc-500">
                수강신청과 결제가 안전하게 처리되었습니다.<br />
                잠시 후 주문내역 페이지로 이동합니다.
              </p>
            </div>
            <div className="pt-2">
              <Link
                href="/orders"
                className="inline-flex items-center justify-center w-full py-3 px-4 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-bold transition-all shadow-sm"
              >
                주문내역 바로가기
              </Link>
            </div>
          </div>
        ) : (
          /* 3. 승인 실패 상태 */
          <div className="space-y-4 animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 rounded-full bg-red-50 text-red-600 border border-red-200 flex items-center justify-center mx-auto shadow-2xs">
              <AlertCircle className="w-8 h-8" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-lg font-black text-zinc-900">결제 승인 실패</h2>
              <p className="text-xs text-red-600 bg-red-50 p-3 rounded-xl border border-red-100 break-words">
                {errorMessage || "결제 승인 처리 중 오류가 발생했습니다."}
              </p>
            </div>
            <div className="pt-2">
              <Link
                href="/"
                className="inline-flex items-center justify-center gap-1.5 w-full py-3 px-4 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-bold transition-all shadow-sm"
              >
                <ShoppingCart className="w-4 h-4" />
                <span>장바구니로 돌아가기</span>
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function PaymentSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f8f9fa] flex items-center justify-center p-4">
          <Loader2 className="w-6 h-6 animate-spin text-zinc-600" />
        </div>
      }
    >
      <PaymentSuccessContent />
    </Suspense>
  );
}
