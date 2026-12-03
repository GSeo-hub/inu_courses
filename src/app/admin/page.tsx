"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Users,
  Activity,
  CalendarRange,
  ShoppingCart,
  CreditCard,
  Ban,
  RefreshCw,
  AlertCircle,
  Trophy,
  Clock,
} from "lucide-react";
import type { AdminStatsResponse } from "@/app/api/admin/stats/route";
import { AdminDashboardCharts } from "@/components/admin/AdminDashboardCharts";
import { getActionDisplay } from "@/lib/admin/actionLabels";

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      {/* 상단 액션 바 스켈레톤 */}
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <div className="h-6 w-48 bg-zinc-200 rounded-lg animate-pulse" />
          <div className="h-4 w-72 bg-zinc-200/70 rounded-md animate-pulse" />
        </div>
        <div className="h-9 w-24 bg-zinc-200 rounded-xl animate-pulse" />
      </div>

      {/* KPI 카드 6개 스켈레톤 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className="bg-white rounded-2xl border border-zinc-200 p-5 shadow-xs space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="h-4 w-28 bg-zinc-200 rounded animate-pulse" />
              <div className="w-9 h-9 bg-zinc-100 rounded-xl animate-pulse" />
            </div>
            <div className="h-8 w-24 bg-zinc-200 rounded-lg animate-pulse" />
            <div className="h-3 w-36 bg-zinc-100 rounded animate-pulse" />
          </div>
        ))}
      </div>

      {/* 라인 차트 스켈레톤 */}
      <div className="bg-white rounded-2xl border border-zinc-200 p-6 shadow-xs space-y-4">
        <div className="h-5 w-52 bg-zinc-200 rounded animate-pulse" />
        <div className="h-[280px] w-full bg-zinc-100 rounded-xl animate-pulse" />
      </div>

      {/* 막대 차트 2개 스켈레톤 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-zinc-200 p-6 shadow-xs space-y-4">
          <div className="h-5 w-40 bg-zinc-200 rounded animate-pulse" />
          <div className="h-[260px] w-full bg-zinc-100 rounded-xl animate-pulse" />
        </div>
        <div className="bg-white rounded-2xl border border-zinc-200 p-6 shadow-xs space-y-4">
          <div className="h-5 w-44 bg-zinc-200 rounded animate-pulse" />
          <div className="h-[260px] w-full bg-zinc-100 rounded-xl animate-pulse" />
        </div>
      </div>

      {/* 테이블 2개 스켈레톤 */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-zinc-200 p-6 shadow-xs space-y-3">
          <div className="h-5 w-48 bg-zinc-200 rounded animate-pulse" />
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-10 w-full bg-zinc-100 rounded-lg animate-pulse" />
          ))}
        </div>
        <div className="bg-white rounded-2xl border border-zinc-200 p-6 shadow-xs space-y-3">
          <div className="h-5 w-44 bg-zinc-200 rounded animate-pulse" />
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-10 w-full bg-zinc-100 rounded-lg animate-pulse" />
          ))}
        </div>
      </div>
    </div>
  );
}

