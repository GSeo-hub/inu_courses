"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { X, ShieldCheck, Sparkles, Loader2 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function LoginModal({ isOpen, onClose }: LoginModalProps) {
  const { signInWithGoogle } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "hidden";
      setIsSubmitting(false);
    }
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "auto";
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleGoogleLogin = async () => {
    try {
      setIsSubmitting(true);
      await signInWithGoogle();
    } catch (error) {
      console.error("Google sign-in error:", error);
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      {/* 바깥 배경 클릭 시 닫기 */}
      <div className="fixed inset-0 -z-10" onClick={onClose} />

      {/* 모달 창 */}
      <div className="relative w-full max-w-sm sm:max-w-md bg-white rounded-3xl shadow-2xl border border-zinc-200/90 overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col">
        {/* 상단 닫기 버튼 */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 z-20 p-2 rounded-full text-zinc-400 hover:text-zinc-900 bg-white/80 hover:bg-zinc-100 transition-colors shadow-2xs cursor-pointer"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        {/* 1. 상단 마스코트 이미지 배너 */}
        <div className="relative w-full h-44 bg-gradient-to-b from-zinc-100 to-zinc-50 flex items-center justify-center border-b border-zinc-100 overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(#e4e4e7_1px,transparent_1px)] [background-size:16px_16px] opacity-60" />
          <div className="relative w-32 h-32 rounded-2xl overflow-hidden shadow-md border-2 border-white bg-white">
            <Image
              src="/Mascot.jpg"
              alt="INU Mascot"
              fill
              className="object-cover"
              priority
            />
          </div>
        </div>

        {/* 2. 로그인 본문 */}
        <div className="p-6 sm:p-8 flex flex-col items-center text-center">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-zinc-100 text-zinc-700 text-xs font-semibold mb-3">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>인천대학교 교양과정</span>
          </div>

          <h2 className="text-2xl font-black text-zinc-900 tracking-tight">
            시작하기
          </h2>
          <p className="text-xs sm:text-sm text-zinc-500 mt-1.5 leading-relaxed max-w-xs">
            로그인과 회원가입을 따로 구분할 필요 없이, Google 계정으로 간편하게 시작하세요.
          </p>

          {/* 3. Google OAuth 로그인 버튼 */}
          <div className="w-full mt-7">
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={isSubmitting}
              className="w-full py-3.5 px-5 bg-white hover:bg-zinc-50 active:scale-[0.98] border border-zinc-300 text-zinc-800 text-sm font-bold rounded-2xl transition-all shadow-sm flex items-center justify-center gap-3 cursor-pointer group disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin text-zinc-600" />
                  <span>Google 연결 중...</span>
                </>
              ) : (
                <>
                  <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                    />
                  </svg>
                  <span className="group-hover:text-zinc-950 transition-colors">
                    Google 계정으로 계속하기
                  </span>
                </>
              )}
            </button>
          </div>

          <div className="mt-6 flex items-center gap-1.5 text-[11px] text-zinc-400">
            <ShieldCheck className="w-3.5 h-3.5 text-zinc-400" />
            <span>안전한 Google OAuth 인증을 통해 로그인됩니다</span>
          </div>
        </div>
      </div>
    </div>
  );
}
