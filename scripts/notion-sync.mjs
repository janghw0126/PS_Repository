// push된 문제 폴더(백준/프로그래머스)를 Notion "문제 풀이" DB에 페이지로 만든다.
// 환경 변수:
//   NOTION_TOKEN        Notion 내부 통합 토큰 (DRY_RUN이면 불필요)
//   NOTION_DATABASE_ID  대상 DB id (기본: 문제 풀이 DB)
//   BEFORE, AFTER       push 범위 커밋 SHA
//   PROBLEMS            수동 실행용: 공백/쉼표로 구분한 문제 번호 (있으면 BEFORE/AFTER 대신 사용)
//   DRY_RUN=1           Notion에 쓰지 않고 만들 내용을 출력
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import path from "node:path";

const DATABASE_ID = process.env.NOTION_DATABASE_ID || "429990656eef80469387ff364bc95784";
const TOKEN = process.env.NOTION_TOKEN;
const DRY_RUN = process.env.DRY_RUN === "1";
// 레포 최상위 폴더 이름 → Notion "플랫폼" 값
const PLATFORM = { 백준: "백준", 프로그래머스: "프로그래머스", SWEA: "SWEA", goormlevel: "구름", 구름: "구름" };
const SITES = Object.keys(PLATFORM);
const FOLDER_RE = /^(\d+)\.\s*(.+)$/u;

const git = (...args) => execFileSync("git", ["-c", "core.quotepath=false", ...args], { encoding: "utf8" });
const splitZ = (s) => s.split("\0").filter(Boolean);

// ---------- 대상 폴더 찾기 ----------
function problemDirOf(file) {
  const parts = file.split("/");
  if (parts.length < 4 || !SITES.includes(parts[0]) || !FOLDER_RE.test(parts[2])) return null;
  return parts.slice(0, 3).join("/");
}

function changedDirs() {
  const problems = (process.env.PROBLEMS || "").split(/[\s,]+/).filter(Boolean);
  let files;
  if (problems.length) {
    files = splitZ(git("ls-files", "-z")).filter((f) => {
      const dir = problemDirOf(f);
      return dir && problems.includes(path.basename(dir).match(FOLDER_RE)[1]);
    });
  } else {
    const before = process.env.BEFORE || "";
    const after = process.env.AFTER || "HEAD";
    files = /^0*$/.test(before)
      ? splitZ(git("diff-tree", "--root", "--no-commit-id", "--name-only", "-r", "-z", after))
      : splitZ(git("diff", "--name-only", "-z", "--diff-filter=AM", before, after));
  }
  return [...new Set(files.map(problemDirOf).filter(Boolean))].filter((d) => existsSync(d));
}

// ---------- README 파싱 ----------
function htmlToText(html) {
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|li|div|tr|h\d|pre)>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&")
    .replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

