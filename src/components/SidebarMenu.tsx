"use client";

import React, { useState } from "react";
import { COURSE_MENU_DATA } from "@/constants/coursesMenu";
import { AdminPasswordModal } from "@/components/AdminPasswordModal";
import {
  ChevronDown,
  Layers,
  BookOpen,
  GraduationCap,
  Sparkles,
  SlidersHorizontal,
  Bookmark,
  ShieldAlert,
} from "lucide-react";

interface SidebarMenuProps {
  selectedCategory?: string;
  selectedSubCategory?: string;
  onSelect?: (category: string, subCategory?: string) => void;
}

export function SidebarMenu({
  selectedCategory: initialCategory = "핵심교양",
  selectedSubCategory: initialSub = "",
  onSelect,
}: SidebarMenuProps) {
  // 열려있는 대메뉴(아코디언) 상태 관리 - 기본적으로 전체 열림
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    core: true,
    advanced: true,
    basic: true,
  });

  const [activeCategory, setActiveCategory] = useState<string>(initialCategory);
  const [activeSub, setActiveSub] = useState<string>(initialSub);
  const [isAdminModalOpen, setIsAdminModalOpen] = useState<boolean>(false);

  const toggleSection = (id: string) => {
    setOpenSections((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const handleSelect = (categoryName: string, subName?: string) => {
    setActiveCategory(categoryName);
    setActiveSub(subName || "");
    if (onSelect) {
      onSelect(categoryName, subName);
    }
  };

  const getCategoryIcon = (id: string) => {
    switch (id) {
      case "core":
        return <Sparkles className="w-4 h-4 text-amber-400/90" />;
      case "advanced":
        return <Layers className="w-4 h-4 text-sky-400/90" />;
      case "basic":
        return <BookOpen className="w-4 h-4 text-emerald-400/90" />;
      default:
        return <GraduationCap className="w-4 h-4 text-zinc-400" />;
    }
  };

  return (
    <aside className="w-72 min-w-72 bg-[#121214] text-zinc-200 rounded-2xl p-3.5 flex flex-col gap-3 shadow-2xl border border-zinc-800/90 font-sans select-none">
      {/* 헤더 섹션 */}
      <div className="flex items-center px-3 py-2 border-b border-zinc-800/80 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-xs font-bold tracking-wider text-zinc-100 uppercase">
            Courses Menu
          </span>
        </div>
      </div>

      {/* 전체 메뉴 목록 (이수구분 - 상위메뉴 & 이수영역 - 하위메뉴) */}
      <div className="flex-1 overflow-y-auto space-y-3 pr-1 scrollbar-thin scrollbar-thumb-zinc-700">
        {COURSE_MENU_DATA.map((menu) => {
          const isOpen = openSections[menu.id] ?? true;
          const isParentActive =
            activeCategory === menu.name && !activeSub;

          return (
            <div
              key={menu.id}
              className="bg-[#1c1c20] rounded-xl p-2 border border-zinc-800 shadow-sm transition-all"
            >
              {/* 상위 메뉴 Header */}
              <div
                className={`flex items-center justify-between px-3 py-2.5 rounded-lg cursor-pointer transition-all ${
                  isParentActive
                    ? "bg-zinc-700/80 text-white ring-1 ring-zinc-500/50 shadow-md"
                    : "hover:bg-zinc-800/70 text-zinc-200"
                }`}
                onClick={() => handleSelect(menu.name)}
              >
                <div className="flex items-center gap-2.5">
                  <div className="p-1 rounded-md bg-zinc-800/80 border border-zinc-700/50 flex items-center justify-center">
                    {getCategoryIcon(menu.id)}
                  </div>
                  <span className="text-sm font-semibold tracking-tight">
                    {menu.name}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-zinc-800/90 border border-zinc-700/40 text-zinc-300 font-medium">
                    {menu.subCategories.length}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleSection(menu.id);
                    }}
                    className="p-1 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-700/50 rounded transition-colors"
                  >
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform duration-200 ${
                        isOpen ? "" : "-rotate-90"
                      }`}
                    />
                  </button>
                </div>
              </div>

              {/* 하위 메뉴 리스트 (이수영역) - 각 항목 독립 카드형으로 구분 */}
              {isOpen && (
                <div className="mt-2 space-y-1.5 pt-2 border-t border-zinc-800/70">
                  {menu.subCategories.map((sub) => {
                    const isSelected =
                      activeCategory === menu.name &&
                      activeSub === sub.name;

                    return (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => handleSelect(menu.name, sub.name)}
                        className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium transition-all flex items-center justify-between group border ${
                          isSelected
                            ? "bg-zinc-100 text-zinc-950 border-white shadow-md font-semibold"
                            : "bg-[#242429] text-zinc-300 border-zinc-800/80 hover:bg-zinc-800 hover:text-white hover:border-zinc-700"
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`w-1.5 h-1.5 rounded-full transition-colors ${
                              isSelected
                                ? "bg-zinc-950"
                                : "bg-zinc-600 group-hover:bg-zinc-400"
                            }`}
                          />
                          <span className="truncate">{sub.name}</span>
                        </div>

                        {isSelected ? (
                          <span className="text-[10px] font-mono uppercase bg-zinc-900/10 px-1.5 py-0.5 rounded font-bold">
                            선택됨
                          </span>
                        ) : (
                          <span className="w-1.5 h-1.5 rounded-full bg-transparent group-hover:bg-zinc-500/40 transition-colors" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* 하단 상태 영역 */}
      <div className="pt-2 border-t border-zinc-800/80 flex flex-col gap-2">
        <div className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-[#1c1c20] border border-zinc-800 text-xs text-zinc-300 shadow-sm">
          <div className="flex items-center gap-2 text-zinc-400">
            <SlidersHorizontal className="w-3.5 h-3.5 text-zinc-400" />
            <span>선택 영역</span>
          </div>
          <span className="text-xs font-semibold text-zinc-100 truncate max-w-[120px] bg-zinc-800 px-2 py-0.5 rounded border border-zinc-700/60">
            {activeSub || activeCategory}
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            setActiveCategory("핵심교양");
            setActiveSub("");
            if (onSelect) onSelect("핵심교양", "");
          }}
          className="w-full py-2.5 px-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 hover:text-white text-xs font-medium transition-all flex items-center justify-center gap-2 border border-zinc-700/60 shadow-sm active:scale-[0.99]"
        >
          <Bookmark className="w-3.5 h-3.5" />
          <span>전체보기로 초기화</span>
        </button>

        {/* 맨 하단 관리자 메뉴 버튼 */}
        <div className="pt-1 flex justify-center">
          <button
            type="button"
            onClick={() => setIsAdminModalOpen(true)}
            className="text-[11px] text-zinc-400/60 hover:text-zinc-300 hover:opacity-100 opacity-60 transition-all duration-200 px-2 py-1 rounded cursor-pointer hover:bg-zinc-800/40"
          >
            관리자
          </button>
        </div>
      </div>

      {/* 관리자 비밀번호 입력 모달 */}
      <AdminPasswordModal
        isOpen={isAdminModalOpen}
        onClose={() => setIsAdminModalOpen(false)}
      />
    </aside>
  );
}
