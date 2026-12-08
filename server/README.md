# assist 서버 — 돈이 나가는 유일한 문

6장 **자유 입력**만 이 서버를 거친다. 1~5장과 6장 조립은 이 서버를 전혀 부르지 않는다.

## 1. 가장 중요한 규칙

**API 키를 앱이나 웹 코드에 절대 넣지 않는다.** 키가 클라이언트에 들어가면
꺼내 쓰는 사람이 생기고 청구서는 운영자에게 온다. 키는 이 서버의 환경변수에만 둔다.
응답 어디에도 키를 싣지 않는다.

## 2. 상한이 두 겹이다

| 겹 | 환경변수 | 기본값 | 넘으면 |
| --- | --- | --- | --- |
| 기기 하루 | `LIMIT_USER_DAILY` | 15 | `429 user_daily` — "오늘 쓸 수 있는 횟수를 다 썼어요" |
| 서비스 전체 하루 | `LIMIT_GLOBAL_DAILY` | 2000 | `503 daily_closed` — **"오늘 실습이 마감됐습니다"** |
| 짧은 시간 반복 | `LIMIT_BURST_COUNT` / `LIMIT_BURST_WINDOW` | 6회 / 60초 | `429 too_fast`, 그 기기만 `LIMIT_BURST_COOLDOWN`(기본 600초) 정지 |

전체 상한을 먼저 본다. **돈이 나가는 것보다 하루 막히는 쪽이 낫다.**
하루는 한국 시간 자정에 끊는다.

## 3. 비용을 낮추는 네 가지가 코드에 들어 있다

1. **가장 저렴한 소형 모델** — `ASSIST_MODEL` 기본 `gemini-3.5-flash-lite`.
   아이 과제 수준에 큰 모델이 필요 없다.
2. **출력 길이 상한** — `ASSIST_MAX_OUTPUT` 기본 220 토큰. 답이 길 필요가 없다.
3. **대화 기록을 쌓지 않는다** — 매 요청은 한 건이다. 앞의 대화를 다시 보내지 않는다.
   비용이 가장 많이 새는 곳이 여기다.
4. **정규화 캐시** — 조립된 지시를 정규화(`lib/prompt.js`)해 해시로 캐시한다.
   같은 조합은 캐시에서 나오고 **횟수를 깎지 않는다**(`source: "cache"`).

이미지 생성은 넣지 않는다. 한 장 단가가 텍스트의 수십 배이고 아이는 계속 누른다.

## 4. 환경변수

| 이름 | 필수 | 설명 |
| --- | --- | --- |
| `GEMINI_API_KEY` | ● | 모델 키. 이 서버에만 둔다 |
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` | ● (운영) | 카운터 공유 저장소 |
| `ALLOW_ORIGIN` | ● (웹) | 허용할 출처. 쉼표로 여럿. 비우면 localhost 만 허용 |
| `ASSIST_MODEL` | | 기본 `gemini-3.5-flash-lite` |
| `ASSIST_MAX_OUTPUT` | | 기본 220 |
| `ASSIST_CACHE_TTL` | | 기본 30일(초) |
| `LIMIT_*` | | 위 표 참고 |
| `ASSIST_KEYLESS` | | `1`이면 키를 앞단 게이트웨이가 넣어 주는 환경으로 본다 |

> **운영에서 공유 저장소를 반드시 붙인다.** 서버리스는 요청마다 다른 인스턴스에서
> 돌 수 있어서 메모리 카운터로는 전체 하루 상한이 새어 나간다. 저장소가 없으면
> 뜰 때 경고를 찍는다.

## 5. API

### `GET /api/assist?device=<id>`
오늘 남은 횟수와 마감 여부. 화면에 남은 횟수를 띄울 때 쓴다.

```json
{ "ok": true, "userLeft": 12, "globalLeft": 1840, "closed": false }
```

### `POST /api/assist`

```json
{ "deviceId": "a1b2c3...", "mode": "free", "unlocked": true, "text": "..." }
```

`mode` 는 `combo`(조립) 또는 `free`(자유 입력). 자유 입력은 해금한 사용자만.

성공:
```json
{ "ok": true, "source": "model" | "cache", "text": "...", "userLeft": 11, "globalLeft": 1839 }
```

실패 코드: `daily_closed` `user_daily` `too_fast` `locked` `blocked` `bad_request` `no_key` `model_error`

## 6. 저장하지 않는 것

아이가 쓴 글을 저장하지 않는다. 캐시 키는 해시이고 캐시 값은 결과 문장뿐이다.
진행 상황·이름·기획서는 전부 기기에만 있고 이 서버로 오지 않는다.
`deviceId` 는 앱이 무작위로 만든 문자열이며 서버는 그 뜻을 모른다.

## 7. 로컬에서 돌리기

```bash
cd server && npm install
GEMINI_API_KEY=... node server.js
```

웹을 `http://localhost:8099` 로 띄우면 기본 CORS 설정으로 바로 붙는다.

## 8. 아직 붙이지 않은 것

- **영수증 검증.** 지금은 클라이언트가 보낸 `unlocked` 를 힌트로만 쓴다.
  실제로 돈을 막는 것은 위 상한이다. Google Play Developer API 서비스 계정을 붙여
  `purchases.products.get` 으로 검증하는 자리를 `api/assist.js` 에 주석으로 남겨 뒀다.
