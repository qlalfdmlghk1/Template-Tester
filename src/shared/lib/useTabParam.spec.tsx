import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { useTabParam } from "./useTabParam";

const TABS = ["a", "b"] as const;
const render = (path: string) =>
  renderHook(() => ({ tab: useTabParam(TABS, "a"), search: useLocation().search }), { wrapper: ({ children }: { children: ReactNode }) => <MemoryRouter initialEntries={[path]}>{children}</MemoryRouter> });

describe("useTabParam", () => {
  it("주소에 적힌 탭을 열고, 없거나 모르는 탭이면 처음 탭을 연다", () => {
    expect(render("/x?tab=b").result.current.tab[0]).toBe("b");
    expect(render("/x").result.current.tab[0]).toBe("a");
    expect(render("/x?tab=c").result.current.tab[0]).toBe("a");
  });
  it("탭을 바꾸면 주소에 남기고 다른 값은 지우지 않는다", () => {
    const { result } = render("/x?q=1");
    act(() => result.current.tab[1]("b"));
    expect(result.current.tab[0]).toBe("b");
    expect(result.current.search).toBe("?q=1&tab=b");
  });
});
