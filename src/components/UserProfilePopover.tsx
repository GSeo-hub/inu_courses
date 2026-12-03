"use client";

import React, { useState } from "react";
import Image from "next/image";
import { useAuth } from "@/contexts/AuthContext";
import { useCart } from "@/contexts/CartContext";
import { LogOut, User as UserIcon, Mail, ReceiptText } from "lucide-react";

export function UserProfilePopover() {
  const { user, signOut } = useAuth();
  const { openOrdersDialog } = useCart();
  const [isOpen, setIsOpen] = useState(false);

  if (!user) return null;

  // 구글 사용자 메타데이터 파싱
  const metadata = user.user_metadata || {};
  const avatarUrl = metadata.avatar_url || metadata.picture;
  const fullName = metadata.full_name || metadata.name || user.email?.split("@")[0] || "사용자";
  const email = user.email || "";

  return (
    <div
      className="relative"
      onMouseEnter={() => setIsOpen(true)}
      onMouseLeave={() => setIsOpen(false)}
    >
      {/* 프로필 아바타 버튼 */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex items-center gap-2 p-1 pl-1.5 pr-2.5 rounded-full bg-white border border-zinc-200/90 shadow-2xs hover:border-zinc-300 transition-all cursor-pointer group"
      >
        <div className="relative w-7 h-7 rounded-full overflow-hidden bg-zinc-100 border border-zinc-200 flex items-center justify-center">
          {avatarUrl ? (
            <Image
              src={avatarUrl}
              alt={fullName}
              fill
              className="object-cover"
              referrerPolicy="no-referrer"
            />
          ) : (
            <UserIcon className="w-4 h-4 text-zinc-500" />
          )}
        </div>
        <span className="text-xs font-bold text-zinc-800 max-w-[100px] truncate group-hover:text-zinc-950">
          {fullName}
        </span>
      </button>

      {/* 호버/클릭 시 노출되는 팝오버 창 */}
      {isOpen && (
        <div className="absolute right-0 top-full pt-1.5 z-50 animate-in fade-in zoom-in-95 duration-150">
          <div className="w-64 bg-white rounded-2xl shadow-xl border border-zinc-200/90 p-3 flex flex-col gap-2">
            {/* 프로필 정보 요약 */}
            <div className="flex items-center gap-3 p-2 rounded-xl bg-zinc-50/80 border border-zinc-100">
              <div className="relative w-9 h-9 rounded-full overflow-hidden bg-white border border-zinc-200 shrink-0">
                {avatarUrl ? (
                  <Image
                    src={avatarUrl}
                    alt={fullName}
                    fill
                    className="object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <UserIcon className="w-5 h-5 text-zinc-500 m-auto mt-2" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-zinc-900 truncate">{fullName}</p>
                <p className="text-[11px] text-zinc-500 truncate flex items-center gap-1 mt-0.5">
                  <Mail className="w-3 h-3 shrink-0 text-zinc-400" />
                  <span className="truncate">{email}</span>
                </p>
              </div>
            </div>

            {/* 주문내역 메뉴 항목 */}
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                openOrdersDialog();
              }}
              className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold text-zinc-700 hover:text-zinc-950 hover:bg-zinc-100 transition-all cursor-pointer"
            >
              <span>주문내역</span>
              <ReceiptText className="w-3.5 h-3.5 text-zinc-500" />
            </button>

            {/* 로그아웃 (Sign Out) 버튼 */}
            <button
              type="button"
              onClick={async () => {
                await signOut();
                setIsOpen(false);
              }}
              className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold text-red-600 hover:text-red-700 hover:bg-red-50/80 transition-all cursor-pointer"
            >
              <span>Sign out (로그아웃)</span>
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
