import { createClient } from "@/lib/supabase/client";
import { logActivity } from "@/lib/activity";

export interface OrderItem {
  id: string;
  order_id: string;
  course_id: number | null;
  course_name: string | null;
  professor: string | null;
  category: string | null;
  area: string | null;
  timetable: string | null;
  credits: number | null;
  price: number | null;
}

export type OrderStatus = "pending" | "completed" | "failed" | "cancelled";

export interface Order {
  id: string;
  order_no: string;
  user_id: string;
  status: OrderStatus;
  total_count: number;
  total_credits: number;
  total_price: number;
  created_at: string;
  cancelled_at: string | null;
  order_name?: string | null;
  payment_key?: string | null;
  payment_method?: string | null;
  approved_at?: string | null;
  fail_reason?: string | null;
  order_items?: OrderItem[];
}

export type OrderStatusFilter = "all" | "completed" | "cancelled";

/**
 * 현재 로그인한 사용자의 주문 목록 및 각 주문의 상세 품목을 최신순으로 가져옵니다.
 */
export async function getOrders(statusFilter?: OrderStatusFilter): Promise<Order[]> {
  const supabase = createClient();

  let query = supabase
    .from("orders")
    .select(`
      id,
      order_no,
      user_id,
      status,
      total_count,
      total_credits,
      total_price,
      created_at,
      cancelled_at,
      order_name,
      payment_key,
      payment_method,
      approved_at,
      fail_reason,
      order_items (
        id,
        order_id,
        course_id,
        course_name,
        professor,
        category,
        area,
        timetable,
        credits,
        price
      )
    `)
    .order("created_at", { ascending: false });

  if (statusFilter && statusFilter !== "all") {
    query = query.eq("status", statusFilter);
  }

  const { data, error } = await query;

  if (error) {
    console.error("Failed to fetch orders:", error);
    throw new Error(error.message || "주문내역을 불러오지 못했습니다.");
  }

  return (data || []) as Order[];
}

/**
 * 주문 취소 RPC 함수(cancel_order)를 호출합니다.
 */
export async function cancelOrder(orderId: string): Promise<boolean> {
  const supabase = createClient();
  const { data, error } = await supabase.rpc("cancel_order", {
    p_order_id: orderId,
  });

  if (error) {
    console.error("Failed to cancel order:", error);
    throw new Error(error.message || "주문 취소에 실패했습니다.");
  }

  return true;
}

/**
 * 주문 삭제 RPC 함수(delete_order)를 호출합니다.
 * orders 테이블에서 행이 삭제되며, FK CASCADE 설정에 의해 order_items 테이블의 연관 레코드도 함께 삭제됩니다.
 */
export async function deleteOrder(orderId: string): Promise<boolean> {
  const supabase = createClient();
  const { data, error } = await supabase.rpc("delete_order", {
    p_order_id: orderId,
  });

  if (error) {
    console.error("Failed to delete order:", error);
    throw new Error(error.message || "주문 삭제에 실패했습니다.");
  }

  // 활동 로그 기록 (order_delete)
  logActivity("order_delete", {
    orderId,
    metadata: {
      deleted_at: new Date().toISOString(),
    },
  });

  return true;
}

/**
 * 토스페이먼츠 결제 취소 API (/api/payments/cancel)를 호출합니다.
 * 결제완료(completed)된 주문에 대해 토스 취소 API를 호출하고 status를 'cancelled'로 변경합니다.
 */
export async function cancelPaymentOrder(
  orderId: string,
  cancelReason: string = "사용자 요청"
): Promise<boolean> {
  const res = await fetch("/api/payments/cancel", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      orderId,
      cancelReason,
    }),
  });

  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.error || "결제 취소 처리에 실패했습니다.");
  }

  return true;
}
