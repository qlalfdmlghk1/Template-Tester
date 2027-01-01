export interface InterviewTopic {
  id: string;
  question: string;
  /** 답에 꼭 넣을 것 */
  hint: string;
}

/** 면접에서 자주 나오는 질문. 앞에서부터 차례로 연습하고, 다 돌면 오래된 것부터 다시 한다 */
export const INTERVIEW_BANK: InterviewTopic[] = [
  { id: "bank-intro", question: "1분 자기소개를 해 주세요", hint: "나를 한 문장으로, 대표 경험 하나, 이 직무에서 하고 싶은 일" },
  { id: "bank-project", question: "가장 자신 있는 프로젝트를 설명해 주세요", hint: "누구의 어떤 불편, 내가 맡은 일, 달라진 결과" },
  { id: "bank-trouble", question: "가장 어려웠던 문제를 어떻게 풀었나요?", hint: "증상, 찾은 원인, 고친 방법, 배운 점" },
  { id: "bank-render", question: "React는 언제 다시 렌더링되나요?", hint: "상태·부모·컨텍스트가 바뀔 때, 줄이는 방법 하나" },
  { id: "bank-motive", question: "왜 이 직무를 골랐나요?", hint: "계기가 된 경험, 그 뒤로 한 노력, 앞으로의 목표" },
  { id: "bank-stack", question: "그 기술을 고른 이유는 무엇인가요?", hint: "비교한 다른 기술, 고른 기준, 써 보니 아쉬운 점" },
  { id: "bank-browser", question: "주소창에 주소를 치면 무슨 일이 일어나나요?", hint: "DNS, 서버 연결, 응답 받기, 화면 그리기" },
  { id: "bank-ai", question: "개발할 때 AI를 어떻게 쓰나요?", hint: "맡기는 일과 직접 하는 일, 결과를 확인하는 방법" },
  { id: "bank-perf", question: "성능을 개선한 경험이 있나요?", hint: "느린 곳을 찾은 방법, 바꾼 것, 전과 후의 수치" },
  { id: "bank-conflict", question: "팀에서 의견이 다를 때 어떻게 했나요?", hint: "무엇이 달랐는지, 내가 한 행동, 어떻게 정해졌는지" },
  { id: "bank-state", question: "서버 상태와 화면 상태를 왜 나눠 관리하나요?", hint: "둘의 차이, 각각 쓰는 도구, 섞었을 때 생기는 문제" },
  { id: "bank-weakness", question: "본인의 강점과 약점은 무엇인가요?", hint: "강점을 보여 준 일 하나, 약점을 고치려고 하는 일" },
  { id: "bank-cors", question: "CORS가 무엇이고 어떻게 해결하나요?", hint: "막는 이유, 누가 막는지, 서버에서 허용하는 방법" },
  { id: "bank-failure", question: "실패했던 경험과 배운 점을 말해 주세요", hint: "무엇이 안 됐는지, 내 책임, 그 뒤에 바꾼 습관" },
  { id: "bank-loop", question: "이벤트 루프를 설명해 주세요", hint: "콜 스택, 기다리는 줄, Promise가 먼저 실행되는 이유" },
  { id: "bank-wrong-ai", question: "AI가 틀린 답을 주면 어떻게 알아내나요?", hint: "직접 확인한 사례, 테스트나 공식 문서로 검증하기" },
];

/** 준비해 둔 답변으로 연습하는 순서 */
export const ANSWER_GUIDE = ["질문만 보고 1분 동안 소리 내어 답하기", "내 답변과 비교하고 어색한 곳 수정하기", "막힘없이 나올 때까지 세 번 더 말하기"];

/** 질문 하나를 30분 동안 연습하는 순서 */
export const INTERVIEW_GUIDE = ["답에 넣을 핵심을 세 줄로 적기", "1분 동안 소리 내어 답하고 녹음하기", "들어 보고, 막힌 곳을 고쳐서 한 번 더 답하기"];
