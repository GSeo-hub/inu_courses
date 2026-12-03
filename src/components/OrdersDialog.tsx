"use client";

import React, { useState, useEffect, useMemo } from "react";
import Image from "next/image";
import {
  X,
  ReceiptText,
  Calendar,
  Clock,
  BookOpen,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  ChevronsLeft,
  ChevronsRight,
  User,
  CreditCard,
  Loader2,
  RefreshCw,
  AlertTriangle,
  RotateCcw,
  Ban,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Hourglass,
} from "lucide-react";
import {
  Order,
  OrderItem,
  OrderStatusFilter,
  getOrders,
  deleteOrder,
  cancelPaymentOrder,
} from "@/lib/orders";
import { Course } from "@/types/course";
import { useCart } from "@/contexts/CartContext";
import { createClient } from "@/lib/supabase/client";

interface OrdersDialogProps {
  isOpen: boolean;
  onClose: () => void;
  courses?: Course[];
}

const ORDERS_PER_PAGE = 10;

// 날짜 포맷팅: YYYY.MM.DD HH:mm
function formatOrderDate(dateStr?: string | null): string {
  if (!dateStr) return "-";
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    const hours = String(d.getHours()).padStart(2, "0");
    const minutes = String(d.getMinutes()).padStart(2, "0");
    return `${year}.${month}.${day} ${hours}:${minutes}`;
  } catch {
    return dateStr;
  }
}

// 주문 상태 배지 렌더러
// completed '결제완료'(초록), pending '결제대기'(노랑), failed '결제실패'(빨강), cancelled '결제취소'(회색)
function renderOrderStatusBadge(status: string) {
  switch (status) {
    case "completed":
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
          <span>결제완료</span>
        </span>
      );
    case "pending":
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
          <Hourglass className="w-3 h-3 text-amber-600" />
          <span>결제대기</span>
        </span>
      );
    case "failed":
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-red-50 text-red-700 border border-red-200">
          <AlertCircle className="w-3 h-3 text-red-600" />
          <span>결제실패</span>
        </span>
      );
    case "cancelled":
    default:
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-zinc-100 text-zinc-500 border border-zinc-300">
          <Ban className="w-3 h-3 text-zinc-400" />
          <span>결제취소</span>
        </span>
      );
  }
}

// 이수구분 배지 컬러 스타일 매핑
function getCategoryBadgeClass(category?: string | null): string {
  switch (category) {
    case "기초교양":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "핵심교양":
      return "bg-amber-50 text-amber-700 border-amber-200";
    case "심화교양":
      return "bg-indigo-50 text-indigo-700 border-indigo-200";
    default:
      return "bg-zinc-100 text-zinc-700 border-zinc-200";
  }
}

