"use client";

import React, { useState } from "react";
import { Course } from "@/types/course";
import {
  ShoppingCart,
  ArrowUpRight,
  Clock,
  MapPin,
  User,
  Award,
  Users,
  BookOpen,
  DollarSign,
  Check,
} from "lucide-react";
import { CourseDetailModal } from "@/components/CourseDetailModal";
import { useCart } from "@/contexts/CartContext";

interface CourseCardProps {
  course: Course;
}

export function CourseCard({ course }: CourseCardProps) {
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const { isInCart, toggleCart } = useCart();

  const courseName = course.교과목명 || "과목명 없음";
  const professor = course.담당교수 || "담당교수 미정";
  const credits = course.학점 !== undefined && course.학점 !== null ? `${course.학점}학점` : "-";
  const capacity = course.정원 !== undefined && course.정원 !== null ? `${course.정원}명` : "-";
  const grading = course.성적평가 || "상대평가";
  const price =
    course.수강가격 !== undefined && course.수강가격 !== null
      ? `${course.수강가격.toLocaleString()}원`
      : "-";
  const scheduleTime = course["시간표(교시)"] || course["시간표(시간)"] || "시간 미정";
  const location = course.강의실 || "강의실 미정";

  const inCart = isInCart(course.순번);

  return (
    <>
      <div className="bg-white rounded-2xl border border-zinc-200/90 shadow-[0_2px_8px_rgba(0,0,0,0.04)] hover:shadow-lg hover:border-zinc-300 transition-all duration-200 flex flex-col justify-between overflow-hidden group">
        {/* 1. 상단 카드 헤더 & 교과목명 영역 */}
        <div className="p-4 sm:p-5 flex-1 flex flex-col">
          {/* 상단 라벨(이수구분/영역) & '자세히' 버튼 */}
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider truncate bg-zinc-100 px-2 py-0.5 rounded-md">
              {course.이수영역 || course.이수구분 || "교양"}
            </span>
            <button
              type="button"
              onClick={() => setIsDetailOpen(true)}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-zinc-700 hover:text-zinc-950 bg-zinc-100 hover:bg-zinc-200/90 px-2.5 py-1 rounded-full transition-colors shrink-0 shadow-2xs cursor-pointer active:scale-95"
            >
              <span>자세히</span>
              <ArrowUpRight className="w-3 h-3 text-zinc-500" />
            </button>
          </div>

          {/* 1) 교과목명 (design_ref2 메인 타이틀) */}
          <h3 className="text-xl sm:text-2xl font-black text-zinc-900 tracking-tight leading-snug line-clamp-2 mt-1 mb-2.5">
            {courseName}
          </h3>

          {/* 2) 담당교수 배지 (design_ref2의 Status Badge 디자인) */}
          <div className="mb-4">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-zinc-200 bg-white text-xs font-semibold text-zinc-800 shadow-2xs">
              <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0 animate-pulse" />
              <User className="w-3.5 h-3.5 text-zinc-500" />
              <span>{professor} 교수</span>
            </div>
          </div>

          {/* 3) 상세 스펙 박스 (학점, 정원, 수강가격, 성적평가) - design_ref2 스펙 테이블 */}
          <div className="bg-zinc-50 rounded-xl p-3.5 border border-zinc-100 flex flex-col gap-2 text-xs mt-auto">
            {/* 학점 */}
            <div className="flex items-center justify-between">
              <span className="text-zinc-500 flex items-center gap-1.5">
                <Award className="w-3.5 h-3.5 text-zinc-400" />
                학점
              </span>
              <span className="font-bold text-zinc-900">{credits}</span>
            </div>

            {/* 정원 */}
            <div className="flex items-center justify-between">
              <span className="text-zinc-500 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-zinc-400" />
                수강 정원
              </span>
              <span className="font-bold text-zinc-900">{capacity}</span>
            </div>

            {/* 수강가격 */}
            <div className="flex items-center justify-between">
              <span className="text-zinc-500 flex items-center gap-1.5">
                <DollarSign className="w-3.5 h-3.5 text-emerald-600" />
                수강가격
              </span>
              <span className="font-bold text-emerald-700">{price}</span>
            </div>

            {/* 성적평가 */}
            <div className="pt-2 border-t border-zinc-200/60 flex items-center justify-between">
              <span className="text-zinc-500 flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-zinc-400" />
                성적평가
              </span>
              <span className="font-bold text-zinc-950 bg-white px-2 py-0.5 rounded border border-zinc-200 text-[11px]">
                {grading}
              </span>
            </div>
          </div>
        </div>

        {/* 4) 시간표 및 강의실 안내 영역 */}
        <div className="px-4 sm:px-5 py-3 border-t border-zinc-100 bg-white flex flex-col gap-1.5 text-xs text-zinc-600">
          <div className="flex items-center gap-2">
            <Clock className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
            <span className="font-medium text-zinc-800 truncate" title={scheduleTime}>
              {scheduleTime}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
            <span className="text-zinc-500 truncate text-[11px]" title={location}>
              {location}
            </span>
          </div>
        </div>

        {/* 5) 카드 하단: '장바구니 담기' / '담김 ✓' 토글 버튼 */}
        <div className="p-3 sm:p-4 pt-1 bg-white">
          <button
            type="button"
            onClick={() => toggleCart(course)}
            className={`w-full py-2.5 px-4 text-xs sm:text-sm font-semibold rounded-xl transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] ${
              inCart
                ? "bg-zinc-100 text-zinc-900 border border-zinc-300 hover:bg-zinc-200/80"
                : "bg-zinc-900 hover:bg-zinc-800 text-white"
            }`}
          >
            {inCart ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600 stroke-[3]" />
                <span className="font-bold">담김 ✓</span>
              </>
            ) : (
              <>
                <ShoppingCart className="w-3.5 h-3.5" />
                <span>장바구니 담기</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* '자세히' 버튼 클릭 시 나타나는 상세 명세 팝업 모달 */}
      <CourseDetailModal
        course={course}
        isOpen={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
      />
    </>
  );
}
