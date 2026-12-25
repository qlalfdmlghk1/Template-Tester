export interface InstallGuide {
  description: string;
  steps: string[];
}

/** 자동 설치 창이 없는 브라우저에서 보여줄 방법 */
export function getInstallGuide(userAgent: string, maxTouchPoints: number): InstallGuide {
  const isInApp = /KAKAOTALK|NAVER\(inapp|Instagram|FBAN|FBAV|Line\//i.test(userAgent);
  // iPad는 데스크톱 Mac처럼 알려서 터치 여부로 구분한다
  const isIos = /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1);

  if (isInApp) {
    return {
      description: "지금 화면에서는 설치할 수 없어요.",
      steps: [
        `${isIos ? "Safari" : "Chrome"}에서 이 페이지를 다시 열어요.`,
        "메뉴에서 ‘앱 설치’를 한 번 더 눌러요.",
      ],
    };
  }
  if (isIos) {
    return {
      description: "아이폰과 아이패드는 직접 추가해야 해요.",
      steps: ["브라우저의 공유 버튼을 눌러요. (위로 향한 화살표가 있는 네모)", "‘홈 화면에 추가’를 눌러요.", "오른쪽 위의 ‘추가’를 눌러요."],
    };
  }
  if (/Android/.test(userAgent)) {
    return {
      description: "브라우저 메뉴에서 추가할 수 있어요.",
      steps: ["브라우저의 메뉴 버튼(⋮)을 눌러요.", "‘홈 화면에 추가’ 또는 ‘앱 설치’를 눌러요."],
    };
  }
  return {
    description: "이미 설치했다면 앱 목록에서 Build-UP을 찾아보세요.",
    steps: ["Chrome이나 Edge에서 이 페이지를 열어요.", "주소창 오른쪽의 설치 아이콘을 눌러요."],
  };
}
