"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import {
  X,
  ShoppingCart,
  Trash2,
  Clock,
  MapPin,
  User,
  CreditCard,
  ArrowRight,
  AlertTriangle,
  AlertCircle,
  ReceiptText,
  Loader2,
  CheckCircle2,
} from "lucide-react";
import { useCart } from "@/contexts/CartContext";
import { MAX_CART_CREDITS } from "@/constants/cart";
import { createClient } from "@/lib/supabase/client";
import { TossPaymentWidget, TossPaymentPrepareData } from "@/components/payments/TossPaymentWidget";

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export function CartDrawer({ isOpen, onClose }: CartDrawerProps) {
  const {
    cartItems,
    removeFromCart,
    clearCart,
    resetCartState,
    conflictingCourseIds,
    totalCredits,
    totalPrice,
    showToast,
    openOrdersDialog,
  } = useCart();
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [showOrderConfirm, setShowOrderConfirm] = useState(false);
  const [isSubmittingOrder, setIsSubmittingOrder] = useState(false);

  // 결제위젯 관련 상태
  const [isPreparingPayment, setIsPreparingPayment] = useState(false);
  const [tossPrepareData, setTossPrepareData] = useState<TossPaymentPrepareData | null>(null);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);

  const supabase = createClient();

  // ESC 키 누르면 드로어 닫기
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (isPaymentModalOpen || isSubmittingOrder || isPreparingPayment) return;
        if (showOrderConfirm) {
          setShowOrderConfirm(false);
        } else if (showClearConfirm) {
          setShowClearConfirm(false);
        } else {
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
  }, [isOpen, showClearConfirm, showOrderConfirm, isSubmittingOrder, isPreparingPayment, isPaymentModalOpen, onClose]);

  if (!isOpen) return null;

  const handleClearAll = async () => {
    await clearCart();
    setShowClearConfirm(false);
  };

  // 27단계 검증 규칙: 시간표 충돌 확인
  const hasAnyConflict = conflictingCourseIds.size > 0;

  // 27단계 검증 규칙: 최대 학점(21학점) 초과 확인
  const isOverCredits = totalCredits > MAX_CART_CREDITS;

  // 27단계 검증 규칙: 동일 교과목 중복 확인 (방어적 확인)
  const hasDuplicateCourseName = (() => {
    const names = new Set<string>();
    for (const item of cartItems) {
      const name = (item.course?.교과목명 || "").trim();
      if (!name) continue;
      if (names.has(name)) return true;
      names.add(name);
    }
    return false;
  })();

  // 검증 통과 여부 (하나라도 위반 시 신청 버튼 비활성화)
  const isValidationFailed = hasAnyConflict || isOverCredits || hasDuplicateCourseName;

  // 결제하기 버튼 클릭 핸들러 (준비 API 호출 및 모달 오픈)
  const handleStartPayment = async () => {
    if (isPreparingPayment || isValidationFailed) return;
    setIsPreparingPayment(true);

    try {
      const res = await fetch("/api/payments/prepare", {
        method: "POST",
      });

      const data = await res.json();

      if (!res.ok) {
        showToast(data.error || "결제 준비 중 오류가 발생했습니다.", "error");
        return;
      }

      setTossPrepareData({
        ...data,
        totalCount: cartItems.length,
        totalCredits,
      });
      setIsPaymentModalOpen(true);
    } catch (err: any) {
      console.error("Payment prepare error:", err);
      showToast(err?.message || "결제 준비 중 오류가 발생했습니다.", "error");
    } finally {
      setIsPreparingPayment(false);
    }
  };

  // 수강신청 확정 처리 (RPC create_order 호출)
  const handleConfirmOrder = async () => {
    if (isSubmittingOrder) return;
    setIsSubmittingOrder(true);

    try {
      const { data, error } = await supabase.rpc("create_order");

      if (error) {
        console.error("Order creation failed:", error);
        showToast(error.message || "수강신청 처리 중 오류가 발생했습니다.", "error");
        setShowOrderConfirm(false);
        return;
      }

      // 주문 성공: 장바구니 비우기 및 안내
      resetCartState();
      setShowOrderConfirm(false);
      const orderNo = data?.order_no || "";
      showToast(
        orderNo
          ? `수강신청이 완료되었습니다! (주문번호: ${orderNo})`
          : "수강신청이 완료되었습니다!",
        "info",
        {
          label: "주문내역 보기",
          onClick: () => {
            onClose();
            openOrdersDialog();
          },
        }
      );
    } catch (err: any) {
      console.error("Order exception:", err);
      showToast(err?.message || "수강신청 중 예기치 못한 오류가 발생했습니다.", "error");
      setShowOrderConfirm(false);
    } finally {
      setIsSubmittingOrder(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* 바깥 어두운 배경 오버레이 (클릭 시 닫힘) */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity animate-in fade-in duration-300"
        onClick={onClose}
      />

      {/* 오른쪽에서 슬라이드되는 드로어 시트 */}
      <aside className="relative w-full max-w-md sm:max-w-lg h-full bg-white shadow-2xl border-l border-zinc-200 flex flex-col z-10 animate-in slide-in-from-right duration-300 font-sans">
        {/* 1. 드로어 상단 헤더 */}
        <div className="flex items-center justify-between p-5 border-b border-zinc-100 bg-zinc-50/70">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-zinc-900 text-white shadow-sm">
              <ShoppingCart className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-black text-zinc-900 tracking-tight">내 장바구니</h2>
                <span className="px-2 py-0.5 rounded-full bg-zinc-900 text-white text-xs font-bold font-mono">
                  {cartItems.length}
                </span>
              </div>
              <p className="text-xs text-zinc-500 mt-0.5">담아둔 교과목을 확인하고 수강신청을 준비하세요</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* 장바구니 드로어 내 주문내역 링크 (클릭 시 드로어 닫고 주문내역 다이얼로그 열기) */}
            <button
              type="button"
              onClick={() => {
                onClose();
                openOrdersDialog();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white hover:bg-zinc-100 border border-zinc-200 text-xs font-semibold text-zinc-700 hover:text-zinc-950 transition-all shadow-2xs cursor-pointer active:scale-95"
              title="주문내역"
            >
              <ReceiptText className="w-3.5 h-3.5 text-zinc-600" />
              <span>주문내역</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-full text-zinc-400 hover:text-zinc-900 hover:bg-zinc-200/80 transition-colors cursor-pointer"
              aria-label="Close cart drawer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 충돌 경고 알림 바 */}
        {hasAnyConflict && (
          <div className="bg-red-50 border-b border-red-200 px-5 py-2.5 flex items-center gap-2 text-xs font-semibold text-red-700">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
            <span>시간표가 서로 겹치는 과목이 있습니다. (빨간색으로 강조 표시됨)</span>
          </div>
        )}

        {/* 2. 장바구니 목록 영역 (스크롤) */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3.5 scrollbar-thin scrollbar-thumb-zinc-300">
          {cartItems.length === 0 ? (
            /* 빈 장바구니 상태 */
            <div className="h-full min-h-[360px] flex flex-col items-center justify-center text-center p-6 space-y-4">
              <div className="relative w-32 h-32 rounded-3xl overflow-hidden shadow-lg border-2 border-zinc-100 bg-zinc-50">
                <Image
                  src="/Mascot.jpg"
                  alt="INU Mascot"
                  fill
                  className="object-cover"
                  priority
                />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-zinc-800">담은 교과목이 없습니다</h3>
                <p className="text-xs text-zinc-400 max-w-xs leading-relaxed">
                  원하는 교과목 카드의 &apos;장바구니 담기&apos; 버튼을 눌러 관심 과목을 추가해 보세요.
                </p>
              </div>
            </div>
          ) : (
            /* 담긴 과목 카드 리스트 */
            cartItems.map((item) => {
              const c = item.course;
              if (!c) return null;

              const isConflicted = conflictingCourseIds.has(Number(c.순번));
              const schedule = c["시간표(교시)"] || c["시간표(시간)"] || "시간 미정";
              const room = c.강의실 || "강의실 미정";
              const price =
                c.수강가격 !== undefined && c.수강가격 !== null
                  ? `${c.수강가격.toLocaleString()}원`
                  : "-";

              return (
                <div
                  key={item.id}
                  className={`rounded-2xl p-4 shadow-2xs transition-all flex flex-col gap-2.5 relative group border ${
                    isConflicted
                      ? "bg-red-50/70 border-red-300 ring-2 ring-red-400/30"
                      : "bg-white border-zinc-200/90 hover:shadow-sm hover:border-zinc-300"
                  }`}
                >
                  {/* 상단: 이수구분 배지 & 충돌 태그 & 삭제 버튼 */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className={`text-[11px] font-bold px-2.5 py-0.5 rounded-md ${
                          isConflicted
                            ? "bg-red-200 text-red-900"
                            : "bg-zinc-100 text-zinc-600"
                        }`}
                      >
                        {c.이수영역 || c.이수구분 || "교양"}
                      </span>
                      {isConflicted && (
                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-red-600 text-white animate-pulse">
                          시간표 충돌
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => removeFromCart(c.순번)}
                      className="p-1.5 rounded-lg text-zinc-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                      title="장바구니에서 삭제"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* 교과목명 & 교수명 */}
                  <div>
                    <h4
                      className={`text-base font-bold leading-snug line-clamp-1 ${
                        isConflicted ? "text-red-950 font-black" : "text-zinc-900"
                      }`}
                    >
                      {c.교과목명}
                    </h4>
                    <p className="text-xs text-zinc-500 flex items-center gap-1.5 mt-1">
                      <User className="w-3.5 h-3.5 text-zinc-400" />
                      <span>{c.담당교수 || "담당교수 미정"} 교수</span>
                    </p>
                  </div>

                  {/* 시간표 및 강의실 */}
                  <div
                    className={`rounded-xl p-2.5 border text-xs space-y-1 ${
                      isConflicted
                        ? "bg-red-100/60 border-red-200 text-red-800"
                        : "bg-zinc-50 border-zinc-100 text-zinc-600"
                    }`}
                  >
                    <div className="flex items-center gap-1.5 truncate">
                      <Clock
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isConflicted ? "text-red-500 font-bold" : "text-zinc-400"
                        }`}
                      />
                      <span
                        className={`truncate ${
                          isConflicted ? "font-bold text-red-900" : ""
                        }`}
                      >
                        {schedule}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 truncate text-[11px] text-zinc-500">
                      <MapPin className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                      <span className="truncate">{room}</span>
                    </div>
                  </div>

                  {/* 하단 스펙: 학점 및 수강가격 */}
                  <div className="flex items-center justify-between pt-1 text-xs">
                    <span
                      className={`font-semibold px-2 py-0.5 rounded ${
                        isConflicted
                          ? "bg-red-100 text-red-900"
                          : "bg-zinc-100 text-zinc-600"
                      }`}
                    >
                      {c.학점}학점
                    </span>
                    <span className="font-extrabold text-emerald-700 font-mono text-sm">
                      {price}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* 3. 하단 요약 및 액션 바 */}
        {cartItems.length > 0 && (
          <div className="p-5 border-t border-zinc-200 bg-zinc-50/80 flex flex-col gap-4">
            {/* 요약 테이블 박스 (총 과목 수, 총 학점, 총 수강가격) */}
            <div className="bg-white rounded-2xl p-4 border border-zinc-200 shadow-2xs space-y-2 text-xs">
              <div className="flex items-center justify-between text-zinc-600">
                <span>총 과목 수</span>
                <span className="font-bold text-zinc-900 font-mono">{cartItems.length}과목</span>
              </div>
              <div className="flex items-center justify-between text-zinc-600">
                <span>총 학점</span>
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-zinc-900 font-mono">{totalCredits}학점</span>
                  <span className="text-[11px] text-zinc-400">/ 최대 {MAX_CART_CREDITS}학점</span>
                </div>
              </div>
              <div className="pt-2 border-t border-zinc-100 flex items-center justify-between">
                <span className="font-bold text-zinc-800 text-sm">총 수강가격</span>
                <span className="text-base font-black text-emerald-700 font-mono">
                  {totalPrice.toLocaleString()}원
                </span>
              </div>
            </div>

            {/* 버튼 그룹: 전체 비우기, 결제하기, 수강신청 하기 */}
            <div className="flex flex-col gap-2.5">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowClearConfirm(true)}
                  className="py-3 px-4 rounded-xl border border-zinc-300 bg-white hover:bg-zinc-100 text-zinc-700 text-xs font-bold transition-all shadow-2xs flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5 text-zinc-500" />
                  <span>전체 비우기</span>
                </button>

                {/* 결제하기 버튼 */}
                <button
                  type="button"
                  disabled={isValidationFailed || isPreparingPayment}
                  onClick={handleStartPayment}
                  className={`flex-1 py-3 px-4 rounded-xl text-xs sm:text-sm font-bold transition-all shadow-2xs flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 ${
                    isValidationFailed || isPreparingPayment
                      ? "bg-zinc-100 text-zinc-400 border border-zinc-200 cursor-not-allowed shadow-none"
                      : "border border-blue-200 bg-blue-50/80 hover:bg-blue-100 text-blue-700"
                  }`}
                  title={
                    isValidationFailed
                      ? "시간표 충돌 또는 학점 제한으로 결제할 수 없습니다."
                      : "수강료 결제하기"
                  }
                >
                  {isPreparingPayment ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                      <span>준비 중...</span>
                    </>
                  ) : (
                    <>
                      <CreditCard className="w-4 h-4 text-blue-600" />
                      <span>결제하기</span>
                    </>
                  )}
                </button>
              </div>

              {/* [기존 수강신청 하기 버튼]: 결제 기능이 정상 동작하면 제거할 예정 (유지용) */}
              <button
                type="button"
                disabled={isValidationFailed || isSubmittingOrder || isPreparingPayment}
                onClick={() => {
                  if (isValidationFailed) return;
                  setShowOrderConfirm(true);
                }}
                className={`w-full py-3.5 px-5 text-xs sm:text-sm font-bold rounded-xl transition-all shadow-sm flex items-center justify-center gap-2 ${
                  isValidationFailed || isPreparingPayment
                    ? "bg-zinc-200 text-zinc-400 cursor-not-allowed border border-zinc-200 shadow-none"
                    : "bg-zinc-900 hover:bg-zinc-800 text-white cursor-pointer active:scale-[0.98]"
                }`}
                title={
                  hasAnyConflict
                    ? "시간표 충돌이 있어 신청할 수 없습니다."
                    : isOverCredits
                    ? `최대 수강 가능 학점(${MAX_CART_CREDITS}학점)을 초과하여 신청할 수 없습니다.`
                    : hasDuplicateCourseName
                    ? "동일한 교과목이 중복되어 신청할 수 없습니다."
                    : "수강신청 진행 (기존 신청 방식)"
                }
              >
                {isSubmittingOrder ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-zinc-400" />
                    <span>처리 중...</span>
                  </>
                ) : (
                  <>
                    <span>
                      {hasAnyConflict
                        ? "시간표 충돌 해결 필요"
                        : isOverCredits
                        ? "최대 학점 초과"
                        : hasDuplicateCourseName
                        ? "중복 과목 정리 필요"
                        : "수강신청 하기 (기존)"}
                    </span>
                    {!isValidationFailed && <ArrowRight className="w-3.5 h-3.5 text-zinc-400" />}
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </aside>

      {/* 수강신청 확인 다이얼로그 모달 */}
      {showOrderConfirm && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-zinc-200 text-center space-y-4 animate-in zoom-in-95 duration-150">
            <div className="w-12 h-12 rounded-full bg-zinc-100 text-zinc-900 flex items-center justify-center mx-auto border border-zinc-200 shadow-2xs">
              <CreditCard className="w-6 h-6 text-zinc-800" />
            </div>
            <div>
              <h4 className="text-base font-bold text-zinc-900">수강신청을 진행하시겠습니까?</h4>
              <p className="text-xs text-zinc-600 mt-2 leading-relaxed bg-zinc-50 p-3 rounded-xl border border-zinc-100">
                총 <strong className="text-zinc-900 font-bold">{cartItems.length}과목</strong> /{" "}
                <strong className="text-zinc-900 font-bold">{totalCredits}학점</strong> /{" "}
                <strong className="text-emerald-700 font-bold">{totalPrice.toLocaleString()}원</strong>을
                신청하시겠습니까?
              </p>
            </div>
            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                disabled={isSubmittingOrder}
                onClick={() => setShowOrderConfirm(false)}
                className="flex-1 py-2.5 rounded-xl border border-zinc-200 bg-white hover:bg-zinc-100 text-zinc-700 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
              >
                취소
              </button>
              <button
                type="button"
                disabled={isSubmittingOrder}
                onClick={handleConfirmOrder}
                className="flex-1 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-bold transition-all shadow-sm cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
              >
                {isSubmittingOrder ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>신청 중...</span>
                  </>
                ) : (
                  <span>확인</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 전체 비우기 확인 다이얼로그 모달 */}
      {showClearConfirm && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-zinc-200 text-center space-y-4 animate-in zoom-in-95 duration-150">
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-base font-bold text-zinc-900">장바구니를 모두 비우시겠습니까?</h4>
              <p className="text-xs text-zinc-500 mt-1">
                담겨 있는 모든 교과목({cartItems.length}개)이 장바구니에서 삭제됩니다.
              </p>
            </div>
            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowClearConfirm(false)}
                className="flex-1 py-2.5 rounded-xl border border-zinc-200 bg-white hover:bg-zinc-100 text-zinc-700 text-xs font-semibold transition-colors cursor-pointer"
              >
                취소
              </button>
              <button
                type="button"
                onClick={handleClearAll}
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors shadow-sm cursor-pointer"
              >
                비우기
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 토스페이먼츠 결제위젯 모달 (Dialog) */}
      <TossPaymentWidget
        isOpen={isPaymentModalOpen}
        onClose={() => setIsPaymentModalOpen(false)}
        prepareData={tossPrepareData}
      />
    </div>
  );
}
