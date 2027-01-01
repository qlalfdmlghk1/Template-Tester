export interface NavMenuItem {
  path: string;
  label: string;
  /** 페이지가 아직 준비 중인 항목 */
  comingSoon?: boolean;
  /**
   * 하위 경로를 별도 메뉴로 둔 경우 정확히 일치할 때만 활성으로 본다.
   * (`/companies` 와 `/companies/research` 가 동시에 강조되는 것을 막는다)
   */
  exact?: boolean;
  /** 이 화면 안의 탭(?tab=)을 여는 항목 */
  tab?: string;
  /** 주소에 탭이 없을 때 열리는 탭 */
  isFirstTab?: boolean;
}

/** 누르면 바로 이동하는 단일 메뉴. 화면 안의 탭은 펼침 패널에서 바로 열 수 있다 */
export interface NavMenuLink {
  id: string;
  label: string;
  path: string;
  comingSoon?: boolean;
  exact?: boolean;
  tabs?: Pick<NavMenuItem, "label" | "tab" | "isFirstTab">[];
}

/** 하위 항목을 드롭다운으로 노출하는 그룹 메뉴 */
export interface NavMenuGroup {
  id: string;
  label: string;
  items: NavMenuItem[];
}

export type NavMenuEntry = NavMenuLink | NavMenuGroup;

export const navMenu: NavMenuEntry[] = [
  {
    id: "today",
    label: "Daily",
    path: "/today",
    tabs: [
      { label: "오늘", tab: "today", isFirstTab: true },
      { label: "주간 계획", tab: "week" },
      { label: "전체 계획", tab: "goal" },
      { label: "학습 기록", tab: "record" },
    ],
  },
  {
    id: "coding-test",
    label: "코딩테스트",
    items: [
      { path: "/js-test", label: "JS 문법" },
      { path: "/templates", label: "템플릿" },
      { path: "/wrong-notes", label: "오답노트" },
      { path: "/coding-calendar", label: "코테 달력" },
    ],
  },
  {
    id: "theory",
    label: "CS",
    path: "/theory",
    tabs: [
      { label: "복습", tab: "review", isFirstTab: true },
      { label: "오답", tab: "notes" },
      { label: "통계", tab: "records" },
    ],
  },
  {
    id: "aice",
    label: "AICE",
    path: "/aice",
    tabs: [
      { label: "오늘의 코드", tab: "today", isFirstTab: true },
      { label: "암기장", tab: "book" },
    ],
  },
  {
    id: "interview",
    label: "면접",
    path: "/interview",
    // 평일에는 이번 주 질문, 주말에는 연습이 먼저 열려서 처음 탭을 정해 두지 않는다
    tabs: [
      { label: "이번 주", tab: "week" },
      { label: "연습", tab: "practice" },
      { label: "내 답변", tab: "answers" },
    ],
  },
  { id: "company", label: "기업", path: "/companies/research" },
];

export function isNavMenuGroup(entry: NavMenuEntry): entry is NavMenuGroup {
  return "items" in entry;
}

export function isPathActive(pathname: string, path: string, exact = false): boolean {
  if (exact) return pathname === path;
  return pathname === path || pathname.startsWith(`${path}/`);
}

export function isEntryActive(entry: NavMenuEntry, pathname: string): boolean {
  return getEntryItems(entry).some((item) =>
    isPathActive(pathname, item.path, item.exact),
  );
}

/** 지금 보고 있는 화면과 탭이 이 항목인지 */
export function isItemActive({ pathname, search }: { pathname: string; search: string }, { path, exact, tab, isFirstTab = false }: NavMenuItem): boolean {
  if (!isPathActive(pathname, path, exact)) return false;
  const current = new URLSearchParams(search).get("tab");
  return tab === undefined || (current === null ? isFirstTab : current === tab);
}

export const getItemPath = ({ path, tab }: NavMenuItem) => (tab ? `${path}?tab=${tab}` : path);

/**
 * 펼침 패널에 그릴 항목 목록.
 * 탭이 있는 화면은 탭을 늘어놓고, 하위가 없는 단일 메뉴는 자기 자신을 유일한 항목으로 노출해
 * 모든 그룹이 같은 형태의 컬럼을 갖도록 한다.
 */
export function getEntryItems(entry: NavMenuEntry): NavMenuItem[] {
  if (isNavMenuGroup(entry)) {
    return entry.items;
  }
  if (entry.tabs) return entry.tabs.map((tab) => ({ path: entry.path, exact: entry.exact, ...tab }));
  return [
    { path: entry.path, label: entry.label, comingSoon: entry.comingSoon, exact: entry.exact },
  ];
}
