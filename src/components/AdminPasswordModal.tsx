"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { X, Lock, KeyRound, AlertCircle, Loader2 } from "lucide-react";

interface AdminPasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AdminPasswordModal({
  isOpen,
  onClose,
}: AdminPasswordModalProps) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isShaking, setIsShaking] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isLoading) onClose();
    };
    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "hidden";
      setPassword("");
      setError(null);
      setIsLoading(false);
      setIsShaking(false);
      setTimeout(() => {
        inputRef.current?.focus();
      }, 50);
    }
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "auto";
    };
  }, [isOpen, onClose, isLoading]);

  if (!isOpen) return null;

  const triggerShake = () => {
    setIsShaking(true);
    setTimeout(() => {
      setIsShaking(false);
    }, 500);
  };

  const submitPassword = async (pwdToSubmit: string) => {
    if (isLoading) return;
    if (pwdToSubmit.length !== 4) return;

    try {
      setIsLoading(true);
      setError(null);

      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ password: pwdToSubmit }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "비밀번호가 올바르지 않습니다.");
        triggerShake();
        setPassword(""); // 실패 시 입력란 초기화
        setIsLoading(false);
        setTimeout(() => {
          inputRef.current?.focus();
        }, 50);
        return;
      }

      // 성공 시 /admin으로 이동
      onClose();
      router.push("/admin");
    } catch (err: any) {
      console.error("Admin login error:", err);
      setError("로그인 처리 중 오류가 발생했습니다.");
      triggerShake();
      setPassword(""); // 오류 시 입력란 초기화
      setIsLoading(false);
      setTimeout(() => {
        inputRef.current?.focus();
      }, 50);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // 숫자만 허용
    const val = e.target.value.replace(/\D/g, "").slice(0, 4);
    setPassword(val);
    if (error) setError(null);

    // 4자리가 입력되면 자동 제출
    if (val.length === 4) {
      submitPassword(val);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length === 4) {
      submitPassword(password);
    } else {
      setError("4자리 비밀번호를 입력해주세요.");
      triggerShake();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      {/* 배경 클릭 시 닫기 */}
      <div
        className="fixed inset-0 -z-10"
        onClick={() => {
          if (!isLoading) onClose();
        }}
      />

      {/* 모달 창 컨테이너 */}
      <div
        className={`relative w-full max-w-xs bg-white rounded-2xl shadow-2xl border border-zinc-200 overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col p-6 transition-transform ${
          isShaking ? "animate-shake" : ""
        }`}
      >
        {/* 닫기 버튼 */}
        <button
          type="button"
          onClick={onClose}
          disabled={isLoading}
          className="absolute top-4 right-4 p-1.5 rounded-full text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 transition-colors cursor-pointer disabled:opacity-50"
          aria-label="Close"
        >
          <X className="w-4 h-4" />
        </button>

        {/* 상단 안내 */}
        <div className="flex flex-col items-center text-center mb-5">
          <div className="w-12 h-12 rounded-full bg-zinc-100 border border-zinc-200/80 flex items-center justify-center mb-3 text-zinc-700 shadow-2xs">
            <Lock className="w-5 h-5 text-zinc-800" />
          </div>
          <h3 className="text-base font-bold text-zinc-900 tracking-tight">
            관리자 인증
          </h3>
          <p className="text-xs text-zinc-500 mt-1">
            숫자 4자리 비밀번호를 입력하세요.
          </p>
        </div>

        {/* 입력 폼 */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-zinc-400">
              <KeyRound className="w-4 h-4" />
            </div>
            <input
              ref={inputRef}
              type="password"
              inputMode="numeric"
              maxLength={4}
              pattern="[0-9]*"
              value={password}
              disabled={isLoading}
              onChange={handleChange}
              placeholder="••••"
              autoFocus
              className={`w-full pl-9 pr-3 py-2.5 text-center text-lg font-mono tracking-widest bg-zinc-50 border rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-zinc-900/10 transition-all text-zinc-900 placeholder:text-zinc-300 ${
                error
                  ? "border-rose-400 focus:border-rose-500 ring-rose-500/10"
                  : "border-zinc-300 focus:border-zinc-900"
              }`}
            />
          </div>

          {/* 에러 메시지 */}
          {error && (
            <div className="flex items-center gap-1.5 text-xs text-rose-500 px-0.5 justify-center text-center">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* 로딩 표시 */}
          {isLoading && (
            <div className="flex items-center justify-center gap-1.5 text-xs text-zinc-500 py-1">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-zinc-700" />
              <span>인증 확인 중...</span>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
