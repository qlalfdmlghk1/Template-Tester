import { describe, it, expect } from "vitest";
import { getInstallGuide } from "./installGuide";

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) Safari/604.1";
const MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605.1.15";

describe("getInstallGuide", () => {
  it("아이폰과 아이패드에는 공유 버튼 방법을 보여준다", () => {
    expect(getInstallGuide(IPHONE, 5).steps[0]).toContain("공유");
    expect(getInstallGuide(MAC, 5).steps[0]).toContain("공유");
  });
  it("터치가 없는 Mac은 PC로 본다", () => {
    expect(getInstallGuide(MAC, 0).steps[1]).toContain("주소창");
  });
  it("카카오톡 안에서는 브라우저로 열라고 안내한다", () => {
    expect(getInstallGuide(`${IPHONE} KAKAOTALK 11`, 5).steps[0]).toContain("Safari");
    expect(getInstallGuide("Linux; Android 16 KAKAOTALK", 5).steps[0]).toContain("Chrome");
  });
});
