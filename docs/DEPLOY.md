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

**안 붙어도 서버는 멀쩡히 뜬다.** 메모리로 조용히 돌아간다 — 그래서 위험하다.
서버리스는 요청마다 다른 인스턴스에서 돌고, 메모리로 세면 **전체 하루 상한이
인스턴스 수만큼 늘어난다.** `server/lib/store.js` 가 경고를 찍지만 경고는 돈을 막지 못한다.

#### 만드는 순서

1. [upstash.com](https://upstash.com) 로그인 (GitHub 계정이면 가입 절차가 없다)
2. **Redis** → `Create Database`
3. 이름은 아무거나. 리전은 **도쿄(ap-northeast-1)** — 베르셀 도쿄와 가깝다
4. 종류는 **Regional**. Global 은 복제본마다 돈이 붙는다
5. 만들어진 데이터베이스 화면에서 **Connect** → **REST** 칸을 연다
6. 거기 있는 `UPSTASH_REDIS_REST_URL` 과 `UPSTASH_REDIS_REST_TOKEN` 두 줄을 그대로 복사

무료 등급의 하루·한 달 한도는 Upstash 가 종종 바꾼다. 쓰기 전에
[요금 페이지](https://upstash.com/pricing)에서 지금 숫자를 본다.
우리 쪽 사용량은 자유 입력 1회에 명령 네댓 개이고, 그 위에 하루 2,000회 상한이 걸려 있다.

#### 붙었는지 눌러 본다

```bash
UPSTASH_REDIS_REST_URL=... UPSTASH_REDIS_REST_TOKEN=... node tools/check-store.js
```

`저장소 = redis` 로 시작해 다섯 줄이 전부 `OK` 면 된 것이다.
`저장소 = memory` 면 값이 안 읽힌 것이다 — 따옴표나 줄바꿈이 섞이지 않았는지 본다.
쓰는 키는 `__check:*` 하나뿐이고 60초 뒤에 사라진다.

저장하는 것은 **숫자와 캐시 문장뿐**이다. 캐시 키는 해시이고,
아이가 쓴 글은 여기에도 올라가지 않는다.

---

## 3. 올린 뒤 확인하는 것

**한 줄이면 된다.** 올릴 때마다 이것부터 돌린다.

```bash
node tools/check-live.js https://<도메인>
```

막는 것 여섯 가지(첫 화면·1장 문항·보너스 시간·콘솔 오류·함수·공유 저장소)를
실제 브라우저로 눌러 보고, `vercel.json` 이 읽혔는지도 같이 알려 준다.
하나라도 못 지나면 **끝난 게 아니다.**

손으로 재야 할 때는 아래를 쓴다.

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
- **공유 저장소가 붙었는지는 밖에서 확인할 수 있다** — 브라우저 주소창에
  `/api/assist?device=` 와 열여덟 자 이상의 아무 글자를 붙여 열면
  `"store":"redis"` 가 보인다. `"memory"` 면 환경변수가 안 붙은 것이다
- 6장 자유 입력을 한 번 눌러 본다. 키가 붙었으면 문장이 오고,
  안 붙었으면 "지금은 조수를 부를 수 없어요" 가 온다 — **흰 화면이 아니라 문장이어야 한다**

### 실제로 올려 보고 걸린 것 — 주소 끝의 `/`

베르셀은 `web/landing/index.html` 을 `/landing` 으로 **저절로 이어 주지 않는다.**
`/landing/index.html` 만 열리고 `/landing` 과 `/landing/` 은 404 였다.
`vercel.json` 의 `rewrites` 한 줄과 `trailingSlash: false` 가 그걸 메운다.

### curl 이 403 으로 막히는 것은 고장이 아니다

응답 헤더에 `x-vercel-mitigated: challenge` 가 있으면 베르셀의 봇 차단이다.
본문에는 멀쩡한 우리 HTML 이 들어 있다. **브라우저로 열면 200 이다.**
`curl` 결과만 보고 배포가 깨졌다고 판단하지 않는다 — 브라우저로 한 번 더 본다.

정적 파일(`.css`, `.js`)은 차단되지 않아서, 그쪽이 200 이면 배포 자체는 올라간 것이다.

### vercel.json 이 읽히지 않는 배포가 있다

올려 놓은 주소가 **게임은 멀쩡히 돌아가는데** 이 둘이 같이 비는 일이 있었다.

- `/landing` 이 404 (`/landing/index.html` 만 열린다)
- 응답에 `x-content-type-options` · `referrer-policy` 가 없다

둘 다 `vercel.json` 에서 나오는 것이라, **하나가 비면 둘이 같이 빈다.**
빠진 건 파일이 아니라 `vercel.json` 자체다 — 그 배포가 저장소 뿌리의 그 파일을
읽지 않은 것이다. 프로젝트 Settings → General → **Root Directory** 가 비어 있는지 본다.
`web` 이 박혀 있으면 베르셀은 `web/vercel.json` 을 찾고, 그건 없다.

`node tools/check-live.js` 가 이 둘을 묶어서 알려 준다. 게임이 돌아간다는 것만으로는
안 걸리는 종류라서, 눌러 보지 않으면 모른다.

### 환경변수는 넣은 뒤의 배포에만 들어간다

`store` 가 `memory` 로 나오는 가장 흔한 이유다. 변수를 넣는 것만으로는
**이미 올라가 있는 배포가 바뀌지 않는다.** 넣은 뒤에 Deployments → 맨 위 → **Redeploy**
를 한 번 눌러야 그 배포가 변수를 들고 다시 만들어진다.

Production · Preview 칸이 따로인 것도 같이 본다. Production 에만 넣고 Preview 에서
확인하면 계속 `memory` 로 보인다.

### 주소를 바꿀 때

프로젝트 이름을 바꿔도 **`<새이름>.vercel.app` 이 저절로 따라오지는 않았다.**
이름만 바꾸고 그 주소를 열었더니 `404 DEPLOYMENT_NOT_FOUND` 였고,
프로젝트의 Domains 칸에는 엉뚱하게 늘어난 이름(`...-eight.vercel.app`)이 있었다.

주소는 **Settings → Domains → Add Domain** 에서 `<원하는이름>.vercel.app` 을
전부 적어 넣어야 붙는다. 붙인 뒤 `node tools/check-live.js <새주소>` 로 눌러 본다.

- **저장소에는 배포 주소가 한 군데도 없다.** 이름을 바꿔도 고칠 코드가 없다 —
  주소가 필요한 자리는 `web/config.js` 한 줄뿐이고, 웹에서는 비워 둔다
- **옛 주소는 더 이상 내 것이 아니다.** 남이 가져갈 수 있으니 어디에도 남겨 두지 않는다.
  이미 누구에게 보냈다면 새 주소를 다시 보낸다
- 스토어에 낼 주소라면 이름을 줄이는 것으로 끝내지 말고 도메인을 산다.
  심사 서류의 `*.vercel.app` 은 "임시로 띄운 것"으로 읽힌다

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
