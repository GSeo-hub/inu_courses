"use client";

import React, { useEffect, useRef, useState } from "react";
import { loadTossPayments } from "@tosspayments/tosspayments-sdk";
import { X, CreditCard, Loader2, AlertCircle, ShieldCheck } from "lucide-react";

export interface TossPaymentPrepareData {
  orderId: string;
  orderName: string;
  amount: number;
  customerKey: string;
  customerEmail?: string;
  customerName?: string;
  totalCount?: number;
  totalCredits?: number;
}

interface TossPaymentWidgetProps {
  isOpen: boolean;
  onClose: () => void;
  prepareData: TossPaymentPrepareData | null;
}

export function TossPaymentWidget({
  isOpen,
  onClose,
  prepareData,
}: TossPaymentWidgetProps) {
  const [widgets, setWidgets] = useState<any>(null);
  const [isWidgetLoading, setIsWidgetLoading] = useState<boolean>(true);
  const [isRequestingPayment, setIsRequestingPayment] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // 위젯 중복 렌더링 방지용 ref
  const paymentMethodRenderedRef = useRef(false);

  useEffect(() => {
    if (!isOpen || !prepareData) {
      setWidgets(null);
      setIsWidgetLoading(true);
      setErrorMessage(null);
      paymentMethodRenderedRef.current = false;
      return;
    }

    let isMounted = true;
    const clientKey = process.env.NEXT_PUBLIC_TOSS_CLIENT_KEY || "";

    if (!clientKey) {
      setErrorMessage("토스 결제 클라이언트 키(NEXT_PUBLIC_TOSS_CLIENT_KEY)가 설정되지 않았습니다.");
      setIsWidgetLoading(false);
      return;
    }

    async function initializeTossWidgets() {
      setIsWidgetLoading(true);
      setErrorMessage(null);

      try {
        // 1. loadTossPayments 초기화
        const tossPayments = await loadTossPayments(clientKey);

        // 2. widgets 인스턴스 생성
        const tossWidgets = tossPayments.widgets({
          customerKey: prepareData!.customerKey,
        });

        if (!isMounted) return;

        // 3. 결제 금액 설정
        await tossWidgets.setAmount({
          currency: "KRW",
          value: prepareData!.amount,
        });

        // 4. 결제 수단 및 이용약관 위젯 렌더링
        await Promise.all([
          tossWidgets.renderPaymentMethods({
            selector: "#payment-method",
            variantKey: "DEFAULT",
          }),
          tossWidgets.renderAgreement({
            selector: "#agreement",
            variantKey: "AGREEMENT",
          }),
        ]);

        if (isMounted) {
          setWidgets(tossWidgets);
          setIsWidgetLoading(false);
          paymentMethodRenderedRef.current = true;
        }
      } catch (err: any) {
        console.error("Toss payments widget initialization failed:", err);
        if (isMounted) {
          setErrorMessage(err?.message || "결제 위젯을 불러오는 중 오류가 발생했습니다.");
          setIsWidgetLoading(false);
        }
      }
    }

    initializeTossWidgets();

    return () => {
      isMounted = false;
    };
  }, [isOpen, prepareData]);

  // ESC 키 누르면 모달 닫기
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (!isRequestingPayment) {
          onClose();
        }
      }
    };
    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "hidden";
    }
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "auto";
    };
  }, [isOpen, isRequestingPayment, onClose]);

  if (!isOpen || !prepareData) return null;

  // 결제 요청 호출
  const handlePaymentRequest = async () => {
    if (!widgets || isRequestingPayment) return;
    setIsRequestingPayment(true);
    setErrorMessage(null);

    try {
      const origin = typeof window !== "undefined" ? window.location.origin : "";

      await widgets.requestPayment({
        orderId: prepareData.orderId,
        orderName: prepareData.orderName,
        customerEmail: prepareData.customerEmail,
        customerName: prepareData.customerName,
        successUrl: `${origin}/payments/success`,
        failUrl: `${origin}/payments/fail`,
      });
    } catch (err: any) {
      // 사용자가 토스 결제 팝업창을 닫거나 직접 취소한 경우 (에러가 아닌 정상 취소 동작)
      const isUserCancel =
        err?.code === "USER_CANCEL" ||
        err?.code === "PAY_PROCESS_CANCELED" ||
        err?.message?.includes("취소") ||
        err?.message?.includes("canceled") ||
        err?.message?.includes("cancelled");

      if (!isUserCancel) {
        console.error("Toss requestPayment error:", err);
        setErrorMessage(err?.message || "결제 요청 중 오류가 발생했습니다.");
      } else {
        // 취소된 경우 콘솔 에러를 남기지 않고 로딩 상태만 해제
        console.log("사용자가 결제창을 닫거나 취소하였습니다.");
      }
      setIsRequestingPayment(false);
    }
  };

  return (
    <div className="fixed inset-0 z-60 flex items-center justify-center p-3 sm:p-5 font-sans">
      {/* 배경 오버레이 (클릭 시 모달 닫힘) */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
        onClick={() => {
          if (!isRequestingPayment) onClose();
        }}
      />

      {/* 결제 모달 윈도우 */}
      <div className="relative w-full max-w-xl bg-white rounded-3xl shadow-2xl border border-zinc-200 flex flex-col max-h-[92vh] z-10 animate-in zoom-in-95 duration-200 overflow-hidden">
        {/* 모달 상단 헤더 */}
        <div className="flex items-center justify-between p-5 border-b border-zinc-100 bg-zinc-50/80">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-blue-600 text-white shadow-sm">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-black text-zinc-900 tracking-tight">수강신청 결제</h3>
              <p className="text-xs text-zinc-500 mt-0.5">토스페이먼츠 보안 결제 시스템</p>
            </div>
          </div>

          <button
            type="button"
            disabled={isRequestingPayment}
            onClick={onClose}
            className="p-2 rounded-full text-zinc-400 hover:text-zinc-900 hover:bg-zinc-200/70 transition-colors cursor-pointer disabled:opacity-50"
            aria-label="Close payment modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 주문 요약 정보 박스 */}
        <div className="p-5 border-b border-zinc-100 bg-white">
          <div className="bg-zinc-50 rounded-2xl p-4 border border-zinc-200/80 space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-zinc-500">주문명</span>
              <span className="font-bold text-zinc-900 max-w-[240px] truncate">
                {prepareData.orderName}
              </span>
            </div>

            {(prepareData.totalCount !== undefined || prepareData.totalCredits !== undefined) && (
              <div className="flex items-center justify-between text-zinc-500">
                <span>신청 과목 / 학점</span>
                <span className="font-semibold text-zinc-800">
                  {prepareData.totalCount ? `${prepareData.totalCount}과목` : ""}
                  {prepareData.totalCredits ? ` · ${prepareData.totalCredits}학점` : ""}
                </span>
              </div>
            )}

            <div className="pt-2 border-t border-zinc-200/60 flex items-center justify-between">
              <span className="font-bold text-zinc-800 text-sm">최종 결제 금액</span>
              <span className="text-base font-black text-blue-600 font-mono">
                {prepareData.amount.toLocaleString()}원
              </span>
            </div>
          </div>
        </div>

        {/* 결제위젯 렌더링 컨테이너 (스크롤 가능) */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 scrollbar-thin scrollbar-thumb-zinc-300 min-h-[320px]">
          {isWidgetLoading && (
            <div className="py-20 flex flex-col items-center justify-center text-center space-y-3">
              <Loader2 className="w-7 h-7 animate-spin text-blue-600" />
              <p className="text-xs text-zinc-500">결제 수단을 불러오는 중입니다...</p>
            </div>
          )}

          {errorMessage && (
            <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2 mb-3">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* 토스 SDK 결제수단 및 약관 위젯 셀렉터 */}
          <div id="payment-method" className="w-full" />
          <div id="agreement" className="w-full mt-2" />
        </div>

        {/* 모달 하단 결제 버튼 액션 바 */}
        <div className="p-5 border-t border-zinc-100 bg-zinc-50/80 flex flex-col gap-2">
          <button
            type="button"
            disabled={isWidgetLoading || isRequestingPayment}
            onClick={handlePaymentRequest}
            className="w-full py-3.5 px-5 rounded-2xl bg-zinc-900 hover:bg-zinc-800 text-white text-sm font-bold transition-all shadow-md active:scale-[0.99] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isRequestingPayment ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-zinc-400" />
                <span>결제 진행 중...</span>
              </>
            ) : (
              <>
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>{prepareData.amount.toLocaleString()}원 결제하기</span>
              </>
            )}
          </button>
          <p className="text-[11px] text-zinc-400 text-center">
            토스페이먼츠 안전결제 모듈을 통해 암호화되어 안전하게 결제됩니다.
          </p>
        </div>
      </div>
    </div>
  );
}
