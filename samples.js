(function (root) {
  const SAMPLES = {
    essay: {
      label: "영어 에세이 과제",
      rubric: `Argumentative Essay Rubric
- Clear thesis statement in the introduction (20 pts)
- Uses at least 3 credible sources with in-text citations (20 pts)
- Addresses a counterargument and responds to it (20 pts)
- Uses specific evidence and examples to support each claim (15 pts)
- Conclusion restates the thesis and explains its significance (10 pts)
- Essay length is 400-600 words (10 pts)
- Grammar, spelling, and MLA format (5 pts)`,
      draft: `Every semester, students lose hours to tasks that do not help them learn. Group chats explode with the same questions, deadlines hide inside long syllabi, and feedback arrives too late to matter. This essay argues that universities should provide simple AI tools that check student work against the assignment rubric before submission.

First, students often miss requirements they already know about. In a survey of 1,200 undergraduates, 41 percent said they had lost points for a requirement that was written in the rubric (Kim, 2024). For example, a student may write a strong argument but forget to include enough sources, simply because nobody checked before the deadline.

Second, early feedback improves learning more than late feedback. Research on formative assessment shows that students who receive feedback before grading revise more and score higher on later work (Black, 2019). A rubric checker gives that feedback instantly, at the moment when the student can still act on it.

Finally, these tools save time for instructors as well. When fewer submissions miss basic requirements, instructors can spend their grading time on ideas instead of on missing pieces. Teaching assistants at several universities reported that most of their comments repeat the same rubric items every week.

In conclusion, a simple rubric checker would help students meet expectations they already understand, give them feedback when it is still useful, and free instructors to focus on deeper learning. Universities should make such tools available to every student.

Works Cited
Black, Paul. "Formative Assessment Revisited." Assessment in Education, 2019.
Kim, Jisoo. "Why Students Lose Points." Journal of College Teaching, 2024.`
    },
    proposal: {
      label: "학생회 행사 제안서",
      rubric: `학생회 행사 제안서 평가 기준
1. 행사 목적과 기대 효과가 명확한가 (25점)
2. 예산 근거와 수치가 제시되어 있는가 (25점)
3. 일정과 담당자가 구체적으로 정해져 있는가 (20점)
4. 예상되는 반론과 한계를 다루었는가 (15점)
5. 분량 800~1500자 (15점)`,
      draft: `기말고사 응원 간식 나눔 행사 제안서

본 제안서는 기말고사 기간 학생들의 스트레스를 줄이고 학생회와 학생들 사이의 소통을 늘리기 위해 간식 나눔 행사를 제안한다. 지난 학기 같은 행사에는 약 180명이 참여했고, 행사 후 설문에서 응답자의 87%가 다음 학기에도 참여하고 싶다고 답했다. 기대 효과는 학생회 인지도 상승과 SNS 팔로워 증가이다.

예산은 총 450,000원이다. 간식 200세트에 세트당 2,000원으로 400,000원, 홍보 포스터와 배너 제작에 50,000원을 배정한다. 세트 단가는 교내 매점과 온라인 도매가를 비교해 가장 저렴한 곳을 기준으로 잡았다.

행사는 12월 10일 수요일 오전 11시부터 오후 2시까지 학생회관 1층 로비에서 진행한다. 준비는 행사 전날까지 마친다.

학생 증 확인을 통해 1인 1세트로 배부하며, 남는 간식은 다음 날 도서관 앞에서 추가로 배부한다.`
    },
    hackathon: {
      label: "이 해커톤 루브릭 + 우리 기획서",
      rubric: `2026 AFK 해커톤 채점 기준 (요약)
- 핵심 목적이 생산적인 일의 수고를 줄이는 것인가 (주제 적합성)
- 문제의 보편성: 실제 관찰, 인터뷰, 설문 수치(누구에게, 몇 명)를 제시했는가
- 비개발자도 몇 단계 안에 핵심 결과에 도달하는가
- API 키, 외부 계정, 설치 없이 동작하는가
- 배포 계획: 도달 가능한 모집단, 홍보 담당자, 시기가 구체적인가
- 측정: 사용 전 시간, 사용 후 시간, 측정 방법을 제시했는가
- 대안 비교: 구체적인 대안을 정하고 그 대안이 못 하는 점을 제시했는가
- 1인당 효과: 사용 빈도와 1회 절약 시간을 숫자로 곱해 보였는가
- 결과 신뢰도: 정확도 수치나 신뢰 기능(근거 표시, 수정)을 제시했는가`,
      draft: `Rubric Check 기획서 (초안)

Rubric Check는 과제나 보고서를 제출하기 전에 채점 기준표와 초안을 대조해 빠진 기준을 찾아 주는 도구다. 핵심 목적은 제출 전 점검이라는 반복적인 수고를 줄이는 것이다.

대학생은 거의 모든 과제를 루브릭으로 채점받는다. 제출 전에는 초안을 다시 읽으며 기준을 하나씩 확인해야 하는데, 이 과정이 번거로워 기준을 빠뜨리는 일이 많다.

사용자는 샘플 버튼을 누른 뒤 점검하기 버튼만 누르면 기준별 결과를 볼 수 있다. 로그인이나 설치, API 키 없이 브라우저에서 바로 동작한다.

ChatGPT 같은 범용 챗봇은 단어 수와 출처 개수를 자주 틀리게 세고, 초안에 없는 문장을 인용하기도 한다. Rubric Check는 단어 수, 글자 수, 문단 수, 출처 수를 코드로 정확히 계산하고, AI가 제시한 인용문이 초안에 실제로 있는지 검증해 없으면 제외한다.

모든 판정에는 근거 문장이 표시되고, 사용자는 결과를 보고 초안을 고친 뒤 다시 점검할 수 있다.

앞으로 학생회 채널을 통해 홍보할 예정이다.`
    },
    resume: {
      label: "자기소개서(취업)",
      rubric: `자기소개서(취업) 평가 기준
- 지원 직무와 지원 동기가 첫 문단에 분명히 드러나는가 (25점)
- 구체적인 프로젝트 경험과 수치·성과가 제시되어 있는가 (30점)
- 협업 중 발생한 갈등 또는 한계를 극복한 사례가 있는가 (25점)
- 분량 600~1000자 (20점)`,
      draft: `데이터를 바탕으로 팀의 반복 업무를 줄이는 프로덕트 데이터 분석가 직무에 지원한다. 평소 수작업으로 처리하던 운영 지표를 자동화해 팀원들이 핵심 의사결정에 집중하도록 돕는 것이 내 목표다.

지난 학기 교내 동아리 운영 데이터를 분석할 때, 매주 수작업으로 모으던 출석·참여 통계를 SQL과 파이썬 스크립트로 통합했다. 그 결과 주간 리포트 작성 시간이 45분에서 6분으로 87% 줄었고, 한 학기 12회 운영 동안 집계 누락 0건을 기록했다.`
    },
    report: {
      label: "회사 주간 보고서",
      rubric: `주간 업무 보고서 평가 기준
1. 보고서의 제목과 보고 대상이 명시되어 있는가 (15점)
2. 이번 주 완료 업무와 수치 성과가 포함되어 있는가 (35점)
3. 다음 주 계획, 마감 일정, 담당자가 구체적으로 적혀 있는가 (30점)
4. 리스크 또는 예상되는 한계와 대응 방안이 있는가 (20점)`,
      draft: `12월 1주차 서비스 운영 주간 보고서

본 보고서는 프로덕트 팀과 경영진 등 의사결정 대상자에게 이번 주 고객 문의 응대 현황과 개선 성과를 보고하기 위해 작성했다.

이번 주에는 신규 온보딩 안내 페이지를 배포했다. 그 결과 반복 질문으로 접수되던 고객 문의가 전주 42건에서 19건으로 54.8% 감소했다.

다음 주 수요일 오후 3시까지 결제 오류 알림 개선 작업을 마무리할 계획이다.`
    }
  };
  if (typeof module !== "undefined" && module.exports) module.exports = { SAMPLES };
  else root.SAMPLES = SAMPLES;
})(typeof window !== "undefined" ? window : globalThis);
