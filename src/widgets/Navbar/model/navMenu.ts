/** 화면 안의 탭(?tab=). 메뉴에서 바로 열 수 있다 */
export interface NavTab {
  label: string;
  /** 펼친 목록에서 이름 앞에 붙는 heroicons 이름 */
  icon: string;
  tab: string;
  /** 주소에 탭이 없을 때 열리는 탭 */
  isFirst?: boolean;
}

export interface NavPage {
  label: string;
  icon: string;
  path: string;
  /** 하위 경로를 다른 화면으로 둔 경우, 주소가 똑같을 때만 보고 있는 것으로 친다 */
  exact?: boolean;
  tabs?: NavTab[];
}

/** 맨 위에 보이는 메뉴 하나. 누르면 첫 화면으로 간다 */
export interface NavSection {
  id: string;
  label: string;
  pages: NavPage[];
}

export const navMenu: NavSection[] = [
  {
    id: "today",
    label: "플래너",
    pages: [
      {
        label: "플래너",
        icon: "sun",
        path: "/today",
        tabs: [
          { label: "Today", icon: "sun", tab: "today", isFirst: true },
          { label: "Weekly", icon: "calendar-days", tab: "week" },
          { label: "Roadmap", icon: "flag", tab: "goal" },
          { label: "History", icon: "chart-bar", tab: "record" },
        ],
      },
    ],
  },
  {
    id: "coding-test",
    label: "코딩테스트",
    pages: [
      { label: "JS 문법", icon: "code-bracket", path: "/js-test" },
      { label: "템플릿", icon: "document-duplicate", path: "/templates" },
      { label: "오답노트", icon: "pencil-square", path: "/wrong-notes" },
      { label: "코테 달력", icon: "calendar", path: "/coding-calendar" },
    ],
  },
  {
    id: "written",
    label: "CS·자격증",
    pages: [
      {
        label: "CS",
        icon: "academic-cap",
        path: "/theory",
        tabs: [
          { label: "복습", icon: "arrow-path", tab: "review", isFirst: true },
          { label: "오답", icon: "bookmark", tab: "notes" },
          { label: "통계", icon: "chart-pie", tab: "records" },
        ],
      },
      {
        label: "AICE",
        icon: "cpu-chip",
        path: "/aice",
        tabs: [
          { label: "오늘의 코드", icon: "command-line", tab: "today", isFirst: true },
          { label: "암기장", icon: "book-open", tab: "book" },
        ],
      },
    ],
  },
  {
    id: "interview",
    label: "면접",
    pages: [
      {
        label: "면접",
        icon: "chat-bubble-left-right",
        path: "/interview",
        // 평일에는 이번 주 질문, 주말에는 연습이 먼저 열려서 처음 탭을 정해 두지 않는다
        tabs: [
          { label: "이번 주", icon: "chat-bubble-left-right", tab: "week" },
          { label: "연습", icon: "microphone", tab: "practice" },
          { label: "내 답변", icon: "clipboard-document-list", tab: "answers" },
        ],
      },
    ],
  },
  {
    id: "company",
    label: "기업",
    pages: [
      { label: "기업 조사", icon: "building-office-2", path: "/companies/research" },
      { label: "지원 현황", icon: "paper-airplane", path: "/companies", exact: true },
    ],
  },
];

interface CurrentLocation {
  pathname: string;
  search: string;
}

export function isPageActive(pathname: string, { path, exact = false }: NavPage): boolean {
  return pathname === path || (!exact && pathname.startsWith(`${path}/`));
}

export const isSectionActive = (pathname: string, { pages }: NavSection) => pages.some((page) => isPageActive(pathname, page));

function isTabActive({ pathname, search }: CurrentLocation, page: NavPage, { tab, isFirst = false }: NavTab): boolean {
  if (!isPageActive(pathname, page)) return false;
  const current = new URLSearchParams(search).get("tab");
  return current === null ? isFirst : current === tab;
}

export interface NavLinkItem {
  label: string;
  icon: string;
  to: string;
  isActive: boolean;
}

export interface NavLinkGroup {
  /** 한 메뉴에 탭이 있는 화면이 여럿일 때만 화면 이름을 붙인다 */
  title: string | null;
  links: NavLinkItem[];
}

/** 펼쳤을 때 보일 것. 탭이 있는 화면은 탭을, 없으면 화면을 늘어놓는다 */
export function getLinkGroups({ pages }: NavSection, location: CurrentLocation): NavLinkGroup[] {
  const plain = pages.filter(({ tabs }) => !tabs).map((page) => ({ label: page.label, icon: page.icon, to: page.path, isActive: isPageActive(location.pathname, page) }));
  const tabbed = pages.flatMap((page): NavLinkGroup[] =>
    page.tabs ? [{ title: pages.length > 1 ? page.label : null, links: page.tabs.map((tab) => ({ label: tab.label, icon: tab.icon, to: `${page.path}?tab=${tab.tab}`, isActive: isTabActive(location, page, tab) })) }] : [],
  );
  return [...(plain.length > 0 ? [{ title: null, links: plain }] : []), ...tabbed];
}
