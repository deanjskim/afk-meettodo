# ChatGPT vs Rubric Check — 세기 정확도 비교 (C2 · C4 근거용)

정답은 Rubric Check 코드가 센 값이에요 (본문 공백 기준 단어 수, Works Cited 앞까지 · 빈 줄 기준 문단 · 참고문헌 항목 수).

## 방법 (10분)
1. ChatGPT(또는 Gemini 앱) **새 채팅**을 열고, 아래 케이스마다 프롬프트를 그대로 붙여넣는다.
2. 답한 숫자를 표에 적는다. **케이스마다 새 채팅**에서 한다.
3. 오차(|GPT − 정답|)와 정답 여부를 기록한다. 단어 수는 ±2% 이내면 정답으로 친다.
4. 결과 문장 예시: "같은 초안 10개에서 ChatGPT의 단어 수 평균 오차는 N단어(정답률 n/10), Rubric Check는 0단어(10/10)."

## 기록표
| 케이스 | 정답 단어 | GPT 단어 | 정답 문단 | GPT 문단 | 정답 출처 | GPT 출처 |
|---|---|---|---|---|---|---|
| 1 | 177 |  | 4 |  | 3 |  |
| 2 | 211 |  | 3 |  | 1 |  |
| 3 | 162 |  | 3 |  | 5 |  |
| 4 | 317 |  | 5 |  | 5 |  |
| 5 | 173 |  | 3 |  | 2 |  |
| 6 | 242 |  | 5 |  | 5 |  |
| 7 | 168 |  | 3 |  | 3 |  |
| 8 | 200 |  | 3 |  | 1 |  |
| 9 | 264 |  | 4 |  | 3 |  |
| 10 | 278 |  | 5 |  | 1 |  |

## 프롬프트

### 케이스 1
```
Count the following for the essay below and answer with three numbers only: (1) number of words in the body (exclude the Works Cited list), (2) number of paragraphs in the body, (3) number of sources in the Works Cited list.

Feedback that arrives after grading rarely changes how a student writes the next paper. When basic requirements are met, graders can focus on the quality of ideas. Group projects add another layer of coordination that consumes time (Kim, 2015).

Tools that explain what is missing are more useful than tools that only give a score. Clear criteria help students plan their work before they start writing. Many instructors repeat the same rubric comments every single week (Lee, 2016).

Time saved on routine checks can be spent on reading and thinking. Clear criteria help students plan their work before they start writing. Students lose many hours each semester to tasks that do not help them learn. When basic requirements are met, graders can focus on the quality of ideas (Park, 2017).

Students who revise with a checklist tend to submit more complete work. Deadlines are often hidden inside long syllabi that few people read twice. Group projects add another layer of coordination that consumes time. When basic requirements are met, graders can focus on the quality of ideas.

Works Cited
Kim, A. "Study 1 on Student Work." Journal of Learning, 2015.
Lee, A. "Study 2 on Student Work." Journal of Learning, 2016.
Park, A. "Study 3 on Student Work." Journal of Learning, 2017.
```

### 케이스 2
```
Count the following for the essay below and answer with three numbers only: (1) number of words in the body (exclude the Works Cited list), (2) number of paragraphs in the body, (3) number of sources in the Works Cited list.

Trust grows when every judgment points to a sentence the student actually wrote. Deadlines are often hidden inside long syllabi that few people read twice. When basic requirements are met, graders can focus on the quality of ideas. Trust grows when every judgment points to a sentence the student actually wrote. Feedback that arrives after grading rarely changes how a student writes the next paper. When basic requirements are met, graders can focus on the quality of ideas. Group projects add another layer of coordination that consumes time (Kim, 2015).

A short check before submission can catch requirements that are easy to forget. Feedback that arrives after grading rarely changes how a student writes the next paper. Trust grows when every judgment points to a sentence the student actually wrote. When basic requirements are met, graders can focus on the quality of ideas. Feedback that arrives after grading rarely changes how a student writes the next paper. Group projects add another layer of coordination that consumes time.

Deadlines are often hidden inside long syllabi that few people read twice. Time saved on routine checks can be spent on reading and thinking. Many instructors repeat the same rubric comments every single week. Many instructors repeat the same rubric comments every single week.

Works Cited
Kim, A. "Study 1 on Student Work." Journal of Learning, 2015.
```