function sections(md) {
  const out = {};
  const parts = md.split(/^###\s+/m).slice(1);
  for (const p of parts) {
    const nl = p.indexOf("\n");
    out[p.slice(0, nl).trim()] = p.slice(nl + 1).trim();
  }
  return out;
}

const PROGRAMMERS_TYPE = {
  해시: "해시를 사용한 집합과 맵",
  "스택/큐": "스택",
  힙: "우선순위 큐",
  "힙(Heap)": "우선순위 큐",
  정렬: "정렬",
  완전탐색: "브루트포스 알고리즘",
  탐욕법: "그리디 알고리즘",
  "탐욕법(Greedy)": "그리디 알고리즘",
  동적계획법: "다이나믹 프로그래밍",
  "동적계획법(Dynamic Programming)": "다이나믹 프로그래밍",
  "깊이/너비 우선 탐색(DFS/BFS)": "그래프 탐색",
  이분탐색: "이분 탐색",
  그래프: "그래프 이론",
};

const LANG = {
  js: ["javascript", "node.js"], mjs: ["javascript", "node.js"], ts: ["typescript", "TypeScript"],
  py: ["python", "Python"], java: ["java", "Java"], c: ["c", "C"], cc: ["c++", "C++"], cpp: ["c++", "C++"],
  kt: ["kotlin", "Kotlin"], swift: ["swift", "Swift"], go: ["go", "Go"], rs: ["rust", "Rust"],
  rb: ["ruby", "Ruby"], sql: ["sql", "SQL"], sh: ["shell", "Shell"], cs: ["c#", "C#"],
  html: ["html", "HTML"], bas: ["visual basic", "Basic"], ada: ["plain text", "Ada"], gs: ["plain text", "Golfscript"],
};

function parseProblem(dir) {
  const site = dir.split("/")[0];
  const [, num, folderTitle] = path.basename(dir).match(FOLDER_RE);
  const readme = existsSync(`${dir}/README.md`) ? readFileSync(`${dir}/README.md`, "utf8") : "";
  const sec = sections(readme);
  const head = readme.match(/^#\s*\[(.+?)\]\s*(.+)\s+-\s+\d+\s*$/m);
  const link = readme.match(/\[문제 링크\]\((.+?)\)/)?.[1] ?? "";

  let types = [];
  if (sec["분류"]) types = sec["분류"].split(",").map((s) => s.trim()).filter(Boolean);
  else if (sec["구분"]) {
    const last = sec["구분"].split(">").pop().trim();
    if (last) types = [PROGRAMMERS_TYPE[last] ?? last];
  }
  types = types.map((t) => t.replace(/,/g, " "));

  const dateM = (sec["제출 일자"] || "").match(/(\d{4})년\s*(\d{2})월\s*(\d{2})일/);
  const codes = readdirSync(dir)
    .filter((f) => f !== "README.md" && !f.startsWith("."))
    .map((f) => {
      const ext = f.split(".").pop().toLowerCase();
      return { file: f, lang: LANG[ext] ?? ["plain text", ext], body: readFileSync(`${dir}/${f}`, "utf8") };
    })
    .filter((c) => !/\.(md|png|jpe?g|gif|svg)$/i.test(c.file));

  const perf = (sec["성능 요약"] || "").replace(/\s+/g, " ").trim();
  const perfWithLang = /언어:/.test(perf) || !codes.length ? perf : `${perf}, 언어: ${codes.map((c) => c.lang[1]).join(", ")}`;

  return {
    dir, site, platform: PLATFORM[site], num,
    title: head?.[2] ?? folderTitle,
    level: head?.[1] ?? dir.split("/")[1],
    link, types, perf: perfWithLang,
    date: dateM ? `${dateM[1]}-${dateM[2]}-${dateM[3]}` : null,
    statement: htmlToText(sec["문제 설명"] || ""),
    input: htmlToText(sec["입력"] || ""),
    output: htmlToText(sec["출력"] || ""),
    codes,
  };
}

// ---------- Notion 블록 ----------
const chunk = (s, n = 1900) => {
  const out = [];
  for (let i = 0; i < s.length; i += n) out.push(s.slice(i, i + n));
  return out.length ? out : [""];
};
const text = (content, link) => chunk(content).map((c) => ({ type: "text", text: { content: c, ...(link ? { link: { url: link } } : {}) } }));
const block = (type, rich_text, extra = {}) => ({ object: "block", type, [type]: { rich_text, ...extra } });
const h2 = (s) => block("heading_2", text(s));
const bullet = (rt) => block("bulleted_list_item", typeof rt === "string" ? text(rt) : rt);
const para = (s) => block("paragraph", text(s));

function buildBlocks(p) {
  const siteName = p.platform;
  const info = [
    bullet(`난이도: ${p.level}`),
    bullet([...text("문제 링크: "), ...text(`${siteName} ${p.num}`, p.link || undefined)]),
  ];
  if (p.perf) info.push(bullet(`성능: ${p.perf}`));
  if (p.date) info.push(bullet([...text("제출 일자: "), { type: "mention", mention: { date: { start: p.date } } }]));

  const summary = [];
  if (p.statement) summary.push(para(p.statement));
  if (p.input) summary.push(para(`입력: ${p.input}`));
  if (p.output) summary.push(para(`출력: ${p.output}`));
  if (!summary.length) summary.push(para(`원문은 ${p.link || "문제 링크"}에서 확인`));

  const code = p.codes.flatMap((c) => [
    ...(p.codes.length > 1 ? [para(c.file)] : []),
    block("code", text(c.body).slice(0, 100), { language: c.lang[0] }),
  ]);

  return [
    h2("문제 정보"), ...info,
    h2("문제 요약"), ...summary,
    h2("접근"), bullet(""),
    h2("코드"), ...code,
    h2("오답노트"),
    block("callout", text("틀렸거나 헤맨 부분이 있으면 여기에 적기"), { icon: { type: "emoji", emoji: "📝" }, color: "red_background" }),
    bullet("틀린 이유: "), bullet("놓친 조건 / 반례: "), bullet("고친 방법: "), bullet("다음에 체크할 것: "),
    h2("회고"), bullet(""),
    h2("출처"), bullet([...text("GitHub: "), { type: "text", text: { content: `${p.dir}/` }, annotations: { code: true } }, ...text(" (main)")]),
  ].slice(0, 100);
}

// ---------- Notion API ----------
async function notion(method, endpoint, body) {
  const res = await fetch(`https://api.notion.com/v1/${endpoint}`, {
    method,
    headers: { Authorization: `Bearer ${TOKEN}`, "Notion-Version": "2022-06-28", "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json();
  if (!res.ok) throw new Error(`Notion ${method} ${endpoint} ${res.status}: ${json.message}`);
  return json;
}

async function exists(num, platform) {
  const r = await notion("POST", `databases/${DATABASE_ID}/query`, {
    filter: {
      and: [
        { property: "이름", title: { starts_with: `${num}.` } },
        { property: "플랫폼", select: { equals: platform } },
      ],
    },
    page_size: 1,
  });
  return r.results[0]?.url;
}

async function main() {
  const dirs = changedDirs();
  if (!dirs.length) return console.log("새로 올라온 문제 폴더가 없습니다.");
  if (!DRY_RUN && !TOKEN) throw new Error("NOTION_TOKEN이 없습니다. 레포 Secrets에 등록하세요.");

  let failed = 0;
  for (const dir of dirs) {
    const p = parseProblem(dir);
    const name = `${p.num}. ${p.title}`;
    const payload = {
      parent: { database_id: DATABASE_ID },
      properties: {
        이름: { title: text(name) },
        유형: { multi_select: p.types.map((t) => ({ name: t })) },
        플랫폼: { select: { name: p.platform } },
        ...(p.date ? { "푼 날짜": { date: { start: p.date } } } : {}),
      },
      children: buildBlocks(p),
    };
    if (DRY_RUN) {
      console.log(JSON.stringify(payload, null, 2));
      continue;
    }
    try {
      const url = await exists(p.num, p.platform);
      if (url) { console.log(`건너뜀 (이미 있음): ${name} ${url}`); continue; }
      const page = await notion("POST", "pages", payload);
      console.log(`생성: ${name} ${page.url}`);
    } catch (e) {
      failed++;
      console.error(`실패: ${name}\n  ${e.message}`);
    }
  }
  if (failed) process.exit(1);
}

main().catch((e) => { console.error(e.message); process.exit(1); });
