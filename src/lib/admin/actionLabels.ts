export interface ActionDisplayInfo {
  label: string;
  badgeClass: string;
}

export const ACTIVITY_ACTION_MAP: Record<string, ActionDisplayInfo> = {
  login: {
    label: "로그인",
    badgeClass: "bg-sky-50 text-sky-700 border-sky-200",
  },
  logout: {
    label: "로그아웃",
    badgeClass: "bg-zinc-100 text-zinc-600 border-zinc-200",
  },
  cart_add: {
    label: "장바구니 담기",
    badgeClass: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
  cart_remove: {
    label: "장바구니 빼기",
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
  },
  cart_clear: {
    label: "장바구니 비우기",
    badgeClass: "bg-orange-50 text-orange-700 border-orange-200",
  },
  order_create: {
    label: "주문 생성",
    badgeClass: "bg-violet-50 text-violet-700 border-violet-200",
  },
  payment_success: {
    label: "결제 성공",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  payment_fail: {
    label: "결제 실패",
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
  },
  order_cancel: {
    label: "결제 취소",
    badgeClass: "bg-zinc-100 text-zinc-700 border-zinc-300",
  },
  order_delete: {
    label: "주문 삭제",
    badgeClass: "bg-stone-100 text-stone-600 border-stone-200",
  },
  admin_block: {
    label: "이용정지",
    badgeClass: "bg-red-50 text-red-700 border-red-200",
  },
  admin_unblock: {
    label: "정지해제",
    badgeClass: "bg-teal-50 text-teal-700 border-teal-200",
  },
  admin_cart_reset: {
    label: "장바구니 초기화",
    badgeClass: "bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200",
  },
};

export function getActionDisplay(action: string): ActionDisplayInfo {
  return (
    ACTIVITY_ACTION_MAP[action] || {
      label: action,
      badgeClass: "bg-zinc-100 text-zinc-700 border-zinc-200",
    }
  );
}
