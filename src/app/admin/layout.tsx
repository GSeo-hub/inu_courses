"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  ScrollText,
  ArrowLeft,
  LogOut,
  Shield,
  Clock,
  Menu,
  X,
} from "lucide-react";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  // 세션 남은 시간 (초 단위, 기본 2시간 = 7200초)
  const [timeLeft, setTimeLeft] = useState<number>(2 * 60 * 60);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // 세션 타이머 카운트다운
  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          alert("관리자 세션이 만료되었습니다. 다시 로그인해주세요.");
          router.push("/");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [router]);

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    if (hours > 0) {
      return `${hours}시간 ${minutes}분 ${secs}초`;
    }
    return `${minutes}분 ${secs}초`;
  };

  const handleLogout = async () => {
    if (isLoggingOut) return;
    if (!confirm("관리자 모드에서 로그아웃 하시겠습니까?")) return;

    try {
      setIsLoggingOut(true);
      await fetch("/api/admin/logout", {
        method: "POST",
      });
      router.push("/");
    } catch (err) {
      console.error("Logout failed:", err);
      router.push("/");
    } finally {
      setIsLoggingOut(false);
    }
  };

  // 메뉴 타이틀 매핑
  const getMenuTitle = () => {
    if (pathname === "/admin" || pathname === "/admin/dashboard")
      return "대시보드";
    if (pathname.startsWith("/admin/users")) return "회원 관리";
    if (pathname.startsWith("/admin/logs")) return "활동 로그";
    return "관리자 센터";
  };

  const navItems = [
    {
      title: "대시보드",
      href: "/admin",
      icon: LayoutDashboard,
      active: pathname === "/admin" || pathname === "/admin/dashboard",
    },
    {
      title: "회원 관리",
      href: "/admin/users",
      icon: Users,
      active: pathname.startsWith("/admin/users"),
    },
    {
      title: "활동 로그",
      href: "/admin/logs",
      icon: ScrollText,
      active: pathname.startsWith("/admin/logs"),
    },
  ];

  return (
    <div className="min-h-screen bg-[#f8f9fa] flex text-zinc-900 font-sans">
      {/* 1. 다크 사이드바 (데스크톱 및 모바일 서랍) */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-[#121214] text-zinc-200 border-r border-zinc-800 p-4 flex flex-col justify-between transition-transform duration-200 md:translate-x-0 ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex flex-col gap-6">
          {/* 사이드바 상단 로고 */}
          <div className="flex items-center justify-between px-2 pt-1 pb-3 border-b border-zinc-800">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-zinc-800 border border-zinc-700/80 flex items-center justify-center text-white shadow-xs">
                <Shield className="w-4 h-4 text-emerald-400" />
              </div>
              <div>
                <h1 className="text-sm font-bold text-white tracking-tight">
                  INU 관리자
                </h1>
                <p className="text-[10px] text-zinc-400 font-mono">
                  Course Admin
                </p>
              </div>
            </div>
            {/* 모바일 닫기 버튼 */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="p-1 text-zinc-400 hover:text-white md:hidden"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* 주 네비게이션 */}
          <nav className="flex flex-col gap-1.5">
            <span className="text-[11px] font-semibold text-zinc-300 px-2.5 mb-1 uppercase tracking-wider">
              메뉴
            </span>
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition-all ${
                    item.active
                      ? "bg-zinc-800 text-white font-semibold shadow-xs border border-zinc-700/60"
                      : "text-zinc-400 hover:bg-zinc-800/60 hover:text-zinc-200"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.title}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* 하단 시스템 및 복귀/로그아웃 액션 */}
        <div className="flex flex-col gap-2 pt-4 border-t border-zinc-800">
          <Link
            href="/"
            className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>메인으로 돌아가기</span>
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            disabled={isLoggingOut}
            className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium text-rose-400 hover:bg-rose-500/10 hover:text-rose-300 transition-colors text-left cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>로그아웃</span>
          </button>
        </div>
      </aside>

      {/* 모바일 사이드바 배경 백드롭 */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/60 backdrop-blur-xs md:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* 2. 본문 메인 영역 */}
      <div className="flex-1 md:pl-64 flex flex-col min-h-screen">
        {/* 상단 헤더 바 */}
        <header className="sticky top-0 z-20 h-16 bg-white/90 backdrop-blur-md border-b border-zinc-200/80 px-4 sm:px-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="p-2 -ml-2 rounded-lg text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 md:hidden"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h2 className="text-base sm:text-lg font-bold text-zinc-900 tracking-tight">
              {getMenuTitle()}
            </h2>
          </div>

          {/* 우측 뱃지 및 세션 남은 시간 표시 */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            {/* 관리자 모드 뱃지 */}
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/80 shadow-2xs">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>관리자 모드</span>
            </div>

            {/* 세션 남은 시간 */}
            <div className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-zinc-100 text-zinc-600 border border-zinc-200">
              <Clock className="w-3.5 h-3.5 text-zinc-500" />
              <span>세션: {formatTime(timeLeft)}</span>
            </div>
          </div>
        </header>

        {/* 본문 콘텐츠 페이지 */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="max-w-6xl mx-auto">{children}</div>
        </main>
      </div>
    </div>
  );
}
