# 베르셀에 올리기

웹과 앱이 **같은 `web/` 폴더**를 쓴다. 베르셀은 그 폴더를 정적으로 뿌리고,
함수는 `api/assist.js` 하나만 올린다. 빌드 과정은 없다 — 올라가는 것이 곧 소스다.

```
저장소 뿌리
├── web/              ← 베르셀이 그대로 뿌린다 (outputDirectory)
├── api/assist.js     ← 함수 하나. 본문은 server/api/assist.js 를 부른다
├── server/           ← 그 본문과 lib (로컬 서버도 같은 파일을 쓴다)
└── vercel.json
```

**함수가 하나뿐인 이유**는 외부 호출이 일어나는 자리가 6장 자유 입력 하나뿐이기 때문이다
(`docs/COST.md`). 1~5·7·8장은 호출이 0회라 정적 파일만으로 끝까지 돌아간다.

---

## 1. 올리기

```bash
npm i -g vercel
```

```bash
cd <저장소> && vercel link
```

```bash
vercel --prod
```

깃허브를 연결하면 `claude/...` 브랜치는 미리보기, 기본 브랜치는 운영으로 나간다.

**대시보드에서 아무것도 고를 필요가 없다.** Framework Preset 은 Other,
Build Command 는 비우고, Output Directory 는 `vercel.json` 이 `web` 으로 정해 둔다.

---

## 2. 환경변수 — 이것이 전부다

Vercel → Project → Settings → Environment Variables.
**Production 과 Preview 양쪽에 넣는다.** 넣지 않으면 6장 자유 입력만 막히고
나머지 장은 그대로 돌아간다.

| 이름 | 꼭 필요한가 | 무엇 |
| --- | --- | --- |
| `GEMINI_API_KEY` | **예** | 모델 키. 없으면 자유 입력이 `no_key` 로 받는다 |
| `UPSTASH_REDIS_REST_URL` | **예(운영)** | 전체 하루 상한을 세는 공유 저장소 |
| `UPSTASH_REDIS_REST_TOKEN` | **예(운영)** | 위와 한 쌍 |
| `ASSIST_MODEL` | 아니오 | 기본 `gemini-3.5-flash-lite` |
| `LIMIT_USER_DAILY` | 아니오 | 기본 15 (기기 하루) |
| `LIMIT_GLOBAL_DAILY` | 아니오 | 기본 2000 (서비스 전체 하루) |
| `LIMIT_BURST_WINDOW` · `LIMIT_BURST_COUNT` · `LIMIT_BURST_COOLDOWN` | 아니오 | 기본 60초 / 6회 / 600초 |
| `ASSIST_CACHE_TTL` | 아니오 | 기본 30일(초) |

**키를 `web/` 안 어디에도 넣지 않는다.** `web/js/assist.js` 는 `/api/assist` 만 부른다.
`NEXT_PUBLIC_` 같은 접두사를 붙이지 않는다 — 이 저장소에는 번들러가 없어서
클라이언트로 새어 나갈 통로 자체가 없다. 그 상태를 유지한다.

### Upstash 를 빼먹으면 생기는 일

서버리스는 요청마다 다른 인스턴스에서 돈다. 메모리로 세면 **전체 하루 상한이
인스턴스 수만큼 늘어난다.** `server/lib/store.js` 가 뜰 때 경고를 찍지만,
경고는 돈을 막지 못한다. 운영 배포 전에 넣는다.

Upstash → Redis → Create database → REST API 칸의 `UPSTASH_REDIS_REST_URL` 과
`UPSTASH_REDIS_REST_TOKEN` 을 그대로 복사한다. 무료 등급으로 충분하다 —
저장하는 것은 **숫자와 캐시 문장뿐**이고 아이가 쓴 글은 올라가지 않는다.

---

## 3. 올린 뒤 확인하는 것

```bash
curl -s -o /dev/null -w '%{http_code}\n' https://<도메인>/
```

```bash
curl -s https://<도메인>/api/assist -X POST -H 'content-type: application/json' --data '{}'
```

- 첫 줄이 `200` 이면 정적이 붙었다
- 둘째 줄이 `{"ok":false,...}` 로 **JSON** 이 오면 함수가 붙었다.
  HTML 이 오면 `api/assist.js` 가 뿌리에 없는 것이다
- 브라우저로 열어 1장을 한 마디 풀어 본다. 여기까지는 키 없이도 돌아간다
- 6장 자유 입력을 한 번 눌러 본다. 키가 붙었으면 문장이 오고,
  안 붙었으면 "지금은 조수를 부를 수 없어요" 가 온다 — **흰 화면이 아니라 문장이어야 한다**

---

## 4. 로컬에서 돌리는 법은 그대로다

```bash
GEMINI_API_KEY=... node server/server.js
```

`server/server.js` 와 베르셀이 **같은 `server/api/assist.js`** 를 부른다.
로컬에서 되는데 운영에서 안 되면 원인은 코드가 아니라 환경변수다.

---

## 5. 앱(구글 플레이)과의 관계

안드로이드는 `web/` 을 Capacitor 로 감싸 **기기 안에서** 연다. 정적 파일을
베르셀에서 받아오지 않는다. 앱이 베르셀을 쓰는 곳은 `/api/assist` 하나뿐이다.

그래서 앱 빌드에는 **그 도메인을 절대 주소로 박아야 한다.**
`web/js/assist.js` 의 `ASSIST_ENDPOINT` 를 `https://<도메인>/api/assist` 로 준다.
웹에서는 같은 출처라 비워 두면 된다.

배포가 앱 심사를 막지 않는다 — 웹을 먼저 띄워 두면 스토어 심사에
**작동하는 링크 하나**를 낼 수 있다. 그게 `docs/STORE.md` 의 소개 링크 자리다.
