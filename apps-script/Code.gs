/**
 * 담임 수녀님 동반 유형 테스트 — 결과 아카이브용 Apps Script
 * 설치 방법은 apps-script/README.md 참고.
 */
const SHEET_NAME = "results";
const SUMMARY_SHEET_NAME = "summary";
const QUESTION_COUNT = 12;
const POLES = ["E", "I", "S", "N", "T", "F", "J", "P"];
// 새 열은 항상 맨 뒤에 추가한다 (기존 행과 열 위치가 어긋나지 않도록).
const HEADERS = ["timestamp", "session", "anonId", "type"]
  .concat(POLES)
  .concat(Array.from({ length: QUESTION_COUNT }, (_, i) => "q" + (i + 1)))
  .concat(["name", "location"]);

const TYPES = [
  ["ESTP", "번쩍출동 수녀님"],
  ["ISTP", "척척고침 수녀님"],
  ["ESFP", "깔깔웃음 수녀님"],
  ["ISFP", "포근곁지기 수녀님"],
  ["ENFP", "반짝꿈씨 수녀님"],
  ["INFP", "마음편지 수녀님"],
  ["ENTP", "번뜩아이디어 수녀님"],
  ["INTP", "갸웃탐구 수녀님"],
  ["ESTJ", "든든살림 수녀님"],
  ["ISTJ", "한결같은 수녀님"],
  ["ESFJ", "살뜰챙김 수녀님"],
  ["ISFJ", "묵묵지킴 수녀님"],
  ["ENFJ", "힘껏응원 수녀님"],
  ["INFJ", "귀기울임 수녀님"],
  ["ENTJ", "앞장길잡이 수녀님"],
  ["INTJ", "큰그림 수녀님"],
];

function doPost(e) {
  let data;
  try {
    data = JSON.parse(e.postData.contents);
  } catch (err) {
    return respond({ ok: false, error: "invalid json" });
  }

  // 최소한의 형식 검증 (잘못된/장난 데이터 차단)
  const validType = /^[EI][SN][TF][JP]$/.test(data.type);
  const validAnswers =
    Array.isArray(data.answers) &&
    data.answers.length === QUESTION_COUNT &&
    data.answers.every((a) => a === "A" || a === "B");
  if (!validType || !validAnswers) {
    return respond({ ok: false, error: "invalid payload" });
  }

  const counts = data.counts || {};
  const row = [
    new Date(),
    String(data.session || "").slice(0, 40),
    String(data.anonId || "").slice(0, 40),
    data.type,
  ]
    .concat(POLES.map((p) => Number(counts[p]) || 0))
    .concat(data.answers)
    .concat([cleanText(data.name), cleanText(data.location)]);

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet = getSheet();
    sheet.appendRow(row);
    updateSummary();
  } finally {
    lock.releaseLock();
  }
  return respond({ ok: true });
}

/** 스프레드시트를 열면 메뉴에 "집계 새로고침"이 생긴다 (results를 직접 고친 뒤 사용). */
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu("세미나 집계")
    .addItem("집계 새로고침", "updateSummary")
    .addToUi();
}

/**
 * results 탭을 읽어 summary 탭을 다시 만든다.
 * 같은 이름이 같은 회차에 여러 번 응답했으면 마지막 응답만 센다.
 * (기기 구분용 anonId는 기록만 하고 집계에는 쓰지 않는다.)
 */