### 케이스 3
```
Count the following for the essay below and answer with three numbers only: (1) number of words in the body (exclude the Works Cited list), (2) number of paragraphs in the body, (3) number of sources in the Works Cited list.

Tools that explain what is missing are more useful than tools that only give a score. When basic requirements are met, graders can focus on the quality of ideas. Feedback that arrives after grading rarely changes how a student writes the next paper. Clear criteria help students plan their work before they start writing (Kim, 2015) (Choi, 2018).

Time saved on routine checks can be spent on reading and thinking. Clear criteria help students plan their work before they start writing. Deadlines are often hidden inside long syllabi that few people read twice. Feedback that arrives after grading rarely changes how a student writes the next paper. When basic requirements are met, graders can focus on the quality of ideas (Lee, 2016) (Jung, 2019).

Students lose many hours each semester to tasks that do not help them learn. Many instructors repeat the same rubric comments every single week. Students who revise with a checklist tend to submit more complete work (Park, 2017).

Works Cited
Kim, A. "Study 1 on Student Work." Journal of Learning, 2015.
Lee, A. "Study 2 on Student Work." Journal of Learning, 2016.
Park, A. "Study 3 on Student Work." Journal of Learning, 2017.
Choi, A. "Study 4 on Student Work." Journal of Learning, 2018.
Jung, A. "Study 5 on Student Work." Journal of Learning, 2019.
```

### 케이스 4
```
Count the following for the essay below and answer with three numbers only: (1) number of words in the body (exclude the Works Cited list), (2) number of paragraphs in the body, (3) number of sources in the Works Cited list.

When basic requirements are met, graders can focus on the quality of ideas. When basic requirements are met, graders can focus on the quality of ideas. When basic requirements are met, graders can focus on the quality of ideas. Tools that explain what is missing are more useful than tools that only give a score (Kim, 2015).

When basic requirements are met, graders can focus on the quality of ideas. A short check before submission can catch requirements that are easy to forget. Feedback that arrives after grading rarely changes how a student writes the next paper. Students who revise with a checklist tend to submit more complete work. Deadlines are often hidden inside long syllabi that few people read twice (Lee, 2016).

Time saved on routine checks can be spent on reading and thinking. Tools that explain what is missing are more useful than tools that only give a score. Trust grows when every judgment points to a sentence the student actually wrote. Trust grows when every judgment points to a sentence the student actually wrote (Park, 2017).

Students who revise with a checklist tend to submit more complete work. Clear criteria help students plan their work before they start writing. Group projects add another layer of coordination that consumes time. Students lose many hours each semester to tasks that do not help them learn. A short check before submission can catch requirements that are easy to forget. Many instructors repeat the same rubric comments every single week. Feedback that arrives after grading rarely changes how a student writes the next paper (Choi, 2018).

Students who revise with a checklist tend to submit more complete work. Students who revise with a checklist tend to submit more complete work. A short check before submission can catch requirements that are easy to forget. Trust grows when every judgment points to a sentence the student actually wrote (Jung, 2019).

Works Cited
Kim, A. "Study 1 on Student Work." Journal of Learning, 2015.
Lee, A. "Study 2 on Student Work." Journal of Learning, 2016.
Park, A. "Study 3 on Student Work." Journal of Learning, 2017.
Choi, A. "Study 4 on Student Work." Journal of Learning, 2018.
Jung, A. "Study 5 on Student Work." Journal of Learning, 2019.
```

### 케이스 5
```
Count the following for the essay below and answer with three numbers only: (1) number of words in the body (exclude the Works Cited list), (2) number of paragraphs in the body, (3) number of sources in the Works Cited list.

When basic requirements are met, graders can focus on the quality of ideas. Deadlines are often hidden inside long syllabi that few people read twice. Trust grows when every judgment points to a sentence the student actually wrote. When basic requirements are met, graders can focus on the quality of ideas. Tools that explain what is missing are more useful than tools that only give a score (Kim, 2015).

When basic requirements are met, graders can focus on the quality of ideas. Deadlines are often hidden inside long syllabi that few people read twice. Time saved on routine checks can be spent on reading and thinking. Tools that explain what is missing are more useful than tools that only give a score. A short check before submission can catch requirements that are easy to forget (Lee, 2016).

Deadlines are often hidden inside long syllabi that few people read twice. Students who revise with a checklist tend to submit more complete work. Students who revise with a checklist tend to submit more complete work.

Works Cited
Kim, A. "Study 1 on Student Work." Journal of Learning, 2015.
Lee, A. "Study 2 on Student Work." Journal of Learning, 2016.
```

