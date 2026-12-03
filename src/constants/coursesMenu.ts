export interface SubCategoryItem {
  id: string;
  name: string;
}

export interface CategoryMenu {
  id: string;
  name: string;
  subCategories: SubCategoryItem[];
}

/**
 * courses 테이블의 '이수구분' 및 '이수영역' 고유값으로 구축된 정적 메뉴 데이터
 */
export const COURSE_MENU_DATA: CategoryMenu[] = [
  {
    id: "core",
    name: "핵심교양",
    subCategories: [
      { id: "core-seminar", name: "(핵심)INU세미나" },
      { id: "core-science", name: "(핵심)과학기술" },
      { id: "core-society", name: "(핵심)사회" },
      { id: "core-arts", name: "(핵심)예술체육" },
      { id: "core-language", name: "(핵심)외국어" },
      { id: "core-humanities", name: "(핵심)인문" },
    ],
  },
  {
    id: "advanced",
    name: "심화교양",
    subCategories: [
      { id: "adv-science", name: "과학기술" },
      { id: "adv-society", name: "사회" },
      { id: "adv-arts", name: "예술체육" },
      { id: "adv-language", name: "외국어" },
      { id: "adv-humanities", name: "인문" },
    ],
  },
  {
    id: "basic",
    name: "기초교양",
    subCategories: [
      { id: "basic-foundation", name: "학문의기초" },
    ],
  },
];
