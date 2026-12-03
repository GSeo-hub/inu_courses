"use client";

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from "react";
import { Course } from "@/types/course";
import { useAuth } from "@/contexts/AuthContext";
import { createClient } from "@/lib/supabase/client";
import { findTimeConflict } from "@/lib/utils/timetable";
import { MAX_CART_CREDITS } from "@/constants/cart";
import { logActivity } from "@/lib/activity";

export interface CartItem {
  id: string;
  user_id: string;
  course_id: number;
  created_at: string;
  course?: Course | null;
}

export interface ConflictInfo {
  courseId: number;
  conflictingWithCourseName: string;
  conflictingSlots: string[];
}

export interface ToastAction {
  label: string;
  onClick: () => void;
}

interface CartContextType {
  cartItems: CartItem[];
  cartCourseIds: Set<number>;
  isLoading: boolean;
  addToCart: (course: Course) => Promise<boolean>;
  removeFromCart: (courseId: number) => Promise<boolean>;
  toggleCart: (course: Course) => Promise<{ added: boolean }>;
  clearCart: () => Promise<boolean>;
  resetCartState: () => void;
  refreshCart: () => Promise<void>;
  isInCart: (courseId: number) => boolean;
  conflictingCourseIds: Set<number>;
  totalCredits: number;
  totalPrice: number;
  toastMessage: string | null;
  toastType: "info" | "warning" | "error";
  toastAction?: ToastAction | null;
  showToast: (
    msg: string,
    type?: "info" | "warning" | "error",
    action?: ToastAction | null
  ) => void;
  isLoginModalOpen: boolean;
  openLoginModal: () => void;
  closeLoginModal: () => void;
  isOrdersDialogOpen: boolean;
  openOrdersDialog: () => void;
  closeOrdersDialog: () => void;
}