### 케이스 6
```
Count the following for the essay below and answer with three numbers only: (1) number of words in the body (exclude the Works Cited list), (2) number of paragraphs in the body, (3) number of sources in the Works Cited list.

Time saved on routine checks can be spent on reading and thinking. Feedback that arrives after grading rarely changes how a student writes the next paper. Students lose many hours each semester to tasks that do not help them learn. Students lose many hours each semester to tasks that do not help them learn (Kim, 2015).

Group projects add another layer of coordination that consumes time. Time saved on routine checks can be spent on reading and thinking. Tools that explain what is missing are more useful than tools that only give a score (Lee, 2016).

When basic requirements are met, graders can focus on the quality of ideas. Students lose many hours each semester to tasks that do not help them learn. A short check before submission can catch requirements that are easy to forget (Park, 2017).

Students lose many hours each semester to tasks that do not help them learn. Many instructors repeat the same rubric comments every single week. Feedback that arrives after grading rarely changes how a student writes the next paper. A short check before submission can catch requirements that are easy to forget. Time saved on routine checks can be spent on reading and thinking (Choi, 2018).

Deadlines are often hidden inside long syllabi that few people read twice. Students lose many hours each semester to tasks that do not help them learn. Clear criteria help students plan their work before they start writing (Jung, 2019).

Works Cited
Kim, A. "Study 1 on Student Work." Journal of Learning, 2015.
Lee, A. "Study 2 on Student Work." Journal of Learning, 2016.
Park, A. "Study 3 on Student Work." Journal of Learning, 2017.
Choi, A. "Study 4 on Student Work." Journal of Learning, 2018.
Jung, A. "Study 5 on Student Work." Journal of Learning, 2019.
```

### 케이스 7
```
Count the following for the essay below and answer with three numbers only: (1) number of words in the body (exclude the Works Cited list), (2) number of paragraphs in the body, (3) number of sources in the Works Cited list.

When basic requirements are met, graders can focus on the quality of ideas. Many instructors repeat the same rubric comments every single week. Students lose many hours each semester to tasks that do not help them learn (Kim, 2015).

When basic requirements are met, graders can focus on the quality of ideas. Students who revise with a checklist tend to submit more complete work. Many instructors repeat the same rubric comments every single week. Trust grows when every judgment points to a sentence the student actually wrote. Students who revise with a checklist tend to submit more complete work. Clear criteria help students plan their work before they start writing (Lee, 2016).

Many instructors repeat the same rubric comments every single week. Students lose many hours each semester to tasks that do not help them learn. Tools that explain what is missing are more useful than tools that only give a score. Students lose many hours each semester to tasks that do not help them learn (Park, 2017).

Works Cited
Kim, A. "Study 1 on Student Work." Journal of Learning, 2015.
Lee, A. "Study 2 on Student Work." Journal of Learning, 2016.
Park, A. "Study 3 on Student Work." Journal of Learning, 2017.
```

### 케이스 8
```
Count the following for the essay below and answer with three numbers only: (1) number of words in the body (exclude the Works Cited list), (2) number of paragraphs in the body, (3) number of sources in the Works Cited list.

Students lose many hours each semester to tasks that do not help them learn. Clear criteria help students plan their work before they start writing. When basic requirements are met, graders can focus on the quality of ideas. Many instructors repeat the same rubric comments every single week (Kim, 2015).

Tools that explain what is missing are more useful than tools that only give a score. Group projects add another layer of coordination that consumes time. When basic requirements are met, graders can focus on the quality of ideas. Deadlines are often hidden inside long syllabi that few people read twice. Tools that explain what is missing are more useful than tools that only give a score.

When basic requirements are met, graders can focus on the quality of ideas. Tools that explain what is missing are more useful than tools that only give a score. Students who revise with a checklist tend to submit more complete work. When basic requirements are met, graders can focus on the quality of ideas. Trust grows when every judgment points to a sentence the student actually wrote. Tools that explain what is missing are more useful than tools that only give a score.

Works Cited
Kim, A. "Study 1 on Student Work." Journal of Learning, 2015.
```

