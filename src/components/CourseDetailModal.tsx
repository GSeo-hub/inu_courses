"use client";

import React, { useEffect } from "react";
import { Course } from "@/types/course";
import { X, User, Award, Users, DollarSign, ShoppingCart, Check } from "lucide-react";
import { useCart } from "@/contexts/CartContext";

interface CourseDetailModalProps {
  course: Course | null;
  isOpen: boolean;
  onClose: () => void;
}

export function CourseDetailModal({ course, isOpen, onClose }: CourseDetailModalProps) {
  const { isInCart, toggleCart } = useCart();

  // ESC 키 누르면 모달 닫기
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "hidden";
    }
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "auto";
    };
  }, [isOpen, onClose]);

  if (!isOpen || !course) return null;

  const inCart = isInCart(course.순번);

  // '이수구분'부터 '원어강의'까지의 필드 정의
  const detailFields: { key: keyof Course; label: string; format?: (val: any) => string }[] = [
    { key: "이수구분", label: "이수구분" },
    { key: "이수영역", label: "이수영역" },
    { key: "학수번호", label: "학수번호" },
    { key: "교과목명", label: "교과목명" },
    { key: "교과목명(영문)", label: "교과목명 (영문)" },
    { key: "담당교수", label: "담당교수" },
    { key: "강의실", label: "강의실" },
    { key: "시간표(교시)", label: "시간표 (교시)" },
    { key: "시간표(시간)", label: "시간표 (시간)" },
    { key: "교시유형", label: "교시유형" },
    {
      key: "수강가격",
      label: "수강가격",
      format: (v) => (v !== undefined && v !== null ? `${Number(v).toLocaleString()}원` : "-"),
    },
    {
      key: "단가",
      label: "단가",
      format: (v) => (v !== undefined && v !== null ? `${Number(v).toLocaleString()}원` : "-"),
    },
    { key: "학점", label: "학점", format: (v) => `${v}학점` },
    { key: "시수", label: "시수", format: (v) => `${v}시간` },
    { key: "이론", label: "이론", format: (v) => `${v}시간` },
    { key: "실습", label: "실습", format: (v) => `${v}시간` },
    { key: "정원", label: "정원", format: (v) => `${v}명` },
    { key: "수업구분", label: "수업구분" },
    { key: "수업유형", label: "수업유형" },
    { key: "성적평가", label: "성적평가" },
    { key: "원어강의", label: "원어강의" },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      {/* 바깥 배경 클릭 시 닫기 */}
      <div className="fixed inset-0 -z-10" onClick={onClose} />

      {/* 모달 창 본문 */}
      <div className="relative w-full max-w-2xl max-h-[90vh] bg-white rounded-3xl shadow-2xl border border-zinc-200/90 flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
        {/* 모달 상단 헤더 */}
        <div className="flex items-start justify-between p-6 pb-4 border-b border-zinc-100 bg-zinc-50/70">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-zinc-900 text-white">
                {course.이수구분 || "교양"}
              </span>
              {course.이수영역 && (
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-zinc-200 text-zinc-700">
                  {course.이수영역}
                </span>
              )}
              {course.학수번호 && (
                <span className="text-xs font-mono text-zinc-400">
                  #{course.학수번호}
                </span>
              )}
            </div>
            <h2 className="text-2xl font-black text-zinc-900 tracking-tight">
              {course.교과목명}
            </h2>
            {course["교과목명(영문)"] && (
              <p className="text-xs text-zinc-500 font-medium tracking-wide mt-0.5 uppercase">
                {course["교과목명(영문)"]}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full text-zinc-400 hover:text-zinc-900 hover:bg-zinc-200/80 transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 모달 내용 스크롤 영역 */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-thin scrollbar-thumb-zinc-300">
          {/* 주요 하이라이트 요약 박스 */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-zinc-50 rounded-2xl p-3 border border-zinc-200/80">
              <span className="text-[11px] font-semibold text-zinc-500 flex items-center gap-1 mb-1">
                <User className="w-3.5 h-3.5 text-zinc-400" />
                담당교수
              </span>
              <span className="text-sm font-bold text-zinc-900">{course.담당교수 || "-"}</span>
            </div>
            <div className="bg-zinc-50 rounded-2xl p-3 border border-zinc-200/80">
              <span className="text-[11px] font-semibold text-zinc-500 flex items-center gap-1 mb-1">
                <Award className="w-3.5 h-3.5 text-zinc-400" />
                학점 / 시수
              </span>
              <span className="text-sm font-bold text-zinc-900">{course.학점}학점 ({course.시수}시수)</span>
            </div>
            <div className="bg-zinc-50 rounded-2xl p-3 border border-zinc-200/80">
              <span className="text-[11px] font-semibold text-zinc-500 flex items-center gap-1 mb-1">
                <Users className="w-3.5 h-3.5 text-zinc-400" />
                정원
              </span>
              <span className="text-sm font-bold text-zinc-900">{course.정원}명</span>
            </div>
            <div className="bg-emerald-50/70 rounded-2xl p-3 border border-emerald-200/80">
              <span className="text-[11px] font-semibold text-emerald-700 flex items-center gap-1 mb-1">
                <DollarSign className="w-3.5 h-3.5 text-emerald-600" />
                수강가격
              </span>
              <span className="text-sm font-black text-emerald-900">
                {course.수강가격 !== undefined && course.수강가격 !== null
                  ? `${course.수강가격.toLocaleString()}원`
                  : "-"}
              </span>
            </div>
          </div>

          {/* 전체 상세 정보 테이블 ('이수구분' ~ '원어강의') */}
          <div>
            <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-wider mb-3">
              교과목 전체 상세 명세
            </h3>
            <div className="bg-zinc-50/80 rounded-2xl border border-zinc-200 overflow-hidden divide-y divide-zinc-200/70">
              {detailFields.map(({ key, label, format }) => {
                const rawVal = course[key];
                const displayVal = format
                  ? format(rawVal)
                  : rawVal !== null && rawVal !== undefined && String(rawVal).trim() !== ""
                  ? String(rawVal)
                  : "-";

                return (
                  <div
                    key={key}
                    className="flex flex-col sm:flex-row sm:items-center justify-between px-4 py-2.5 text-xs hover:bg-zinc-100/60 transition-colors"
                  >
                    <span className="font-semibold text-zinc-500 sm:w-36 shrink-0">
                      {label}
                    </span>
                    <span className="font-medium text-zinc-900 text-left sm:text-right break-words mt-0.5 sm:mt-0 flex-1">
                      {displayVal}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* 모달 하단 액션 바 */}
        <div className="p-4 px-6 border-t border-zinc-100 bg-zinc-50 flex items-center justify-between gap-3">
          {/* 장바구니 담기 / 담김 토글 버튼 */}
          <button
            type="button"
            onClick={() => toggleCart(course)}
            className={`py-2.5 px-5 text-xs sm:text-sm font-semibold rounded-xl transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer active:scale-95 ${
              inCart
                ? "bg-zinc-100 text-zinc-900 border border-zinc-300 hover:bg-zinc-200"
                : "bg-zinc-900 hover:bg-zinc-800 text-white"
            }`}
          >
            {inCart ? (
              <>
                <Check className="w-4 h-4 text-emerald-600 stroke-[3]" />
                <span className="font-bold">담김 ✓</span>
              </>
            ) : (
              <>
                <ShoppingCart className="w-4 h-4" />
                <span>장바구니 담기</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl border border-zinc-200 bg-white hover:bg-zinc-100 text-xs font-semibold text-zinc-700 transition-colors shadow-2xs cursor-pointer"
          >
            닫기
          </button>
        </div>
      </div>
    </div>
  );
}