const CartContext = createContext<CartContextType | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastType, setToastType] = useState<"info" | "warning" | "error">("info");
  const [toastAction, setToastAction] = useState<ToastAction | null>(null);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState<boolean>(false);
  const [isOrdersDialogOpen, setIsOrdersDialogOpen] = useState<boolean>(false);

  const supabase = createClient();

  const showToast = useCallback(
    (
      msg: string,
      type: "info" | "warning" | "error" = "info",
      action: ToastAction | null = null
    ) => {
      setToastMessage(msg);
      setToastType(type);
      setToastAction(action);
    },
    []
  );

  const openOrdersDialog = useCallback(() => setIsOrdersDialogOpen(true), []);
  const closeOrdersDialog = useCallback(() => setIsOrdersDialogOpen(false), []);

  // 토스트 메시지 4초 후 자동 숨김 (액션 버튼이 있을 때는 조금 더 여유있게)
  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => {
      setToastMessage(null);
      setToastAction(null);
    }, toastAction ? 5000 : 3000);
    return () => clearTimeout(timer);
  }, [toastMessage, toastAction]);

  // 장바구니 새로고침
  const refreshCart = useCallback(async () => {
    if (!user) {
      setCartItems([]);
      return;
    }
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from("cart_items")
        .select("id, user_id, course_id, created_at, courses (*)")
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Failed to refresh cart items:", error);
        return;
      }

      if (data) {
        const items: CartItem[] = data.map((item: any) => ({
          id: item.id,
          user_id: item.user_id,
          course_id: item.course_id,
          created_at: item.created_at,
          course: item.courses,
        }));
        setCartItems(items);
      }
    } catch (err) {
      console.error("Cart refresh error:", err);
    } finally {
      setIsLoading(false);
    }
  }, [user, supabase]);

  // 로그인 상태 변경 시 장바구니 목록 동기화 또는 초기화
  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  // 빠른 포함 여부 조회를 위한 Set
  const cartCourseIds = useMemo(() => {
    return new Set(cartItems.map((item) => Number(item.course_id)));
  }, [cartItems]);

  const isInCart = useCallback(
    (courseId: number) => {
      return cartCourseIds.has(Number(courseId));
    },
    [cartCourseIds]
  );

  // 장바구니 내에 서로 시간표가 겹치는 과목 순번(id) Set 산출
  const conflictingCourseIds = useMemo(() => {
    const conflictSet = new Set<number>();
    for (let i = 0; i < cartItems.length; i++) {
      const itemA = cartItems[i];
      const schedA = itemA.course?.["시간표(교시)"];
      if (!schedA) continue;

      for (let j = i + 1; j < cartItems.length; j++) {
        const itemB = cartItems[j];
        const schedB = itemB.course?.["시간표(교시)"];
        if (!schedB) continue;

        const check = findTimeConflict(schedA, schedB);
        if (check.hasConflict) {
          conflictSet.add(Number(itemA.course_id));
          conflictSet.add(Number(itemB.course_id));
        }
      }
    }
    return conflictSet;
  }, [cartItems]);

  // 총 학점 계산
  const totalCredits = useMemo(() => {
    return cartItems.reduce((acc, item) => {
      const credit = Number(item.course?.학점) || 0;
      return acc + credit;
    }, 0);
  }, [cartItems]);

  // 총 수강가격 계산
  const totalPrice = useMemo(() => {
    return cartItems.reduce((acc, item) => {
      const price = Number(item.course?.수강가격) || 0;
      return acc + price;
    }, 0);
  }, [cartItems]);

  const openLoginModal = useCallback(() => setIsLoginModalOpen(true), []);
  const closeLoginModal = useCallback(() => setIsLoginModalOpen(false), []);

  // 장바구니 담기 (규칙 검사: 최대 학점, 동명 교과목 분반 중복, 시간표 충돌)
  const addToCart = useCallback(
    async (course: Course): Promise<boolean> => {
      if (!user) {
        openLoginModal();
        return false;
      }

      const courseId = Number(course.순번);
      if (cartCourseIds.has(courseId)) return false;

      const courseName = (course.교과목명 || "").trim();
      const courseCredits = Number(course.학점) || 0;
      const courseSchedule = course["시간표(교시)"];

      // 1. 최대 학점 검사 (18학점 초과 방지)
      if (totalCredits + courseCredits > MAX_CART_CREDITS) {
        showToast(
          `최대 수강 가능 학점(${MAX_CART_CREDITS}학점)을 초과합니다. (현재: ${totalCredits}학점 + 신청: ${courseCredits}학점)`,
          "warning"
        );
        return false;
      }

      // 2. 같은 교과목명 분반 중복 검사
      const duplicateSubject = cartItems.find(
        (item) => (item.course?.교과목명 || "").trim() === courseName
      );
      if (duplicateSubject) {
        showToast(
          `동일한 교과목('${courseName}')이 이미 장바구니에 담겨 있습니다. (다른 분반 중복 담기 불가)`,
          "warning"
        );
        return false;
      }

      // 3. 시간표 충돌 검사
      for (const item of cartItems) {
        const existingSchedule = item.course?.["시간표(교시)"];
        const conflict = findTimeConflict(courseSchedule, existingSchedule);
        if (conflict.hasConflict) {
          const conflictingName = item.course?.교과목명 || "기존 담긴 과목";
          const slotsStr = conflict.conflictingSlots.join(", ");
          showToast(
            `시간표 충돌! '${conflictingName}' 과목과 ${slotsStr} 교시가 겹칩니다.`,
            "error"
          );
          return false;
        }
      }

      try {
        const { data, error } = await supabase
          .from("cart_items")
          .insert({
            user_id: user.id,
            course_id: courseId,
          })
          .select("id, user_id, course_id, created_at")
          .single();

        if (error) {
          console.error("Failed to add to cart:", error);
          showToast("장바구니 담기에 실패했습니다.", "error");
          return false;
        }

        const newItem: CartItem = {
          id: data.id,
          user_id: data.user_id,
          course_id: data.course_id,
          created_at: data.created_at,
          course,
        };

        setCartItems((prev) => [newItem, ...prev]);
        showToast(`'${course.교과목명 || "과목"}'을(를) 장바구니에 담았습니다.`, "info");

        // 활동 로그 기록 (cart_add)
        logActivity("cart_add", {
          courseId,
          metadata: {
            course_name: course.교과목명,
            professor: course.담당교수,
            credits: courseCredits,
            price: Number(course.수강가격) || 0,
          },
        });

        return true;
      } catch (err) {
        console.error("Add to cart error:", err);
        showToast("오류가 발생했습니다.", "error");
        return false;
      }
    },
    [user, cartCourseIds, cartItems, totalCredits, openLoginModal, showToast]
  );

  // 장바구니에서 빼기
  const removeFromCart = useCallback(
    async (courseId: number): Promise<boolean> => {
      if (!user) {
        openLoginModal();
        return false;
      }

      const targetId = Number(courseId);
      const targetItem = cartItems.find((i) => Number(i.course_id) === targetId);
      const courseName = targetItem?.course?.교과목명 || "과목";

      try {
        const { error } = await supabase
          .from("cart_items")
          .delete()
          .eq("user_id", user.id)
          .eq("course_id", targetId);

        if (error) {
          console.error("Failed to remove from cart:", error);
          showToast("장바구니 삭제에 실패했습니다.", "error");
          return false;
        }

        setCartItems((prev) => prev.filter((i) => Number(i.course_id) !== targetId));
        showToast(`'${courseName}'을(를) 장바구니에서 뺐습니다.`, "info");

        // 활동 로그 기록 (cart_remove)
        logActivity("cart_remove", {
          courseId: targetId,
          metadata: {
            course_name: courseName,
          },
        });

        return true;
      } catch (err) {
        console.error("Remove from cart error:", err);
        showToast("오류가 발생했습니다.", "error");
        return false;
      }
    },
    [user, cartItems, openLoginModal, showToast]
  );

  // 담기 / 빼기 토글
  const toggleCart = useCallback(
    async (course: Course): Promise<{ added: boolean }> => {
      if (!user) {
        openLoginModal();
        return { added: false };
      }

      const courseId = Number(course.순번);
      if (cartCourseIds.has(courseId)) {
        await removeFromCart(courseId);
        return { added: false };
      } else {
        const success = await addToCart(course);
        return { added: success };
      }
    },
    [user, cartCourseIds, openLoginModal, addToCart, removeFromCart]
  );

  // 장바구니 비우기
  const clearCart = useCallback(async (): Promise<boolean> => {
    if (!user) return false;

    try {
      const { error } = await supabase
        .from("cart_items")
        .delete()
        .eq("user_id", user.id);

      if (error) {
        console.error("Failed to clear cart:", error);
        return false;
      }

      const clearedCount = cartItems.length;
      setCartItems([]);
      showToast("장바구니를 모두 비웠습니다.", "info");

      // 활동 로그 기록 (cart_clear)
      logActivity("cart_clear", {
        metadata: {
          cleared_items_count: clearedCount,
        },
      });

      return true;
    } catch (err) {
      console.error("Clear cart error:", err);
      return false;
    }
  }, [user, showToast]);

  // 클라이언트 상태 즉시 비우기 (주문 생성 성공 등 RPC 후속 처리용)
  const resetCartState = useCallback(() => {
    setCartItems([]);
  }, []);

  return (
    <CartContext.Provider
      value={{
        cartItems,
        cartCourseIds,
        isLoading,
        addToCart,
        removeFromCart,
        toggleCart,
        clearCart,
        resetCartState,
        refreshCart,
        isInCart,
        conflictingCourseIds,
        totalCredits,
        totalPrice,
        toastMessage,
        toastType,
        toastAction,
        showToast,
        isLoginModalOpen,
        openLoginModal,
        closeLoginModal,
        isOrdersDialogOpen,
        openOrdersDialog,
        closeOrdersDialog,
      }}
    >
      {children}

      {/* 하단 플로팅 토스트 알림 메시지 (경고/에러/정보 색상 적용 및 액션 버튼 지원) */}
      {toastMessage && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 pointer-events-auto animate-in fade-in slide-in-from-bottom-4 duration-200 max-w-[90vw] sm:max-w-lg">
          <div
            className={`px-5 py-3 rounded-2xl text-xs sm:text-sm font-semibold shadow-2xl border flex items-center justify-between gap-3.5 backdrop-blur-md ${
              toastType === "error"
                ? "bg-red-950/95 text-red-100 border-red-800"
                : toastType === "warning"
                ? "bg-amber-950/95 text-amber-100 border-amber-800"
                : "bg-zinc-950/95 text-white border-zinc-800"
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className={`w-2 h-2 rounded-full shrink-0 animate-pulse ${
                  toastType === "error"
                    ? "bg-red-400"
                    : toastType === "warning"
                    ? "bg-amber-400"
                    : "bg-emerald-400"
                }`}
              />
              <span className="leading-snug break-words">{toastMessage}</span>
            </div>

            {toastAction && (
              <button
                type="button"
                onClick={() => {
                  toastAction.onClick();
                  setToastMessage(null);
                  setToastAction(null);
                }}
                className="shrink-0 px-3 py-1.5 rounded-xl bg-white hover:bg-zinc-100 text-zinc-900 font-bold text-xs transition-colors shadow-xs active:scale-95 cursor-pointer ml-2"
              >
                {toastAction.label}
              </button>
            )}
          </div>
        </div>
      )}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