function updateSummary() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const source = ss.getSheetByName(SHEET_NAME);
  const summary =
    ss.getSheetByName(SUMMARY_SHEET_NAME) || ss.insertSheet(SUMMARY_SHEET_NAME);

  const values = source ? source.getDataRange().getValues() : [];
  const header = values.length ? values[0] : [];
  const col = (name) => header.indexOf(name);
  const iSession = col("session");
  const iType = col("type");
  const iName = col("name");
  const iLocation = col("location");

  const rows = values.slice(1).filter((r) => /^[EI][SN][TF][JP]$/.test(r[iType]));
  const latest = new Map();
  rows.forEach((r, idx) => {
    // 띄어쓰기 차이는 무시한다 ("마리아 수녀" = "마리아수녀").
    const name = iName >= 0 ? String(r[iName] || "").replace(/\s+/g, "") : "";
    // 이름을 비워 둔 응답은 누구인지 알 수 없으니 각각 한 명으로 센다.
    const key = name ? r[iSession] + "|" + name : "row" + idx;
    latest.set(key, r); // 시간순으로 쌓이므로 뒤의 응답이 덮어쓴다.
  });
  const people = Array.from(latest.values()).map((r) => ({
    session: String(r[iSession] || "") || "(회차 없음)",
    type: r[iType],
    name: iName >= 0 ? String(r[iName] || "").trim() : "",
    location: iLocation >= 0 ? String(r[iLocation] || "").trim() : "",
  }));

  const sessions = unique(people.map((p) => p.session)).sort();
  const total = people.length;
  const out = [];
  const sectionRows = [];

  out.push(["세미나 응답 집계", "", "업데이트: " + formatNow()]);
  out.push(["전체 응답 " + rows.length + "건 · 중복 제외 " + total + "명 (같은 이름·같은 회차는 마지막 응답만)"]);
  out.push([]);

  // 1) 유형별
  sectionRows.push(out.length);
  out.push(["유형", "이름", "인원", "비율"].concat(sessions));
  TYPES.forEach(([code, name]) => {
    const matched = people.filter((p) => p.type === code);
    out.push(
      [code, name, matched.length, ratio(matched.length, total)].concat(
        sessions.map((s) => matched.filter((p) => p.session === s).length),
      ),
    );
  });
  out.push(
    ["합계", "", total, total ? 1 : 0].concat(
      sessions.map((s) => people.filter((p) => p.session === s).length),
    ),
  );
  out.push([]);

  // 2) 지표별 (E/I, S/N, T/F, J/P)
  sectionRows.push(out.length);
  out.push(["지표", "", "인원", "비율"].concat(sessions));
  POLES.forEach((pole, i) => {
    const pos = Math.floor(i / 2);
    const matched = people.filter((p) => p.type.charAt(pos) === pole);
    out.push(
      [pole, "", matched.length, ratio(matched.length, total)].concat(
        sessions.map((s) => matched.filter((p) => p.session === s).length),
      ),
    );
  });
  out.push([]);

  // 3) 위치별 × 유형별 인원 (0명인 칸은 읽기 쉽게 비워 둔다)
  const typeCodes = TYPES.map(([code]) => code);
  sectionRows.push(out.length);
  out.push(["위치", "", "인원", "비율", "가장 많은 유형"].concat(typeCodes));
  const locations = unique(people.map((p) => p.location || "(미입력)")).sort();
  locations.forEach((loc) => {
    const matched = people.filter((p) => (p.location || "(미입력)") === loc);
    out.push(
      [loc, "", matched.length, ratio(matched.length, total), topTypes(matched)].concat(
        typeCodes.map((code) => matched.filter((p) => p.type === code).length || ""),
      ),
    );
  });
  out.push(
    ["합계", "", total, total ? 1 : 0, topTypes(people)].concat(
      typeCodes.map((code) => people.filter((p) => p.type === code).length || ""),
    ),
  );
  out.push([]);

  // 4) 유형별 명단
  sectionRows.push(out.length);
  out.push(["유형", "이름", "인원", "", "명단 (이름 · 위치)"]);
  TYPES.forEach(([code, name]) => {
    const matched = people.filter((p) => p.type === code);
    const list = matched
      .map((p) => (p.name || "(이름 없음)") + (p.location ? " · " + p.location : ""))
      .join(", ");
    out.push([code, name, matched.length, "", list]);
  });

  const width = Math.max.apply(null, out.map((r) => r.length).concat([5]));
  const grid = out.map((r) => r.concat(Array(width - r.length).fill("")));

  summary.clear();
  summary.getRange(1, 1, grid.length, width).setValues(grid);
  summary.getRange(1, 1).setFontWeight("bold").setFontSize(14);
  summary.getRange(2, 1).setFontColor("#666666");
  sectionRows.forEach((r) => {
    summary.getRange(r + 1, 1, 1, width).setFontWeight("bold").setBackground("#fde68a");
  });
  summary.getRange(1, 4, grid.length, 1).setNumberFormat("0.0%");
  summary.setColumnWidth(2, 150);
  summary.setColumnWidth(5, 160);
}

function ratio(n, total) {
  return total ? n / total : 0;
}

function topTypes(people) {
  const tally = {};
  people.forEach((p) => (tally[p.type] = (tally[p.type] || 0) + 1));
  const max = Math.max.apply(null, Object.values(tally).concat([0]));
  if (!max) return "";
  return Object.keys(tally)
    .filter((t) => tally[t] === max)
    .sort()
    .join(", ") + " (" + max + "명)";
}

function unique(list) {
  return Array.from(new Set(list));
}

function formatNow() {
  return Utilities.formatDate(new Date(), "Asia/Seoul", "yyyy-MM-dd HH:mm");
}

function cleanText(value) {
  return String(value || "").replace(/\s+/g, " ").trim().slice(0, 40);
}

function getSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) sheet = ss.insertSheet(SHEET_NAME);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
  } else if (sheet.getLastColumn() < HEADERS.length) {
    // 예전 버전으로 만든 시트: 뒤에 새 열(name, location) 헤더만 채운다.
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
  }
  return sheet;
}

function respond(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON,
  );
}
