"use client";

import React from "react";
import Link from "next/link";
import { Users, ArrowLeft } from "lucide-react";

export default function AdminUsersPage() {
  return (
    <div className="bg-white rounded-2xl border border-zinc-200 p-6 sm:p-8 shadow-xs space-y-4">
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-xl bg-zinc-100 text-zinc-800">
          <Users className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-zinc-900">회원 관리</h1>
          <p className="text-xs text-zinc-500">
            등록된 수강신청 사용자 계정 및 권한 목록
          </p>
        </div>
      </div>

      <div className="border border-dashed border-zinc-200 rounded-xl p-12 text-center text-zinc-400 text-sm">
        회원 데이터 연동 준비 중입니다.
      </div>
    </div>
  );
}
