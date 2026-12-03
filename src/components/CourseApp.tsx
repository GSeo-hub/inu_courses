"use client";

import React, { useState, useMemo, useEffect } from "react";
import { Course } from "@/types/course";
import { SidebarMenu } from "@/components/SidebarMenu";
import { CourseSearchBar, SearchState } from "@/components/CourseSearchBar";
import { CourseCard } from "@/components/CourseCard";
import { LoginModal } from "@/components/LoginModal";
import { CartDrawer } from "@/components/CartDrawer";
import { OrdersDialog } from "@/components/OrdersDialog";
import { UserProfilePopover } from "@/components/UserProfilePopover";
import { useAuth } from "@/contexts/AuthContext";
import { useCart } from "@/contexts/CartContext";
import {
  BookOpen,
  Sparkles,
  Layers,
  RefreshCw,
  LayoutGrid,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Plus,
  Search,
  LogIn,
  User,
  ShoppingCart,
  ReceiptText,
} from "lucide-react";

interface CourseAppProps {
  initialCourses: Course[];
}

// 4개씩 6줄 = 한 페이지당 24개
const ITEMS_PER_PAGE = 24;

// Fisher-Yates 셔플 알고리즘
function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export function CourseApp({ initialCourses }: CourseAppProps) {
  // 클라이언트 마운트 여부 (서버 SSR과 클라이언트 Hydration 불일치 방지)
  const [mounted, setMounted] = useState<boolean>(false);

  // 선택된 카테고리 상태 (좌측 메뉴 또는 '+' 기호 클릭)
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [selectedSubCategory, setSelectedSubCategory] = useState<string>("");

  // 상단 검색창 상태 (이수구분, 이수영역, 검색필드: 교과목명/교수명, 키워드)
  const [searchState, setSearchState] = useState<SearchState>({
    category: "",
    subCategory: "",
    searchField: "courseName",
    keyword: "",
  });

  // 현재 페이지 번호 (1부터 시작)
  const [currentPage, setCurrentPage] = useState<number>(1);
  // 새로고침용 랜덤 시드 상태
  const [randomSeed, setRandomSeed] = useState<number>(0);

  // 로그인 모달 상태 & 글로벌 AuthContext 및 CartContext 연동
  const { user, isLoading: isAuthLoading } = useAuth();
  const {
    cartItems,
    isLoginModalOpen,
    openLoginModal,
    closeLoginModal,
    isOrdersDialogOpen,
    openOrdersDialog,
    closeOrdersDialog,
  } = useCart();
  // 장바구니 드로어 열림 상태
  const [isCartDrawerOpen, setIsCartDrawerOpen] = useState<boolean>(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // 검색창 입력 변경 핸들러
  const handleSearchChange = (newState: Partial<SearchState>) => {
    setSearchState((prev) => ({ ...prev, ...newState }));
    setCurrentPage(1);
  };

  const handleResetSearch = () => {
    setSearchState({
      category: "",
      subCategory: "",
      searchField: "courseName",
      keyword: "",
    });
    setCurrentPage(1);
  };

  // 좌측 사이드바 메뉴나 '+' 링크 선택 시
  const handleSelectMenu = (category: string, subCategory?: string) => {
    setSelectedCategory(category);
    setSelectedSubCategory(subCategory || "");
    // 검색창에도 선택된 카테고리 동기화
    setSearchState((prev) => ({
      ...prev,
      category,
      subCategory: subCategory || "",
    }));
    setCurrentPage(1);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleReset = () => {
    setSelectedCategory("");
    setSelectedSubCategory("");
    handleResetSearch();
    setCurrentPage(1);
    setRandomSeed((prev) => prev + 1);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  // 검색 키워드 또는 필터 조건 활성화 여부
  const isSearchActive =
    searchState.keyword.trim() !== "" ||
    searchState.category !== "" ||
    searchState.subCategory !== "";

  // 1. 검색 또는 메뉴 선택에 따른 필터링 결과 (4개씩 6줄 = 24개 페이징)
  const allFilteredCourses = useMemo(() => {
    const activeCat = searchState.category || selectedCategory;
    const activeSub = searchState.subCategory || selectedSubCategory;
    const kw = searchState.keyword.trim().toLowerCase();

    // 검색이나 메뉴 선택이 둘 다 없으면 필터링 목록은 빈 배열 (기본 3섹션 모드)
    if (!activeCat && !activeSub && !kw) return [];

    let list = initialCourses.filter((c) => {
      // 1) 이수구분 매칭
      if (activeCat) {
        const matchCat =
          c.이수구분 === activeCat ||
          (activeCat === "기초교양" && c.이수영역 === "학문의기초");
        if (!matchCat) return false;
      }

      // 2) 이수영역 매칭
      if (activeSub) {
        if (c.이수영역 !== activeSub) return false;
      }

      // 3) 검색 키워드 매칭 (교과목명 또는 교수명 일부 검색)
      if (kw) {
        if (searchState.searchField === "professor") {
          const prof = (c.담당교수 || "").toLowerCase();
          if (!prof.includes(kw)) return false;
        } else {
          const cName = (c.교과목명 || "").toLowerCase();
          const cNameEn = (c["교과목명(영문)"] || "").toLowerCase();
          if (!cName.includes(kw) && !cNameEn.includes(kw)) return false;
        }
      }

      return true;
    });

    // 마운트 전에는 안정적인 순서, 마운트 후에는 셔플
    return mounted ? shuffleArray(list) : list;
  }, [initialCourses, searchState, selectedCategory, selectedSubCategory, randomSeed, mounted]);

  // 페이지네이션 계산
  const totalPages = Math.ceil(allFilteredCourses.length / ITEMS_PER_PAGE) || 1;

  // 현재 페이지에 해당하는 24개(4개씩 6줄) 과목 슬라이스
  const currentCourses = useMemo(() => {
    const startIdx = (currentPage - 1) * ITEMS_PER_PAGE;
    return allFilteredCourses.slice(startIdx, startIdx + ITEMS_PER_PAGE);
  }, [allFilteredCourses, currentPage]);

  // 2. 전체 추천 모드 (기본 3개 섹션: 학문의기초 8개, 핵심교양 8개, 심화교양 8개)
  const defaultSections = useMemo(() => {
    const basicPool = initialCourses.filter(
      (c) =>
        c.이수구분 === "기초교양" ||
        c.이수영역 === "학문의기초" ||
        (c.이수구분?.includes("기초") ?? false)
    );
    const corePool = initialCourses.filter(
      (c) => c.이수구분 === "핵심교양" || (c.이수영역?.startsWith("(핵심)") ?? false)
    );
    const advPool = initialCourses.filter(
      (c) => c.이수구분 === "심화교양"
    );

    return {
      basicPoolCount: basicPool.length,
      corePoolCount: corePool.length,
      advPoolCount: advPool.length,
      basic: mounted ? shuffleArray(basicPool).slice(0, 8) : basicPool.slice(0, 8),
      core: mounted ? shuffleArray(corePool).slice(0, 8) : corePool.slice(0, 8),
      adv: mounted ? shuffleArray(advPool).slice(0, 8) : advPool.slice(0, 8),
    };
  }, [initialCourses, randomSeed, mounted]);

  // 필터 또는 메뉴가 적용된 상태인지 확인
  const isFilteredView = isSearchActive || selectedCategory !== "";

  return (
    <div className="min-h-screen bg-[#f8f9fa] text-zinc-900 flex p-3 sm:p-6 gap-6">
      {/* 1. 좌측 메뉴 */}
      <div className="hidden md:block shrink-0">
        <SidebarMenu
          selectedCategory={searchState.category || selectedCategory}
          selectedSubCategory={searchState.subCategory || selectedSubCategory}
          onSelect={handleSelectMenu}
        />
      </div>

      {/* 2. 우측 메인 영역 */}
      <main className="flex-1 min-w-0 flex flex-col">
        {/* 우측 상단 유저/로그인 네비게이션 헤더 */}
        <div className="flex items-center justify-between pb-3 mb-2 border-b border-zinc-200/60">
          <div className="flex items-center gap-2 text-xs text-zinc-500 font-medium">
            <span>인천대학교 교양 교육과정</span>
            <span>•</span>
            <span className="text-zinc-700 font-semibold">수강신청 편람</span>
          </div>

          <div className="flex items-center gap-2">
            {/* 주문내역 링크 버튼 (장바구니 왼쪽, 로그인한 경우에만 노출) */}
            {!isAuthLoading && user && (
              <button
                type="button"
                onClick={openOrdersDialog}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white hover:bg-zinc-100 border border-zinc-200 text-xs font-semibold text-zinc-700 hover:text-zinc-950 transition-all shadow-2xs cursor-pointer active:scale-95"
                title="주문내역 보기"
              >
                <ReceiptText className="w-3.5 h-3.5 text-zinc-600" />
                <span>주문내역</span>
              </button>
            )}

            {/* 장바구니 링크 버튼 & 담긴 과목 수 배지 */}
            <button
              type="button"
              onClick={() => {
                if (!user) {
                  openLoginModal();
                } else {
                  setIsCartDrawerOpen(true);
                }
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white hover:bg-zinc-100 border border-zinc-200 text-xs font-semibold text-zinc-700 hover:text-zinc-950 transition-all shadow-2xs cursor-pointer active:scale-95"
              title="장바구니 보기"
            >
              <ShoppingCart className="w-3.5 h-3.5 text-zinc-600" />
              <span>장바구니</span>
              {cartItems.length > 0 && (
                <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-zinc-900 text-white text-[10px] font-bold flex items-center justify-center animate-in zoom-in-75 duration-150">
                  {cartItems.length}
                </span>
              )}
            </button>

            {!isAuthLoading && user ? (
              /* 로그인이 되었으면 사용자 프로필 팝오버 (호버 시 Signout 노출) */
              <UserProfilePopover />
            ) : (
              <button
                type="button"
                onClick={openLoginModal}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white hover:bg-zinc-100 border border-zinc-200 text-xs font-bold text-zinc-800 hover:text-zinc-950 transition-all shadow-2xs cursor-pointer active:scale-95"
              >
                <LogIn className="w-3.5 h-3.5 text-zinc-600" />
                <span>로그인</span>
              </button>
            )}
          </div>
        </div>

        {/* 상단 검색바 */}
        <CourseSearchBar
          searchState={searchState}
          onSearchChange={handleSearchChange}
          onResetSearch={handleResetSearch}
        />

        {/* 조건(검색창 입력 또는 메뉴 선택)이 활성화되었을 때: 4개씩 6줄(24개) 페이징 나열 */}
        {isFilteredView ? (
          <section className="space-y-5 pb-16">
            {/* 상단 안내 바 */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-white rounded-2xl border border-zinc-200/90 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-zinc-900 text-white">
                  {searchState.keyword ? (
                    <Search className="w-5 h-5" />
                  ) : (
                    <LayoutGrid className="w-5 h-5" />
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    {searchState.keyword && (
                      <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-zinc-900 text-white">
                        {searchState.searchField === "professor" ? "교수명" : "과목명"}: &quot;{searchState.keyword}&quot;
                      </span>
                    )}
                    {(searchState.category || selectedCategory) && (
                      <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-zinc-100 text-zinc-700">
                        {searchState.category || selectedCategory}
                      </span>
                    )}
                    {(searchState.subCategory || selectedSubCategory) && (
                      <>
                        <span className="text-zinc-300">/</span>
                        <span className="text-xs font-bold text-zinc-900">
                          {searchState.subCategory || selectedSubCategory}
                        </span>
                      </>
                    )}
                  </div>
                  <h2 className="text-lg font-bold text-zinc-900 mt-0.5">
                    {searchState.keyword
                      ? `검색 결과 목록 (${allFilteredCourses.length}개 발견)`
                      : `${searchState.subCategory || selectedSubCategory || searchState.category || selectedCategory} 교과목 목록`}
                  </h2>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    setCurrentPage(1);
                    setRandomSeed((prev) => prev + 1);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-semibold text-zinc-700 transition-colors shadow-2xs cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-zinc-500" />
                  <span>랜덤 다시섞기</span>
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  className="px-3 py-1.5 rounded-lg bg-zinc-100 hover:bg-zinc-200 text-xs font-semibold text-zinc-700 transition-colors cursor-pointer"
                >
                  메인 추천으로 복귀
                </button>
                <span className="text-xs font-mono font-semibold text-zinc-600 bg-zinc-100 px-2.5 py-1.5 rounded-lg border border-zinc-200">
                  총 {allFilteredCourses.length}개 과목 중 {(currentPage - 1) * ITEMS_PER_PAGE + 1} -{" "}
                  {Math.min(currentPage * ITEMS_PER_PAGE, allFilteredCourses.length)}개 ({currentPage}/{totalPages}p)
                </span>
              </div>
            </div>

            {/* 교과목 카드 그리드 (4개씩 6줄 = 최대 24개) */}
            {currentCourses.length === 0 ? (
              <div className="p-16 text-center space-y-2 bg-white rounded-2xl border border-zinc-200">
                <p className="text-base font-bold text-zinc-700">검색된 교과목이 없습니다.</p>
                <p className="text-xs text-zinc-400">
                  교과목명 또는 교수명 검색어를 확인하시거나 조건을 초기화해 보세요.
                </p>
                <button
                  type="button"
                  onClick={handleReset}
                  className="mt-3 px-4 py-2 bg-zinc-900 text-white rounded-xl text-xs font-semibold hover:bg-zinc-800 transition-colors cursor-pointer"
                >
                  검색 조건 초기화
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {currentCourses.map((course) => (
                  <CourseCard key={course.순번} course={course} />
                ))}
              </div>
            )}

            {/* 페이지네이션 컨트롤러 (24개 초과 시 다음 페이지로 넘어가기) */}
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-1.5 pt-6 pb-4">
                {/* 첫 페이지로 */}
                <button
                  type="button"
                  onClick={() => {
                    setCurrentPage(1);
                    if (typeof window !== "undefined") {
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }
                  }}
                  disabled={currentPage === 1}
                  className="p-2 rounded-lg border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 disabled:opacity-30 disabled:pointer-events-none transition-colors shadow-2xs"
                  aria-label="First page"
                >
                  <ChevronsLeft className="w-4 h-4" />
                </button>

                {/* 이전 페이지로 */}
                <button
                  type="button"
                  onClick={() => {
                    setCurrentPage((p) => Math.max(p - 1, 1));
                    if (typeof window !== "undefined") {
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }
                  }}
                  disabled={currentPage === 1}
                  className="p-2 rounded-lg border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 disabled:opacity-30 disabled:pointer-events-none transition-colors shadow-2xs"
                  aria-label="Previous page"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                {/* 페이지 번호 목록 */}
                <div className="flex items-center gap-1 mx-1.5">
                  {Array.from({ length: totalPages }, (_, i) => i + 1)
                    .filter((page) => {
                      return (
                        page === 1 ||
                        page === totalPages ||
                        Math.abs(page - currentPage) <= 2
                      );
                    })
                    .map((page, idx, arr) => {
                      const prevPage = arr[idx - 1];
                      const isEllipsis = prevPage && page - prevPage > 1;

                      return (
                        <React.Fragment key={page}>
                          {isEllipsis && (
                            <span className="px-1 text-xs text-zinc-400 font-bold">
                              •••
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setCurrentPage(page);
                              if (typeof window !== "undefined") {
                                window.scrollTo({ top: 0, behavior: "smooth" });
                              }
                            }}
                            className={`min-w-[36px] h-[36px] px-3 rounded-lg text-xs font-bold transition-all ${
                              currentPage === page
                                ? "bg-zinc-900 text-white shadow-sm ring-1 ring-zinc-900"
                                : "bg-white border border-zinc-200 text-zinc-700 hover:bg-zinc-50 shadow-2xs"
                            }`}
                          >
                            {page}
                          </button>
                        </React.Fragment>
                      );
                    })}
                </div>

                {/* 다음 페이지로 */}
                <button
                  type="button"
                  onClick={() => {
                    setCurrentPage((p) => Math.min(p + 1, totalPages));
                    if (typeof window !== "undefined") {
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }
                  }}
                  disabled={currentPage === totalPages}
                  className="p-2 rounded-lg border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 disabled:opacity-30 disabled:pointer-events-none transition-colors shadow-2xs"
                  aria-label="Next page"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>

                {/* 마지막 페이지로 */}
                <button
                  type="button"
                  onClick={() => {
                    setCurrentPage(totalPages);
                    if (typeof window !== "undefined") {
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }
                  }}
                  disabled={currentPage === totalPages}
                  className="p-2 rounded-lg border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 disabled:opacity-30 disabled:pointer-events-none transition-colors shadow-2xs"
                  aria-label="Last page"
                >
                  <ChevronsRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </section>
        ) : (
          /* 조건이 없을 때: 메인 추천 3개 섹션 */
          <div className="space-y-10 pb-16">
            {/* 섹션 1: 학문의 기초 */}
            <section>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-200">
                    <BookOpen className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-lg font-bold text-zinc-900">학문의 기초</h2>
                      <button
                        type="button"
                        onClick={() => handleSelectMenu("기초교양")}
                        className="inline-flex items-center justify-center w-5 h-5 rounded-md bg-zinc-200/80 hover:bg-emerald-600 text-zinc-700 hover:text-white transition-all shadow-2xs cursor-pointer active:scale-95"
                        title="학문의 기초 전체 교과목 모두보기 (+)"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-xs text-zinc-500">기초 교양 영역 교과목 (랜덤 추천)</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-zinc-400 bg-zinc-100 px-2.5 py-1 rounded-full">
                    추천 8개 / 전체 {defaultSections.basicPoolCount}개
                  </span>
                  <button
                    type="button"
                    onClick={() => handleSelectMenu("기초교양")}
                    className="text-xs font-semibold text-emerald-700 hover:underline flex items-center gap-0.5 cursor-pointer"
                  >
                    전체보기
                  </button>
                </div>
              </div>

              {defaultSections.basic.length === 0 ? (
                <div className="p-8 text-center text-sm text-zinc-400 bg-white rounded-2xl border border-zinc-200">
                  조회된 학문의 기초 과목이 없습니다.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {defaultSections.basic.map((course) => (
                    <CourseCard key={course.순번} course={course} />
                  ))}
                </div>
              )}
            </section>

            {/* 섹션 2: 핵심교양 */}
            <section>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="p-1.5 rounded-lg bg-amber-50 text-amber-600 border border-amber-200">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-lg font-bold text-zinc-900">핵심교양</h2>
                      <button
                        type="button"
                        onClick={() => handleSelectMenu("핵심교양")}
                        className="inline-flex items-center justify-center w-5 h-5 rounded-md bg-zinc-200/80 hover:bg-amber-600 text-zinc-700 hover:text-white transition-all shadow-2xs cursor-pointer active:scale-95"
                        title="핵심교양 전체 교과목 모두보기 (+)"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-xs text-zinc-500">핵심 역량 함양 교과목 (랜덤 추천)</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-zinc-400 bg-zinc-100 px-2.5 py-1 rounded-full">
                    추천 8개 / 전체 {defaultSections.corePoolCount}개
                  </span>
                  <button
                    type="button"
                    onClick={() => handleSelectMenu("핵심교양")}
                    className="text-xs font-semibold text-amber-700 hover:underline flex items-center gap-0.5 cursor-pointer"
                  >
                    전체보기
                  </button>
                </div>
              </div>

              {defaultSections.core.length === 0 ? (
                <div className="p-8 text-center text-sm text-zinc-400 bg-white rounded-2xl border border-zinc-200">
                  조회된 핵심교양 과목이 없습니다.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {defaultSections.core.map((course) => (
                    <CourseCard key={course.순번} course={course} />
                  ))}
                </div>
              )}
            </section>

            {/* 섹션 3: 심화교양 */}
            <section>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="p-1.5 rounded-lg bg-sky-50 text-sky-600 border border-sky-200">
                    <Layers className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-lg font-bold text-zinc-900">심화교양</h2>
                      <button
                        type="button"
                        onClick={() => handleSelectMenu("심화교양")}
                        className="inline-flex items-center justify-center w-5 h-5 rounded-md bg-zinc-200/80 hover:bg-sky-600 text-zinc-700 hover:text-white transition-all shadow-2xs cursor-pointer active:scale-95"
                        title="심화교양 전체 교과목 모두보기 (+)"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-xs text-zinc-500">심화 소양 탐구 교과목 (랜덤 추천)</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-zinc-400 bg-zinc-100 px-2.5 py-1 rounded-full">
                    추천 8개 / 전체 {defaultSections.advPoolCount}개
                  </span>
                  <button
                    type="button"
                    onClick={() => handleSelectMenu("심화교양")}
                    className="text-xs font-semibold text-sky-700 hover:underline flex items-center gap-0.5 cursor-pointer"
                  >
                    전체보기
                  </button>
                </div>
              </div>

              {defaultSections.adv.length === 0 ? (
                <div className="p-8 text-center text-sm text-zinc-400 bg-white rounded-2xl border border-zinc-200">
                  조회된 심화교양 과목이 없습니다.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {defaultSections.adv.map((course) => (
                    <CourseCard key={course.순번} course={course} />
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      {/* 로그인 모달 팝업 (페이지 이동 없이 열림) */}
      <LoginModal
        isOpen={isLoginModalOpen}
        onClose={closeLoginModal}
      />

      {/* 장바구니 우측 슬라이드 드로어 (Sheet) */}
      <CartDrawer
        isOpen={isCartDrawerOpen}
        onClose={() => setIsCartDrawerOpen(false)}
      />

      {/* 주문내역 다이얼로그 (Dialog 팝업) */}
      <OrdersDialog
        isOpen={isOrdersDialogOpen}
        onClose={closeOrdersDialog}
        courses={initialCourses}
      />
    </div>
  );
}