export function OrdersDialog({ isOpen, onClose, courses = [] }: OrdersDialogProps) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // 상단 필터 탭: 전체 / 결제완료 / 결제취소 (결제실패/대기는 '전체'에서만 표시)
  const [filter, setFilter] = useState<OrderStatusFilter>("all");
  const [expandedOrderIds, setExpandedOrderIds] = useState<Set<string>>(new Set());
  const [currentPage, setCurrentPage] = useState<number>(1);

  // 결제 취소 확인 모달 관련 상태 (completed 주문 대상)
  const [cancelTargetOrder, setCancelTargetOrder] = useState<Order | null>(null);
  const [isCancelling, setIsCancelling] = useState<boolean>(false);

  // 주문 내역 삭제 확인 모달 관련 상태 (pending, failed, cancelled 대상)
  const [deleteTargetOrder, setDeleteTargetOrder] = useState<Order | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  // 다시 담기 처리 상태
  const [reAddingOrderId, setReAddingOrderId] = useState<string | null>(null);

  const { addToCart, showToast } = useCart();
  const supabase = createClient();

  // 주문 목록 로드
  const fetchOrderList = async () => {
    setIsLoading(true);
    try {
      const data = await getOrders();
      setOrders(data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchOrderList();
      setCurrentPage(1);
      setCancelTargetOrder(null);
      setDeleteTargetOrder(null);
    }
  }, [isOpen]);

  // ESC 키 닫기 이벤트
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (deleteTargetOrder) {
          setDeleteTargetOrder(null);
        } else if (cancelTargetOrder) {
          setCancelTargetOrder(null);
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
  }, [isOpen, cancelTargetOrder, deleteTargetOrder, onClose]);

  // 필터링 적용된 목록 (전체: 모두 표시 / 결제완료: completed만 / 결제취소: cancelled만)
  const filteredOrders = useMemo(() => {
    if (filter === "all") return orders;
    return orders.filter((o) => o.status === filter);
  }, [orders, filter]);

  // 총 페이지 수 계산
  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / ORDERS_PER_PAGE));

  // 현재 페이지의 주문 목록 슬라이싱
  const pagedOrders = useMemo(() => {
    const start = (currentPage - 1) * ORDERS_PER_PAGE;
    return filteredOrders.slice(start, start + ORDERS_PER_PAGE);
  }, [filteredOrders, currentPage]);

  // 아코디언 토글
  const toggleExpand = (orderId: string) => {
    setExpandedOrderIds((prev) => {
      const next = new Set(prev);
      if (next.has(orderId)) {
        next.delete(orderId);
      } else {
        next.add(orderId);
      }
      return next;
    });
  };

  // 결제 취소 실행 (토스페이먼츠 cancel API 연동)
  const handleConfirmCancel = async () => {
    if (!cancelTargetOrder || isCancelling) return;
    setIsCancelling(true);

    try {
      await cancelPaymentOrder(cancelTargetOrder.id, "사용자 요청");
      showToast(
        `주문(${cancelTargetOrder.order_no})의 결제가 정상적으로 취소되었습니다.`,
        "info"
      );
      setCancelTargetOrder(null);
      await fetchOrderList();
    } catch (err: any) {
      console.error("Order payment cancel error:", err);
      showToast(err?.message || "결제 취소 중 오류가 발생했습니다.", "error");
    } finally {
      setIsCancelling(false);
    }
  };

  // 주문 내역 삭제 실행 (pending, failed, cancelled 주문 대상)
  const handleConfirmDelete = async () => {
    if (!deleteTargetOrder || isDeleting) return;
    setIsDeleting(true);

    try {
      await deleteOrder(deleteTargetOrder.id);
      showToast(
        `주문(${deleteTargetOrder.order_no}) 내역이 삭제되었습니다.`,
        "info"
      );
      setDeleteTargetOrder(null);
      await fetchOrderList();
    } catch (err: any) {
      console.error("Order delete error:", err);
      showToast(err?.message || "주문 삭제 중 오류가 발생했습니다.", "error");
    } finally {
      setIsDeleting(false);
    }
  };

  // 취소된 주문 '다시 담기' (27단계 검증 규칙: 시간표 충돌, 최대 학점, 분반 중복 검사 적용)
  const handleReAddToCart = async (order: Order) => {
    const items = order.order_items || [];
    if (items.length === 0) {
      showToast("다시 담을 교과목 정보가 없습니다.", "warning");
      return;
    }

    setReAddingOrderId(order.id);

    try {
      const courseMap = new Map<number, Course>();
      courses.forEach((c) => courseMap.set(Number(c.순번), c));

      const missingIds = items
        .filter((it) => it.course_id && !courseMap.has(Number(it.course_id)))
        .map((it) => Number(it.course_id));

      if (missingIds.length > 0) {
        const { data: dbCourses } = await supabase
          .from("courses")
          .select("*")
          .in("순번", missingIds);
        if (dbCourses) {
          dbCourses.forEach((c: any) => courseMap.set(Number(c.순번), c));
        }
      }

      let addedCount = 0;
      let failedCount = 0;

      for (const item of items) {
        if (!item.course_id) continue;
        const targetCourse: Course = courseMap.get(Number(item.course_id)) || {
          순번: Number(item.course_id),
          교과목명: item.course_name,
          담당교수: item.professor,
          이수구분: item.category,
          이수영역: item.area,
          "시간표(교시)": item.timetable,
          학점: item.credits,
          수강가격: item.price,
        };

        const success = await addToCart(targetCourse);
        if (success) {
          addedCount++;
        } else {
          failedCount++;
        }
      }

      if (addedCount > 0 && failedCount === 0) {
        showToast(
          `해당 주문의 ${addedCount}개 과목을 모두 장바구니에 다시 담았습니다.`,
          "info"
        );
      } else if (addedCount > 0 && failedCount > 0) {
        showToast(
          `${addedCount}개 과목을 담았습니다. (${failedCount}개 과목은 중복 또는 시간표/학점 제한으로 제외)`,
          "warning"
        );
      }
    } catch (err: any) {
      console.error("Re-add error:", err);
      showToast("장바구니 다시 담기 중 오류가 발생했습니다.", "error");
    } finally {
      setReAddingOrderId(null);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 font-sans">
      {/* 바깥 오버레이 */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
        onClick={onClose}
      />

      {/* 모달 컨테이너 */}
      <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-zinc-200 flex flex-col max-h-[90vh] z-10 animate-in zoom-in-95 duration-200 overflow-hidden">
        {/* 상단 헤더 */}
        <div className="flex items-center justify-between p-5 border-b border-zinc-100 bg-zinc-50/80">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-zinc-900 text-white shadow-sm">
              <ReceiptText className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-black text-zinc-900 tracking-tight">수강신청 주문내역</h3>
                <span className="px-2 py-0.5 rounded-full bg-zinc-200 text-zinc-800 text-xs font-bold font-mono">
                  {filteredOrders.length}건
                </span>
              </div>
              <p className="text-xs text-zinc-500 mt-0.5">결제 및 수강신청 주문 내역을 확인합니다</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={fetchOrderList}
              disabled={isLoading}
              className="p-2 rounded-full text-zinc-400 hover:text-zinc-800 hover:bg-zinc-200/70 transition-colors cursor-pointer"
              title="새로고침"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin text-zinc-800" : ""}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-full text-zinc-400 hover:text-zinc-800 hover:bg-zinc-200/70 transition-colors cursor-pointer"
              aria-label="Close dialog"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 상단 필터 탭 (전체 / 결제완료 / 결제취소) */}
        <div className="flex items-center gap-1.5 px-5 py-3 border-b border-zinc-100 bg-white text-xs">
          {(
            [
              { id: "all", label: "전체" },
              { id: "completed", label: "결제완료" },
              { id: "cancelled", label: "결제취소" },
            ] as const
          ).map((tab) => {
            const count =
              tab.id === "all"
                ? orders.length
                : orders.filter((o) => o.status === tab.id).length;
            const isActive = filter === tab.id;

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setFilter(tab.id);
                  setCurrentPage(1);
                }}
                className={`px-3.5 py-1.5 rounded-xl font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  isActive
                    ? "bg-zinc-900 text-white shadow-xs"
                    : "bg-zinc-100 hover:bg-zinc-200 text-zinc-600 hover:text-zinc-900"
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`text-[11px] px-1.5 py-0.2 rounded-full ${
                    isActive ? "bg-zinc-800 text-zinc-200" : "bg-zinc-200 text-zinc-500"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* 메인 목록 영역 (스크롤) */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3.5 scrollbar-thin scrollbar-thumb-zinc-300">
          {isLoading && orders.length === 0 ? (
            <div className="py-20 flex flex-col items-center justify-center text-center space-y-3">
              <Loader2 className="w-7 h-7 animate-spin text-zinc-700" />
              <p className="text-xs text-zinc-500">주문내역을 불러오는 중입니다...</p>
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="py-16 flex flex-col items-center justify-center text-center space-y-4">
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
                <h4 className="text-base font-bold text-zinc-800">주문내역이 없습니다</h4>
                <p className="text-xs text-zinc-400 max-w-xs leading-relaxed">
                  장바구니에 교과목을 담고 결제를 완료하면 이곳에서 주문 내역을 확인할 수 있습니다.
                </p>
              </div>
            </div>
          ) : (
            pagedOrders.map((order) => {
              const isExpanded = expandedOrderIds.has(order.id);
              const items = order.order_items || [];
              const isCompleted = order.status === "completed";
              const isCancelled = order.status === "cancelled";
              const isReAdding = reAddingOrderId === order.id;

              return (
                <div
                  key={order.id}
                  className="rounded-2xl border border-zinc-200 bg-white shadow-2xs hover:border-zinc-300 transition-all overflow-hidden"
                >
                  {/* 주문 헤더 행 */}
                  <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-zinc-50/70 transition-colors select-none">
                    <div
                      onClick={() => toggleExpand(order.id)}
                      className="space-y-1 flex-1 cursor-pointer"
                    >
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs font-black text-zinc-900 tracking-tight">
                          {order.order_no}
                        </span>
                        {/* 상태 배지: completed(결제완료), pending(결제대기), failed(결제실패), cancelled(결제취소) */}
                        {renderOrderStatusBadge(order.status)}
                        <span className="text-[11px] text-zinc-400 flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-zinc-400" />
                          {formatOrderDate(order.created_at)}
                        </span>
                      </div>

                      <div className="flex items-center gap-3 text-xs text-zinc-600 flex-wrap">
                        <span>
                          총 <strong className="text-zinc-900">{order.total_count}</strong>과목
                        </span>
                        <span>•</span>
                        <span>
                          총 <strong className="text-zinc-900">{order.total_credits}</strong>학점
                        </span>

                        {/* 결제완료 주문에는 결제수단과 승인일시 표시 */}
                        {isCompleted && (
                          <>
                            {order.payment_method && (
                              <>
                                <span>•</span>
                                <span className="inline-flex items-center gap-1 text-zinc-700 font-semibold bg-zinc-100 px-2 py-0.5 rounded">
                                  <CreditCard className="w-3 h-3 text-zinc-500" />
                                  <span>{order.payment_method}</span>
                                </span>
                              </>
                            )}
                            {order.approved_at && (
                              <>
                                <span>•</span>
                                <span className="text-zinc-500">
                                  승인: {formatOrderDate(order.approved_at)}
                                </span>
                              </>
                            )}
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-zinc-100">
                      <div
                        onClick={() => toggleExpand(order.id)}
                        className="text-left sm:text-right cursor-pointer"
                      >
                        <span className="text-xs text-zinc-400 block">총 결제금액</span>
                        <span className="text-sm font-black text-emerald-700 font-mono">
                          {order.total_price.toLocaleString()}원
                        </span>
                      </div>

                      {/* 상태별 액션 버튼 */}
                      <div className="flex items-center gap-1.5 shrink-0 pl-1">
                        {/* 1. completed 주문: 삭제 대신 '결제 취소' 버튼 */}
                        {isCompleted && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setCancelTargetOrder(order);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-red-200 bg-red-50/70 hover:bg-red-100 text-red-700 text-xs font-bold transition-all shadow-2xs cursor-pointer active:scale-95"
                            title="결제 취소"
                          >
                            <Ban className="w-3.5 h-3.5 text-red-600" />
                            <span>결제 취소</span>
                          </button>
                        )}

                        {/* 2. cancelled 주문: '다시 담기' 버튼 */}
                        {isCancelled && (
                          <button
                            type="button"
                            disabled={isReAdding}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleReAddToCart(order);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-zinc-200 bg-white hover:bg-zinc-100 text-zinc-800 text-xs font-bold transition-all shadow-2xs cursor-pointer active:scale-95 disabled:opacity-50"
                            title="장바구니에 다시 담기"
                          >
                            <RotateCcw
                              className={`w-3.5 h-3.5 text-zinc-600 ${
                                isReAdding ? "animate-spin" : ""
                              }`}
                            />
                            <span>{isReAdding ? "담는 중..." : "다시 담기"}</span>
                          </button>
                        )}

                        {/* 3. pending, failed, cancelled 주문: 기존처럼 내역 삭제 가능 (completed는 삭제 불가) */}
                        {!isCompleted && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setDeleteTargetOrder(order);
                            }}
                            className="p-1.5 rounded-lg text-zinc-400 hover:text-red-600 hover:bg-red-50 border border-transparent hover:border-red-100 transition-all cursor-pointer"
                            title="주문내역 삭제"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}

                        <div
                          onClick={() => toggleExpand(order.id)}
                          className="p-1 rounded-lg text-zinc-400 bg-zinc-100 cursor-pointer hover:bg-zinc-200 transition-colors"
                        >
                          {isExpanded ? (
                            <ChevronDown className="w-4 h-4 text-zinc-700" />
                          ) : (
                            <ChevronRight className="w-4 h-4 text-zinc-500" />
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 아코디언 상세 정보 */}
                  {isExpanded && (
                    <div className="border-t border-zinc-100 bg-zinc-50/70 p-4 space-y-2.5 animate-in fade-in duration-150">
                      <div className="text-[11px] font-bold text-zinc-500 mb-1 flex items-center justify-between flex-wrap gap-2">
                        <div className="flex items-center gap-1.5">
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>신청된 교과목 목록 ({items.length}개)</span>
                        </div>
                        {order.cancelled_at && (
                          <span className="text-[11px] text-zinc-400 font-normal">
                            취소일시: {formatOrderDate(order.cancelled_at)}
                          </span>
                        )}
                      </div>

                      {order.fail_reason && (
                        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                          <AlertCircle className="w-4 h-4 shrink-0" />
                          <span>실패 사유: {order.fail_reason}</span>
                        </div>
                      )}

                      {items.length === 0 ? (
                        <p className="text-xs text-zinc-400 py-2">상세 교과목 정보가 없습니다.</p>
                      ) : (
                        items.map((item) => (
                          <div
                            key={item.id}
                            className="p-3 rounded-xl bg-white border border-zinc-200/90 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                          >
                            <div className="space-y-1 min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                {item.category && (
                                  <span
                                    className={`px-2 py-0.5 rounded text-[10px] font-bold border ${getCategoryBadgeClass(
                                      item.category
                                    )}`}
                                  >
                                    {item.category}
                                  </span>
                                )}
                                <span className="font-bold text-zinc-900 truncate">
                                  {item.course_name || "과목명 없음"}
                                </span>
                              </div>

                              <div className="flex items-center gap-2.5 text-[11px] text-zinc-500 flex-wrap">
                                <span className="flex items-center gap-1">
                                  <User className="w-3 h-3 text-zinc-400" />
                                  {item.professor || "교수 미정"}
                                </span>
                                {item.timetable && (
                                  <span className="flex items-center gap-1">
                                    <Clock className="w-3 h-3 text-zinc-400" />
                                    {item.timetable}
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center justify-between sm:justify-end gap-3 pt-1.5 sm:pt-0 border-t sm:border-t-0 border-zinc-50 shrink-0">
                              <span className="px-2 py-0.5 rounded bg-zinc-100 text-zinc-700 text-[11px] font-semibold">
                                {item.credits}학점
                              </span>
                              <span className="font-bold text-emerald-700 font-mono text-xs">
                                {(item.price || 0).toLocaleString()}원
                              </span>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* 하단 페이지네이션 */}
        {filteredOrders.length > ORDERS_PER_PAGE && (
          <div className="p-3 border-t border-zinc-100 bg-zinc-50/80 flex items-center justify-center gap-1.5">
            <button
              type="button"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage(1)}
              className="p-1.5 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-100 text-zinc-600 disabled:opacity-30 disabled:pointer-events-none transition-colors"
              title="처음 페이지"
            >
              <ChevronsLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="p-1.5 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-100 text-zinc-600 disabled:opacity-30 disabled:pointer-events-none transition-colors"
              title="이전 페이지"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>

            <span className="text-xs font-mono font-bold text-zinc-700 px-3">
              {currentPage} / {totalPages}
            </span>

            <button
              type="button"
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="p-1.5 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-100 text-zinc-600 disabled:opacity-30 disabled:pointer-events-none transition-colors"
              title="다음 페이지"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage(totalPages)}
              className="p-1.5 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-100 text-zinc-600 disabled:opacity-30 disabled:pointer-events-none transition-colors"
              title="마지막 페이지"
            >
              <ChevronsRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* 결제 취소 확인 다이얼로그 모달 (completed 주문 대상) */}
      {cancelTargetOrder && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-zinc-200 text-center space-y-4 animate-in zoom-in-95 duration-150">
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto border border-red-200">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-base font-bold text-zinc-900">결제를 취소하시겠습니까?</h4>
              <p className="text-xs text-zinc-500 mt-1 leading-relaxed">
                주문번호 <strong className="text-zinc-900 font-mono">{cancelTargetOrder.order_no}</strong> (
                {cancelTargetOrder.total_count}과목 / {cancelTargetOrder.total_price.toLocaleString()}원)의 결제가
                토스페이먼츠를 통해 즉시 취소 처리됩니다.
              </p>
            </div>
            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                disabled={isCancelling}
                onClick={() => setCancelTargetOrder(null)}
                className="flex-1 py-2.5 rounded-xl border border-zinc-200 bg-white hover:bg-zinc-100 text-zinc-700 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
              >
                닫기
              </button>
              <button
                type="button"
                disabled={isCancelling}
                onClick={handleConfirmCancel}
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors shadow-sm cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
              >
                {isCancelling ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>취소 처리 중...</span>
                  </>
                ) : (
                  <span>결제 취소하기</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 주문 삭제 확인 다이얼로그 모달 (pending, failed, cancelled 주문 대상) */}
      {deleteTargetOrder && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-zinc-200 text-center space-y-4 animate-in zoom-in-95 duration-150">
            <div className="w-12 h-12 rounded-full bg-zinc-100 text-zinc-800 flex items-center justify-center mx-auto border border-zinc-200">
              <Trash2 className="w-6 h-6 text-red-600" />
            </div>
            <div>
              <h4 className="text-base font-bold text-zinc-900">주문내역을 삭제하시겠습니까?</h4>
              <p className="text-xs text-zinc-500 mt-1 leading-relaxed">
                주문번호 <strong className="text-zinc-900 font-mono">{deleteTargetOrder.order_no}</strong> 및
                관련된 모든 상세 내역이 데이터베이스에서 완전히 삭제됩니다.
              </p>
            </div>
            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setDeleteTargetOrder(null)}
                className="flex-1 py-2.5 rounded-xl border border-zinc-200 bg-white hover:bg-zinc-100 text-zinc-700 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
              >
                취소
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors shadow-sm cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
              >
                {isDeleting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>삭제 중...</span>
                  </>
                ) : (
                  <span>삭제하기</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
