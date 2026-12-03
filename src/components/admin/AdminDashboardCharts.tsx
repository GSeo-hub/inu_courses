"use client";

import React, { useEffect, useState } from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import type { AdminStatsResponse } from "@/app/api/admin/stats/route";
import { getActionDisplay } from "@/lib/admin/actionLabels";

interface AdminDashboardChartsProps {
  dailyTrend: AdminStatsResponse["daily_trend"];
  actionCounts: AdminStatsResponse["action_counts"];
  hourlyActivity: AdminStatsResponse["hourly_activity"];
}

export function AdminDashboardCharts({
  dailyTrend,
  actionCounts,
  hourlyActivity,
}: AdminDashboardChartsProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const formattedActions = actionCounts.map((item) => ({
    ...item,
    actionLabel: getActionDisplay(item.action).label,
  }));

  if (!mounted) {
    return (
      <div className="space-y-6">
        <div className="bg-white rounded-2xl border border-zinc-200 p-6 h-[340px] animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-zinc-200 p-6 h-[320px] animate-pulse" />
          <div className="bg-white rounded-2xl border border-zinc-200 p-6 h-[320px] animate-pulse" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 1. 최근 14일 일별 활동 회원 수와 결제 건수 라인 차트 */}
      <div className="bg-white rounded-2xl border border-zinc-200 p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
          <div>
            <h3 className="text-base font-bold text-zinc-900">
              최근 14일 일별 추이 (한국 시간)
            </h3>
            <p className="text-xs text-zinc-500 mt-0.5">
              일별 활동 회원 수(DAU)와 결제완료 건수 변화
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs text-zinc-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-zinc-900" />
              활동 회원 수
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              결제완료 건수
            </span>
          </div>
        </div>

        <div className="w-full h-[280px]">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <LineChart
              data={dailyTrend}
              margin={{ top: 10, right: 16, left: -12, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#f4f4f5" />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: "#71717a" }}
                tickLine={false}
                axisLine={{ stroke: "#e4e4e7" }}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 11, fill: "#71717a" }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#ffffff",
                  border: "1px solid #e4e4e7",
                  borderRadius: "12px",
                  fontSize: "12px",
                  boxShadow: "0 4px 12px rgba(0, 0, 0, 0.08)",
                }}
                labelFormatter={(label, payload) => {
                  const fullDate = payload?.[0]?.payload?.date;
                  return fullDate ? `${fullDate} (${label})` : String(label);
                }}
              />
              <Legend
                wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }}
              />
              <Line
                type="monotone"
                dataKey="active_users"
                name="활동 회원 수 (명)"
                stroke="#18181b"
                strokeWidth={2.5}
                dot={{ r: 3, fill: "#18181b" }}
                activeDot={{ r: 5 }}
              />
              <Line
                type="monotone"
                dataKey="payment_count"
                name="결제완료 건수 (건)"
                stroke="#10b981"
                strokeWidth={2.5}
                dot={{ r: 3, fill: "#10b981" }}
                activeDot={{ r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 2 & 3. 행동 유형별 건수 & 시간대별(0~23시) 활동량 막대 차트 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 행동 유형별(action) 건수 막대 차트 */}
        <div className="bg-white rounded-2xl border border-zinc-200 p-5 sm:p-6 shadow-xs">
          <div className="mb-5">
            <h3 className="text-base font-bold text-zinc-900">
              행동 유형별 건수
            </h3>
            <p className="text-xs text-zinc-500 mt-0.5">
              전체 누적 활동 로그의 행동(action)별 분포
            </p>
          </div>

          {formattedActions.length === 0 ? (
            <div className="h-[260px] flex items-center justify-center text-xs text-zinc-400 border border-dashed border-zinc-200 rounded-xl">
              기록된 활동 로그가 아직 없습니다.
            </div>
          ) : (
            <div className="w-full h-[260px]">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <BarChart
                  data={formattedActions}
                  margin={{ top: 10, right: 12, left: -12, bottom: 28 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#f4f4f5" vertical={false} />
                  <XAxis
                    dataKey="actionLabel"
                    tick={{ fontSize: 10, fill: "#71717a" }}
                    tickLine={false}
                    axisLine={{ stroke: "#e4e4e7" }}
                    interval={0}
                    angle={-25}
                    textAnchor="end"
                    height={55}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: "#71717a" }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#ffffff",
                      border: "1px solid #e4e4e7",
                      borderRadius: "12px",
                      fontSize: "12px",
                      boxShadow: "0 4px 12px rgba(0, 0, 0, 0.08)",
                    }}
                    formatter={(value) => [`${Number(value ?? 0).toLocaleString()}건`, "발생 건수"]}
                  />
                  <Bar
                    dataKey="count"
                    name="건수"
                    fill="#18181b"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={36}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* 시간대별(0~23시) 활동량 막대 차트 */}
        <div className="bg-white rounded-2xl border border-zinc-200 p-5 sm:p-6 shadow-xs">
          <div className="mb-5">
            <h3 className="text-base font-bold text-zinc-900">
              시간대별 활동량 (0~23시)
            </h3>
            <p className="text-xs text-zinc-500 mt-0.5">
              한국 시간(KST) 기준 시간대별 전체 활동 건수
            </p>
          </div>

          <div className="w-full h-[260px]">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <BarChart
                data={hourlyActivity}
                margin={{ top: 10, right: 12, left: -12, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#f4f4f5" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 10, fill: "#71717a" }}
                  tickLine={false}
                  axisLine={{ stroke: "#e4e4e7" }}
                  interval={2}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: "#71717a" }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#ffffff",
                    border: "1px solid #e4e4e7",
                    borderRadius: "12px",
                    fontSize: "12px",
                    boxShadow: "0 4px 12px rgba(0, 0, 0, 0.08)",
                  }}
                  formatter={(value) => [`${Number(value ?? 0).toLocaleString()}건`, "활동량"]}
                />
                <Bar
                  dataKey="count"
                  name="활동 건수"
                  fill="#3f3f46"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={20}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