### 케이스 9
```
Count the following for the essay below and answer with three numbers only: (1) number of words in the body (exclude the Works Cited list), (2) number of paragraphs in the body, (3) number of sources in the Works Cited list.

Time saved on routine checks can be spent on reading and thinking. Tools that explain what is missing are more useful than tools that only give a score. Group projects add another layer of coordination that consumes time. Trust grows when every judgment points to a sentence the student actually wrote. Clear criteria help students plan their work before they start writing. Time saved on routine checks can be spent on reading and thinking (Kim, 2015).

Students lose many hours each semester to tasks that do not help them learn. Trust grows when every judgment points to a sentence the student actually wrote. Group projects add another layer of coordination that consumes time. Clear criteria help students plan their work before they start writing. Many instructors repeat the same rubric comments every single week (Lee, 2016).

Time saved on routine checks can be spent on reading and thinking. Group projects add another layer of coordination that consumes time. When basic requirements are met, graders can focus on the quality of ideas. Tools that explain what is missing are more useful than tools that only give a score. Students who revise with a checklist tend to submit more complete work. Students lose many hours each semester to tasks that do not help them learn (Park, 2017).

When basic requirements are met, graders can focus on the quality of ideas. Trust grows when every judgment points to a sentence the student actually wrote. Clear criteria help students plan their work before they start writing. Deadlines are often hidden inside long syllabi that few people read twice.

Works Cited
Kim, A. "Study 1 on Student Work." Journal of Learning, 2015.
Lee, A. "Study 2 on Student Work." Journal of Learning, 2016.
Park, A. "Study 3 on Student Work." Journal of Learning, 2017.
```

### 케이스 10
```
Count the following for the essay below and answer with three numbers only: (1) number of words in the body (exclude the Works Cited list), (2) number of paragraphs in the body, (3) number of sources in the Works Cited list.

Group projects add another layer of coordination that consumes time. A short check before submission can catch requirements that are easy to forget. Students lose many hours each semester to tasks that do not help them learn. Trust grows when every judgment points to a sentence the student actually wrote (Kim, 2015).

Students lose many hours each semester to tasks that do not help them learn. Many instructors repeat the same rubric comments every single week. Feedback that arrives after grading rarely changes how a student writes the next paper. Clear criteria help students plan their work before they start writing. Feedback that arrives after grading rarely changes how a student writes the next paper.

A short check before submission can catch requirements that are easy to forget. Tools that explain what is missing are more useful than tools that only give a score. Clear criteria help students plan their work before they start writing. Many instructors repeat the same rubric comments every single week. Time saved on routine checks can be spent on reading and thinking. Feedback that arrives after grading rarely changes how a student writes the next paper.

When basic requirements are met, graders can focus on the quality of ideas. Tools that explain what is missing are more useful than tools that only give a score. Group projects add another layer of coordination that consumes time. Deadlines are often hidden inside long syllabi that few people read twice.

When basic requirements are met, graders can focus on the quality of ideas. A short check before submission can catch requirements that are easy to forget. Many instructors repeat the same rubric comments every single week.

Works Cited
Kim, A. "Study 1 on Student Work." Journal of Learning, 2015.
```

## 인용문 검증 테스트 (선택, 5분)
ChatGPT에 샘플 에세이 루브릭과 초안(사이트의 "샘플로 체험하기" 내용)을 주고 "각 기준마다 초안에서 근거 문장을 그대로 인용해줘"라고 요청한다.
돌려받은 인용문을 초안에서 Ctrl+F로 찾아, **초안에 글자 그대로 없는 인용문 수**를 센다.
Rubric Check는 원문에 없는 인용문을 자동으로 버리므로 이 값이 구조적으로 0이다.