function formatKstDateTime(isoString: string) {
  try {
    return new Intl.DateTimeFormat("ko-KR", {
      timeZone: "Asia/Seoul",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    }).format(new Date(isoString));
  } catch {
    return isoString;
  }
}

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<AdminStatsResponse | null>(null);
  const [fetchedAt, setFetchedAt] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = useCallback(async (isManualRefresh = false) => {
    try {
      if (isManualRefresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      setError(null);

      const res = await fetch("/api/admin/stats", {
        method: "GET",
        cache: "no-store",
      });
      const json = await res.json();

      if (!res.ok) {
        throw new Error(json.error || json.details || "통계 데이터를 불러오지 못했습니다.");
      }

      setStats(json.stats);
      setFetchedAt(json.fetchedAt || new Date().toISOString());
    } catch (err: any) {
      console.error("Failed to fetch admin stats:", err);
      setError(err?.message || "통계 데이터를 불러오는 중 오류가 발생했습니다.");
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchStats(false);
  }, [fetchStats]);

  if (isLoading) {
    return <DashboardSkeleton />;
  }

  if (error || !stats) {
    return (
      <div className="bg-white rounded-2xl border border-rose-200 p-8 shadow-xs flex flex-col items-center justify-center text-center gap-3">
        <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-500 flex items-center justify-center">
          <AlertCircle className="w-6 h-6" />
        </div>
        <h3 className="text-base font-bold text-zinc-900">
          대시보드 통계를 불러올 수 없습니다
        </h3>
        <p className="text-xs text-zinc-500 max-w-md">
          {error || "일시적인 오류로 통계 집계를 가져오지 못했습니다."}
        </p>
        <button
          type="button"
          onClick={() => fetchStats(false)}
          className="mt-2 px-4 py-2 bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-semibold rounded-xl transition-all cursor-pointer inline-flex items-center gap-1.5"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>다시 시도</span>
        </button>
      </div>
    );
  }

  const { kpi, daily_trend, action_counts, hourly_activity, top_courses, recent_activities } =
    stats;

  const kpiCards = [
    {
      title: "전체 회원 수",
      value: `${kpi.total_users.toLocaleString()}명`,
      sub: "누적 가입 사용자",
      icon: Users,
      iconClass: "bg-zinc-100 text-zinc-800",
    },
    {
      title: "오늘 활동 회원 수 (DAU)",
      value: `${kpi.dau.toLocaleString()}명`,
      sub: `KST ${stats.kst_today || "오늘"} 기준`,
      icon: Activity,
      iconClass: "bg-emerald-50 text-emerald-600",
    },
    {
      title: "최근 7일 활동 회원 수",
      value: `${kpi.wau_7d.toLocaleString()}명`,
      sub: "최근 7일 순 활동 회원",
      icon: CalendarRange,
      iconClass: "bg-sky-50 text-sky-600",
    },
    {
      title: "오늘 장바구니 담기 수",
      value: `${kpi.today_cart_adds.toLocaleString()}건`,
      sub: "오늘 발생한 cart_add 합계",
      icon: ShoppingCart,
      iconClass: "bg-indigo-50 text-indigo-600",
    },
    {
      title: "오늘 결제완료 건수 · 금액",
      value: `${kpi.today_payment_count.toLocaleString()}건`,
      sub: `${kpi.today_payment_amount.toLocaleString()}원 결제완료`,
      icon: CreditCard,
      iconClass: "bg-zinc-900 text-white",
    },
    {
      title: "이용정지 회원 수",
      value: `${kpi.blocked_users.toLocaleString()}명`,
      sub: "현재 이용 제한 상태",
      icon: Ban,
      iconClass: kpi.blocked_users > 0 ? "bg-rose-50 text-rose-600" : "bg-zinc-100 text-zinc-500",
    },
  ];

  return (
    <div className="space-y-6">
      {/* 상단 요약 헤더 및 새로고침 버튼 */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-zinc-900 tracking-tight">
            서비스 운영 현황
          </h1>
          <p className="text-xs text-zinc-500 mt-0.5">
            한국 시간(KST) 기준 실시간 수강신청 및 결제 통계입니다.
            {fetchedAt && (
              <span className="ml-2 text-zinc-400">
                (최근 갱신: {formatKstDateTime(fetchedAt)})
              </span>
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={() => fetchStats(true)}
          disabled={isRefreshing}
          className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3.5 py-2 bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-semibold rounded-xl shadow-xs transition-all cursor-pointer disabled:opacity-60 active:scale-95"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin" : ""}`}
          />
          <span>{isRefreshing ? "갱신 중..." : "새로고침"}</span>
        </button>
      </div>

      {/* 1. KPI 카드 그리드 */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.title}
              className="bg-white rounded-2xl border border-zinc-200 p-5 shadow-xs hover:border-zinc-300 transition-colors flex flex-col justify-between gap-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-zinc-500">
                  {card.title}
                </span>
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${card.iconClass}`}
                >
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div>
                <div className="text-2xl font-extrabold text-zinc-900 tracking-tight">
                  {card.value}
                </div>
                <p className="text-xs text-zinc-500 mt-1 font-medium">
                  {card.sub}
                </p>
              </div>
            </div>
          );
        })}
      </section>

      {/* 2. Recharts 시각화 섹션 */}
      <section>
        <AdminDashboardCharts
          dailyTrend={daily_trend}
          actionCounts={action_counts}
          hourlyActivity={hourly_activity}
        />
      </section>

      {/* 3. TOP 10 교과목 & 최근 활동 10건 테이블 섹션 */}
      <section className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* 많이 담긴 교과목 TOP 10 (cart_add 기준)과 담기 대비 결제 전환율 */}
        <div className="bg-white rounded-2xl border border-zinc-200 p-5 sm:p-6 shadow-xs flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <Trophy className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-base font-bold text-zinc-900">
                  많이 담긴 교과목 TOP 10
                </h3>
                <p className="text-xs text-zinc-500">
                  장바구니 담기(cart_add) 및 담기 대비 결제 전환율
                </p>
              </div>
            </div>
          </div>

          {top_courses.length === 0 ? (
            <div className="flex-1 min-h-[240px] flex items-center justify-center text-xs text-zinc-400 border border-dashed border-zinc-200 rounded-xl">
              아직 장바구니 담기 이력이 없습니다.
            </div>
          ) : (
            <div className="overflow-x-auto -mx-2 px-2">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-zinc-200 text-[11px] font-semibold text-zinc-500">
                    <th className="py-2.5 pr-2 w-10 text-center">순위</th>
                    <th className="py-2.5 px-2">교과목</th>
                    <th className="py-2.5 px-2 text-right">담기</th>
                    <th className="py-2.5 px-2 text-right">결제</th>
                    <th className="py-2.5 pl-2 text-right w-28">전환율</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 text-xs">
                  {top_courses.map((course, idx) => (
                    <tr
                      key={course.course_id}
                      className="hover:bg-zinc-50/80 transition-colors"
                    >
                      <td className="py-3 pr-2 text-center font-bold text-zinc-700">
                        {idx + 1}
                      </td>
                      <td className="py-3 px-2">
                        <div className="font-semibold text-zinc-900 truncate max-w-[180px] sm:max-w-[220px]">
                          {course.course_name}
                        </div>
                        <div className="text-[11px] text-zinc-400">
                          {course.professor} · {course.category}
                        </div>
                      </td>
                      <td className="py-3 px-2 text-right font-mono font-semibold text-zinc-800">
                        {course.cart_add_count.toLocaleString()}
                      </td>
                      <td className="py-3 px-2 text-right font-mono text-zinc-600">
                        {course.paid_count.toLocaleString()}
                      </td>
                      <td className="py-3 pl-2 text-right">
                        <div className="flex flex-col items-end gap-1">
                          <span className="font-mono font-bold text-emerald-700">
                            {Number(course.conversion_rate).toFixed(1)}%
                          </span>
                          <div className="w-16 h-1.5 bg-zinc-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-emerald-500 rounded-full"
                              style={{
                                width: `${Math.min(100, Math.max(0, Number(course.conversion_rate)))}%`,
                              }}
                            />
                          </div>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* 최근 활동 10건 실시간 피드 (사용자, 행동, 대상, 시각) */}
        <div className="bg-white rounded-2xl border border-zinc-200 p-5 sm:p-6 shadow-xs flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-zinc-100 text-zinc-800 flex items-center justify-center">
                <Clock className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-base font-bold text-zinc-900">
                  최근 활동 10건 실시간 피드
                </h3>
                <p className="text-xs text-zinc-500">
                  최신 사용자 행동 로그 (한국 시간 기준)
                </p>
              </div>
            </div>
          </div>

          {recent_activities.length === 0 ? (
            <div className="flex-1 min-h-[240px] flex items-center justify-center text-xs text-zinc-400 border border-dashed border-zinc-200 rounded-xl">
              기록된 최근 활동이 없습니다.
            </div>
          ) : (
            <div className="overflow-x-auto -mx-2 px-2">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-zinc-200 text-[11px] font-semibold text-zinc-500">
                    <th className="py-2.5 pr-2">사용자</th>
                    <th className="py-2.5 px-2">행동</th>
                    <th className="py-2.5 px-2">대상</th>
                    <th className="py-2.5 pl-2 text-right">시각</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 text-xs">
                  {recent_activities.map((item) => {
                    const actionInfo = getActionDisplay(item.action);
                    return (
                      <tr
                        key={item.id}
                        className="hover:bg-zinc-50/80 transition-colors"
                      >
                        <td className="py-3 pr-2">
                          <div className="font-semibold text-zinc-900 truncate max-w-[110px]">
                            {item.user_name}
                          </div>
                          <div className="text-[11px] text-zinc-400 truncate max-w-[120px]">
                            {item.user_email}
                          </div>
                        </td>
                        <td className="py-3 px-2 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border ${actionInfo.badgeClass}`}
                          >
                            {actionInfo.label}
                          </span>
                        </td>
                        <td className="py-3 px-2">
                          <span className="text-zinc-700 truncate block max-w-[140px]">
                            {item.target || "-"}
                          </span>
                        </td>
                        <td className="py-3 pl-2 text-right font-mono text-[11px] text-zinc-500 whitespace-nowrap">
                          {formatKstDateTime(item.created_at)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
