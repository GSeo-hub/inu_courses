"use client";

import React, { useState } from "react";
import { Search, ChevronDown, Filter, X, User } from "lucide-react";
import { COURSE_MENU_DATA } from "@/constants/coursesMenu";

export type SearchFieldType = "courseName" | "professor";

export interface SearchState {
  category: string;
  subCategory: string;
  searchField: SearchFieldType;
  keyword: string;
}

const DEFAULT_SEARCH_STATE: SearchState = {
  category: "",
  subCategory: "",
  searchField: "courseName",
  keyword: "",
};

interface CourseSearchBarProps {
  searchState?: SearchState;
  onSearchChange?: (newState: Partial<SearchState>) => void;
  onResetSearch?: () => void;
}

export function CourseSearchBar({
  searchState: controlledSearchState,
  onSearchChange,
  onResetSearch,
}: CourseSearchBarProps) {
  // uncontrolled fallback state
  const [internalState, setInternalState] = useState<SearchState>(DEFAULT_SEARCH_STATE);

  const searchState = controlledSearchState || internalState;

  const handleStateChange = (newState: Partial<SearchState>) => {
    if (onSearchChange) {
      onSearchChange(newState);
    } else {
      setInternalState((prev) => ({ ...prev, ...newState }));
    }
  };

  const handleReset = () => {
    if (onResetSearch) {
      onResetSearch();
    } else {
      setInternalState(DEFAULT_SEARCH_STATE);
    }
  };

  const currentCategoryData = COURSE_MENU_DATA.find(
    (c) => c.name === (searchState?.category || "")
  );

  const category = searchState?.category || "";
  const subCategory = searchState?.subCategory || "";
  const searchField = searchState?.searchField || "courseName";
  const keyword = searchState?.keyword || "";

  const hasSearchFilter =
    keyword.trim() !== "" ||
    (category !== "" && category !== "전체 이수구분") ||
    (subCategory !== "" && subCategory !== "전체 이수영역") ||
    searchField !== "courseName";

  return (
    <div className="bg-white rounded-2xl border border-zinc-200/90 p-3 sm:p-4 shadow-sm mb-8">
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-2.5">
        {/* 필터 1: 이수구분 선택 */}
        <div className="relative min-w-[140px]">
          <select
            value={category || "전체 이수구분"}
            onChange={(e) => {
              const val = e.target.value;
              handleStateChange({
                category: val === "전체 이수구분" ? "" : val,
                subCategory: "",
              });
            }}
            className="w-full appearance-none bg-zinc-50 border border-zinc-200 text-zinc-800 text-xs sm:text-sm font-medium rounded-xl px-3.5 py-2.5 pr-8 focus:outline-none focus:ring-2 focus:ring-zinc-950/20 focus:border-zinc-950 transition-all cursor-pointer"
          >
            <option value="전체 이수구분">전체 이수구분</option>
            {COURSE_MENU_DATA.map((cat) => (
              <option key={cat.id} value={cat.name}>
                {cat.name}
              </option>
            ))}
          </select>
          <ChevronDown className="w-4 h-4 text-zinc-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>

        {/* 필터 2: 이수영역 선택 */}
        <div className="relative min-w-[155px]">
          <select
            value={subCategory || "전체 이수영역"}
            onChange={(e) => {
              const val = e.target.value;
              handleStateChange({
                subCategory: val === "전체 이수영역" ? "" : val,
              });
            }}
            disabled={!currentCategoryData}
            className="w-full appearance-none bg-zinc-50 border border-zinc-200 text-zinc-800 text-xs sm:text-sm font-medium rounded-xl px-3.5 py-2.5 pr-8 focus:outline-none focus:ring-2 focus:ring-zinc-950/20 focus:border-zinc-950 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <option value="전체 이수영역">전체 이수영역</option>
            {currentCategoryData?.subCategories.map((sub) => (
              <option key={sub.id} value={sub.name}>
                {sub.name}
              </option>
            ))}
          </select>
          <ChevronDown className="w-4 h-4 text-zinc-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>

        {/* 필터 3: 검색 대상 기준 (교과목명 vs 교수명) 옵션 */}
        <div className="relative min-w-[125px]">
          <select
            value={searchField}
            onChange={(e) =>
              handleStateChange({ searchField: e.target.value as SearchFieldType })
            }
            className="w-full appearance-none bg-zinc-50 border border-zinc-200 text-zinc-800 text-xs sm:text-sm font-semibold rounded-xl px-3.5 py-2.5 pr-8 focus:outline-none focus:ring-2 focus:ring-zinc-950/20 focus:border-zinc-950 transition-all cursor-pointer"
          >
            <option value="courseName">교과목명</option>
            <option value="professor">교수명</option>
          </select>
          <ChevronDown className="w-4 h-4 text-zinc-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>

        {/* 검색 인풋 (교과목명 또는 교수명 입력) */}
        <div className="relative flex-1">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
            {searchField === "professor" ? (
              <User className="w-4 h-4 text-zinc-400" />
            ) : (
              <Search className="w-4 h-4 text-zinc-400" />
            )}
          </div>
          <input
            type="text"
            value={keyword}
            onChange={(e) => handleStateChange({ keyword: e.target.value })}
            placeholder={
              searchField === "professor"
                ? "교수명 일부를 입력하세요 (예: 윤영규, 김, 이)"
                : "교과목명 일부를 입력하세요 (예: 미학, 과학, 영어)"
            }
            className="w-full pl-10 pr-10 py-2.5 bg-zinc-50 border border-zinc-200 text-zinc-900 placeholder-zinc-400 text-xs sm:text-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-zinc-950/20 focus:border-zinc-950 transition-all"
          />
          {keyword && (
            <button
              type="button"
              onClick={() => handleStateChange({ keyword: "" })}
              className="absolute inset-y-0 right-0 pr-3 flex items-center text-zinc-400 hover:text-zinc-600 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* 검색 초기화 버튼 */}
        {hasSearchFilter && (
          <button
            type="button"
            onClick={handleReset}
            className="px-4 py-2.5 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 text-xs sm:text-sm font-semibold rounded-xl transition-all shadow-2xs flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            <span>초기화</span>
          </button>
        )}
      </div>
    </div>
  );
}
