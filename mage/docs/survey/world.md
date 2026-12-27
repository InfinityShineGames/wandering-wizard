# 세계 객체에 든 것 — 사실 조사

대상: `/home/claude/review_6/mage/sky` (커밋 9c4e94d). 설계는 제안하지 않고 센 것만 적는다.

## 잰 법과 못 잰 것

- **돌려서 센 것.** 원본은 그대로 두고, 불러올 때 소스의 모든 읽기와 쓰기에 기록 함수를 끼워 「어느 파일 몇째 줄의 어느 함수가 어느 칸을 읽고 쓰나」를 적었다(`/tmp/inv/hook.mjs`). 끼운 엔진과 원본의 저장 해시가 같았다(brook 200 · 600 · 3,600걸음에서 견줌). 별칭(`const S = this.store[ref]; S[x].push`)으로 바꾸는 것도 객체에 붙인 이름표로 잡힌다
  - 돌린 판: brook 씨 1 3,600걸음 · 씨 7 2,880걸음, hill · river 2,880걸음, sky 씨 1 · 5 2,880걸음. 여기에 시험 파일 열다섯(law · law2 · order · hands · give · hurt · push8 · things · stuff · slips · flip · minds · speech · plea · scenes)
  - 기록을 끼운 채 돌린 시험에서 law 두 개와 hurt 하나가 떨어진 것을 봤다. 원본에서도 떨어지는지는 확인하지 않았고, 뒤쪽 시험들의 결과는 다 보지 못했다(못 잼)
- **`†` 가 붙은 줄과 파일은 코드만 읽은 것이다.** 위 판에서 돌지 않아 구문이나 눈으로 붙였다. 빠진 줄이 있을 수 있다
- **못 잰 것:** 시험 스무 개 남짓(rest · place · every · river · hill · brook · sky · war · door …)은 재다 멈췄다. 문 너머(`W.far`) 안쪽, 이레 넘게 살아야 나오는 일(집이 무너지고 다시 서기, 문이 열리는 날)은 돌려 보지 못했다. 저장했다 이을 때 어긋나는지는 코드로만 봤다
- 「읽는 파일」에서 「화면」 뒤는 이름을 찾은 것이라 우연히 같은 이름이 섞일 수 있다
- 줄 번호 뒤의 이름은 그 줄이 든 함수다. 스크립트: `hook.mjs`(기록) `run.mjs`(돌리기) `merge.mjs`(모으기) `stat2.mjs`(구문) `doc.mjs`(이 글 짜기). 줄마다의 날것은 `/tmp/inv/out/*.json`

## 수

- `World.prototype` 의 함수 526, 읽기 전용 값 3(`h` · `day` · `water`). 파일별: world 132 · span 52 · hands 45 · doing 40 · body3 36 · flow 27 · place 26 · hurt 22 · heat 20 · push 17 · rest 15 · stream 15 · give 13 · stood 12 · grown 12 · mouth 12 · shelter 10 · raise 8 · sense 7 · shell 5
- 세계 객체의 칸 76, 사람의 칸 112, 기억의 칸 129
- 저장에서 빠지는 세계의 칸 14: `log` `trail` `shown` `watched` `moves` `stirred` `hands` `leanB` `prL` `prT` `prN` `hiL` `hiT` `hiN` 은 버리고, `sea` 는 `Pool.pack` 으로 줄여 넣고, `base` 는 `log` 길이를 더해 넣는다(world.js:2951)

## 1. 세계 객체가 지닌 값

`new World()` 가 만드는 것과 돌면서 생기는 것을 합쳤다. 「땅」은 1,500걸음 실행에서 그 칸이 보인 땅이다.

### 기준 (5)

- **`seed`** 난수의 씨
  - 꼴 `정수` · 저장됨
  - 바꾸는 데 `world.js:119` 세울 때
  - 읽는 파일 body3 place world
- **`t`** 지금 몇 분째인가. 330(첫날 05:30)에서 시작한다
  - 꼴 `정수` · 저장됨
  - 바꾸는 데 `world.js:120` 세울 때, `world.js:1150` step
  - 읽는 파일 beasts body3 doing flow give grown hands heat hurt mouth place push raise rest sense shell span stood stream world · 화면 ui pix/laid pix/softview pix/view pix/works
- **`n`** 지금까지 `pick` 이 뽑은 난수의 번호. 부를 때마다 1 오르므로 부르는 차례와 횟수가 바뀌면 그 뒤의 난수가 모두 바뀐다
  - 꼴 `정수` · 저장됨
  - 바꾸는 데 `world.js:121` 세울 때, `world.js:298` pick
  - 읽는 파일 world†
- **`dn`** 이번 걸음에 `dice`(놓기 · 물 · 말소리 · 구경거리 쪽 난수)를 부른 횟수. 걸음 끝 `tidy` 가 0으로 되돌린다
  - 꼴 `정수` · 저장됨
  - 바꾸는 데 `place.js:217` dice, `place.js:529` tidy
  - 읽는 파일 place
- **`uid`** 물건 묶음과 줄에 붙이는 번호의 마지막 값
  - 꼴 `정수` · 저장됨
  - 바꾸는 데 `world.js:132` 세울 때, `world.js:331` mark, `world.js:408` take, `hands.js:890·895†` knot4, `rest.js:211` sink, `place.js:500` tumble
  - 읽는 파일 body3 push hands† place† rest† world†

### 기록 (6)

- **`base`** `log` 앞에서 덜어 낸 사건의 수. 사건 번호 = base + 순서
  - 꼴 `정수` · 저장됨
  - 바꾸는 데 `world.js:123` 세울 때, `world.js:2984†` trim
  - 읽는 파일 flow hands rest sense span world raise† · 화면 ui
- **`log`** 일어난 일의 기록
  - 꼴 `[{w,a,t,i,at,g,seen[],d[[누구,무엇,얼마]],…}]` · **저장 안 됨**
  - 바꾸는 데 `world.js:122` 세울 때, `world.js:473` emit, `world.js:510` knew, `world.js:2737` learn, `world.js:2973` load, `world.js:2779†` matter, `world.js:2983†` trim, `hands.js:755` voids, `rest.js:255` fell, `flow.js:137` floods, `flow.js:242` soaks, `flow.js:261†·267†` spillover, `flow.js:295†` cleared, `span.js:1454` gives, `sense.js:53` tell, `raise.js:210†` weathers
  - 읽는 파일 coin feel flow hands hurt known labels mind mouth names rest said sense shelter span span_words talk voice world raise† · 화면 ui pix/view
- **`facts`** 누군가의 기억에 남은 사건의 참(누가 · 무엇). 말이 참인지 재는 `mouth.js real` 만 읽는다. 판단에는 안 간다
  - 꼴 `{사건번호:{a,w,s,t}}` · 저장됨
  - 바꾸는 데 `world.js:124` 세울 때, `world.js:573` witness, `world.js:1341†` dawnless
  - 읽는 파일 mouth world
- **`grabs`** 남의 자리에서 집어 간 일 열이틀치. `real` 만 읽는다
  - 꼴 `[{w,x,own,t}]` · 저장됨
  - 바꾸는 데 `world.js:128` 세울 때, `world.js:1340` dawnless, `hands.js:219·221†` thing4
  - 읽는 파일 mouth world hands†
- **`breaks`** 깨뜨린 일 스무 개. `real` 만 읽는다
  - 꼴 `[{w,x,at,t}]` · 저장됨 · 1,500걸음에서는 안 보임
  - 바꾸는 데 `rest.js:267†·268†` fell
  - 읽는 파일 mouth† rest†
- **`fate`** 없어진 물건이 어떻게 됐나, 요즘 것 90개. 화면(`thingsui.js`)만 읽는다
  - 꼴 `{묶음번호:[때,어떻게,누가,무엇]}` · 저장됨
  - 바꾸는 데 `world.js:133` 세울 때, `world.js:348·349·351` ended
  - 읽는 파일 world · 화면 thingsui

### 날씨 (7)

- **`sky`** 하늘: 맑음 · 비 · 안개 · 바람
  - 꼴 `글자` · 저장됨
  - 바꾸는 데 `world.js:125` 세울 때, `world.js:1210·1212·1214·1215·1217·1218` weather
  - 읽는 파일 beasts flow give hands heat push raise rest shell span world grown† · 화면 ui pix/softview pix/view
- **`dry`** 비가 그친 뒤 며칠째인가
  - 꼴 `정수` · 저장됨
  - 바꾸는 데 `world.js:126` 세울 때, `world.js:1238` weather, `world.js:1245` dawnless
  - 읽는 파일 world
- **`spell`** 여드레마다 뽑는, 이번 여드레에 비가 얼마나 잦은가
  - 꼴 `수` · 저장됨
  - 바꾸는 데 `world.js:127` 세울 때, `world.js:1207†` weather
  - 읽는 파일 world
- **`turned`** 하늘이 바뀐 때. 바람의 방향과 세기도 이 값에서 나온다(`windway` · `windv`)
  - 꼴 `정수` · 저장됨
  - 바꾸는 데 `world.js:1220` weather
  - 읽는 파일 push rest shell world
- **`blowy`** 이번 바람이 여느 바람의 몇 배로 센가
  - 꼴 `수` · 저장됨 · 땅 brook hill
  - 바꾸는 데 `world.js:1224` weather
  - 읽는 파일 push world†
- **`pour`** 지금 비의 세기(시간당 mm). `flow.js waters` 가 정한다. WATER 가 있는 땅만
  - 꼴 `정수` · 저장됨
  - 바꾸는 데 `flow.js:46·53` waters
  - 읽는 파일 flow give heat stream world · 화면 thingsui ui
- **`poured`** 이번 비가 내린 만큼의 합
  - 꼴 `정수` · 저장됨 · 땅 brook hill river
  - 바꾸는 데 `flow.js:52·54` waters
  - 읽는 파일 shell flow†

### 물건 (10)

- **`store`** 자리(집 h1 · 곳 s:이름 · 터 n:x,z · 기슭 c:… · 등 l0 · 지붕 r1)마다 놓인 물건
  - 꼴 `{자리:{물건:[묶음]}}, 묶음 {n,made[],k 묶음번호,id 함께 난 번호,h[[때,어떻게,어디,누가,무엇]],of?,P[[x,y,z,c,s]|[x,y,z,q…]],at?,hand?,day?,wet?,lit?,fill?,fall?,up?,back?}` · 저장됨
  - 바꾸는 데 `world.js:140` 세울 때, `world.js:291·293` fill, `world.js:310` bag, `world.js:313·320†·326` put, `world.js:331·332·333·335·339` mark, `world.js:416·425·428` take, `world.js:914·930` drop3, `world.js:1287·1301·1302` dawnless, `world.js:1360†·1363` grow, `world.js:2597·2604·2605` turn1, `world.js:2803·2806·2807` eat, `hands.js:848·849†` end4, `hands.js:895` knot4, `rest.js:195·210·211·214·215†` sink, `place.js:318·355·361` putDown, `place.js:387·388·390` rebag, `place.js:462·473·474·501·505·507·508` tumble, `place.js:577·596·603·608·611` sort2, `place.js:680` byHand, `place.js:766` sag, `give.js:81` each, `grown.js:67·71·72†` sheds, `flow.js:231·232·237·238†` soaks, `span.js:792·793·794·799·800` adrift, `span.js:808·809·810` strand, `span.js:1399·1404·1473` gives, `span.js:1522` snap2, `span.js:1551†·1552†·1554·1555·1559·1560` fallen, `doing.js:731` comesDown, `heat.js:131·132·133·135` turnInto, `heat.js:338·339` burning, `body3.js:173·174·177·178` snaps, `body3.js:424·453·454` sweeps, `hurt.js:247†·248†` heave
  - 읽는 파일 body3 doing feel flow give grown hands heat hurt keep mind place push raise rest span stood stream stuff world · 화면 thingsui trail pix/brookstock pix/hillstock pix/laid pix/riverstock pix/skystock pix/softview pix/works
- **`heaps`** 일하는 자리에 벌여 놓은 일감과 화로의 불
  - 꼴 `[{ref,at[x,y,z],kind,i,got,now,burn{},hands{사람:1},fire,lit,who,last,h0,hot0,rub,slow{},damp,off}]` · 저장됨
  - 바꾸는 데 `world.js:130` 세울 때, `world.js:2342·2346·2347·2348·2349` heap, `world.js:2394·2429·2452·2453·2455·2456` toils, `world.js:2508` chafes, `world.js:2611·2612·2613·2614·2622·2623·2726·2727` turn1, `world.js:2764·2766·2767·2769·2771·2782·2792·2793·2795·2797` matter, `world.js:2814·2815` feed, `world.js:2834` char, `hands.js:504` benches, `hands.js:738` awaits, `stood.js:442` spills, `heat.js:91` dies, `heat.js:104` rubs, `heat.js:300·304` douse
  - 읽는 파일 give hands heat keep place stood world · 화면 pix/laid pix/view
- **`lamps`** 등마다 켜졌나
  - 꼴 `[참/거짓]` · 저장됨
  - 바꾸는 데 `world.js:144` 세울 때, `world.js:1181` step, `world.js:2680` turn1
  - 읽는 파일 give world · 화면 pix/view
- **`ropes`** 무엇에 매인 줄(종 줄 · 사람이 맨 줄)
  - 꼴 `[{k,ref,end[x,y,z],to{who|post|lot|p,hung…},x?,l? 묶음}]` · 저장됨
  - 바꾸는 데 `world.js:129` 세울 때, `hands.js:897` knot4, `hands.js:909†` unrope
  - 읽는 파일 hands keep sense world
- **`linen`** 쳐 둔 천(말림터)의 매듭 · 알갱이 자리 · 위에 얹힌 것
  - 꼴 `{자리:{on[넷],P[]|null,b{묶음.번째:[자리,자세]}}}` · 저장됨 · 땅 river
  - 바꾸는 데 `rest.js:45` bedOf, `rest.js:160·162·176·177·178·188` sink, `rest.js:298·299·300†` retie, `rest.js:104†·109†` nets
  - 읽는 파일 rest world · 화면 pix/softview
- **`loads`** 여럿이 함께 쥔 긴 것(들보). 사람의 `grip` 이 바로 이 객체다
  - 꼴 `[{x,l 묶음,ref,by{사람:끝},up,moved,a,b,t,pull{},P?}]` · 저장됨 · 땅 brook
  - 바꾸는 데 `world.js:331·332·333·335` mark, `doing.js:254·262·263` grips, `doing.js:297` hoist, `doing.js:309·320·322·329` ungrip, `doing.js:613` seats
  - 읽는 파일 body3 doing give hands heat order place push world · 화면 pix/works
- **`soot`** 아직 재 한 덩이가 안 된 재 부스러기
  - 꼴 `{자리:수}` · 저장됨
  - 바꾸는 데 `world.js:136` 세울 때, `world.js:2820·2823` ash
  - 읽는 파일 world
- **`mulch`** 버림터에서 삭는 중이라 아직 거름 한 덩이가 안 된 무게
  - 꼴 `수` · 저장됨
  - 바꾸는 데 `world.js:131` 세울 때, `world.js:1373·1378` nature
  - 읽는 파일 world
- **`tally`** 자리마다 놓인 것이 몇이었나. 늘고 준 것을 `tidy` 가 알아채는 데 쓴다
  - 꼴 `{자리:정수}` · 저장됨
  - 바꾸는 데 `place.js:555·560` tidy
  - 읽는 파일 place
- **`litter`** 자리마다 굴러 떨어진 채인 것이 있나. `store` 에서 셀 수 있는 값
  - 꼴 `{자리:1}` · 저장됨 · 땅 sky
  - 바꾸는 데 `place.js:553·554` tidy
  - 읽는 파일 place world

### 불 (4)

- **`warm`** 탈 것마다 받은 열이 쌓인 만큼
  - 꼴 `{이름표(l묶음 · 조각):{v}}` · 저장됨
  - 바꾸는 데 `give.js:45·46` each, `heat.js:200·203·205` ignites
  - 읽는 파일 heat give†
- **`ember`** 재 속 불씨가 죽는 때
  - 꼴 `{자리:정수}` · 저장됨
  - 바꾸는 데 `heat.js:76·77·78` banked0, `heat.js:92` dies, `heat.js:97` drowns
  - 읽는 파일 heat world
- **`blaze`** 옮겨 붙은 불. 조각에 붙은 불은 `q` 가 frames · stood 의 조각 객체를 그대로 가리킨다
  - 꼴 `[{k,x,ref,f,part,home,lot,at,P,J,J0,who,src,t,q?}]` · 저장됨 · 땅 river sky
  - 바꾸는 데 `span.js:1409` gives, `span.js:1494` unlink, `heat.js:237·255·271` kindle, `heat.js:300` douse, `heat.js:315·316·328·331·344` burning, `grown.js:99†` sears
  - 읽는 파일 body3 doing give grown heat hurt push raise shelter span stood strain world
- **`lit`** 지금 타는 불 모두. 걸음마다 heaps · blaze 에서 다시 모은 목록이고 그 객체들을 그대로 가리킨다
  - 꼴 `[{at,P,guard,h|b,who}]` · 저장됨
  - 바꾸는 데 `world.js:1172` step, `world.js:2782·2795` matter, `heat.js:91` dies, `heat.js:300·304` douse, `heat.js:328·331` burning, `hands.js:647†` fireside
  - 읽는 파일 beasts body3 give grown heat hurt world hands†

### 땅 (3)

- **`st`** 자리의 상태 수치: 그물이 해진 만큼, 밭 손질, 벌집, 여울의 물고기, 매듭이 풀린 정도 …
  - 꼴 `{자리:{성질:수}}` · 저장됨
  - 바꾸는 데 `world.js:134·135` 세울 때, `world.js:1226` weather, `world.js:1274` dawnless, `world.js:2682·2684` turn1, `rest.js:164·168·192·193·222` sink, `rest.js:108†` nets
  - 읽는 파일 matter rest world · 화면 pix/view
- **`plots`** 밭뙈기: 자란 정도 · 심었나 · 마른 만큼 · 여윈 만큼
  - 꼴 `[{i,own,g,sown,dry,thin,bare?}]` · 저장됨
  - 바꾸는 데 `world.js:143` 세울 때, `world.js:2682·2684` turn1, `world.js:2991·2992` grows, `world.js:1249†·1250†·1251†·1252†` dawnless, `grown.js:122†·123†` sears, `grown.js:140†` roots
  - 읽는 파일 grown matter world · 화면 pix/view
- **`plants`** 한 포기씩 선 것(열매 · 풀 …). on 은 달린 나무의 번호
  - 꼴 `[{ref,x,at,on,hp,off?}]` · 저장됨
  - 바꾸는 데 `grown.js:15·34` sows, `grown.js:53` withers, `grown.js:178` creeps, `grown.js:167†·168†` uproots
  - 읽는 파일 grown world · 화면 pix/laid

### 선 것 (5)

- **`frames`** 사람이 짓고 있거나 지은 것(지붕 · 둑 · 다리 · 움집)
  - 꼴 `[{k,ref,by,t,parts[{x,a,b,p?,r?,rests[],on[],ties,q,up,w,wet,old,post?,deep?,held?{}…}],done,z?,over?,tilt,dir,g,wet,drip?,proof?,hands?,rv,rt,rq}]` · 저장됨 · 땅 brook
  - 바꾸는 데 `world.js:335` mark, `rest.js:63·69†` moulder, `give.js:144·148` each, `raise.js:186·193†·217` weathers, `span.js:376·377·378` runOf, `span.js:726` tread, `span.js:1294·1296·1297·1299·1319·1321†` loosen, `span.js:1409·1411·1412·1413·1483` gives, `span.js:1492·1494·1496` unlink, `span.js:1561` fallen, `push.js:242·244·248` bearFree, `push.js:263·266·267·268` strains, `push.js:358†` topples, `doing.js:137·138·140·141·142†` deemed, `doing.js:515` winds, `doing.js:552` handOn, `doing.js:624·632†·641†·642†·643†·666·667·670·671` seats, `doing.js:732·734` comesDown, `doing.js:932·933·934` drives, `doing.js:979·982·985·989·991·992` propsUp, `doing.js:1027·1029` unheld, `doing.js:1085·1086·1088` shapeOf, `doing.js:712†` unties
  - 읽는 파일 body3 doing flow give heat hurt order place push raise rest shelter span stood strain stuff world · 화면 pix/brookstock pix/works
- **`stood`** 처음부터 서 있던 것(집 · 큰 집 · 나무 · 의자 · 화덕 …)이 지금 남은 조각
  - 꼴 `frames 와 같은 꼴 + own/hall/tree/solid/fix/alive` · 저장됨
  - 바꾸는 데 `stood.js:423` founds, `stood.js:504·505` ages, `stood.js:549` whole, `stood.js:524†` roofs, `give.js:144·148` each, `span.js:1409·1411·1412·1413·1480` gives, `span.js:1492·1494` unlink, `push.js:242·244·248` bearFree, `push.js:357·358†` topples, `doing.js:552` handOn, `doing.js:624·633·635·636·638·639·666·667` seats, `doing.js:932·933·934` drives, `doing.js:1027·1029` unheld, `heat.js:189·200·203·205` ignites, `heat.js:253` kindle
  - 읽는 파일 doing flow give heat order push raise shelter span stood strain world · 화면 pix/lack pix/view
- **`wrecks`** 무너진 자리 여섯 개. 나중에 와서 본 사람이 까닭을 배운다
  - 꼴 `[{k,ref,t,how,deep,turns,tilt,at,x,hands[]}]` · 저장됨 · 땅 brook
  - 바꾸는 데 `span.js:1416` gives
  - 읽는 파일 span
- **`fv`** 선 것이나 땅이나 물 높이가 달라진 횟수. 모듈에 외워 둔 값(shelter · raise · flow)이 이 번호로 낡았는지 안다
  - 꼴 `정수` · 저장됨 · 땅 brook
  - 바꾸는 데 `stood.js:528` roofs, `span.js:1320` loosen, `span.js:1432·1481` gives, `span.js:1588` fallen, `doing.js:675` seats, `doing.js:733` comesDown, `doing.js:938` drives, `doing.js:994` propsUp, `body3.js:189` snaps, `body3.js:573` holes, `stream.js:160†` levels
  - 읽는 파일 body3 doing flow raise shelter span stood stream† · 화면 pix/brookview
- **`graves`** 무덤
  - 꼴 `[{x,z,w 누구,by,t}]` · 저장됨 · 1,500걸음에서는 안 보임
  - 바꾸는 데 `hurt.js:445` covers
  - 읽는 파일 hurt world · 화면 pix/works

### 물 (8)

- **`cuts`** 사람이 판 물길
  - 꼴 `[{k,id,ref,by,t,cells[{c,b,to…}],done,good,over?,deep,side,turn,avoid,fill?}]` · 저장됨 · 1,500걸음에서는 안 보임
  - 바꾸는 데 `flow.js:411·414·415†·416·420·421·424·425` traces, `flow.js:256†·257†` spillover, `flow.js:281†` cleared
  - 읽는 파일 flow shell world · 화면 thingsui
- **`cutn`** 판 물길에 붙이는 번호의 마지막 값
  - 꼴 `정수` · 저장됨 · 1,500걸음에서는 안 보임
  - 바꾸는 데 `flow.js:411` traces
  - 읽는 파일 flow
- **`sea`** 땅 위의 물. `Pool` 객체이고 제 함수(add · draw · dig · bake · step)로 바꾼다. 다만 `cut` · `W` 를 밖에서 곧장 읽고(body3 · hurt · stream · flow), `stream.js spread` 는 `W` · `sum` · `live` 를 곧장 쓴다
  - 꼴 `Pool{W 고인 물,R 흐른 자국,G 흙에 밴 물,cut 파거나 돋운 높이: Int32Array 9216씩, sum{},carry,live,up[],rush, (저장 안 됨: ord,hot,many,seep)}` · 저장됨(`Pool.pack`)
  - 바꾸는 데 `world.js:420` take, `world.js:917` drop3, `world.js:2965` load, `give.js:351` splash, `flow.js:39` waters, `flow.js:612` pourOut, `doing.js:907` wipes, `doing.js:1012` leans, `doing.js:839†` scoops, `wet.js:252` fresh, `wet.js:279·280·281·282` add, `wet.js:288·289` draw, `wet.js:297·298` bake, `wet.js:302·303·304·305` dig, `stream.js:201†·202†·203†` spread
  - 읽는 파일 body3 course doing flow give grown hands heat hurt push shell span stream wet world · 화면 thingsui pix/brookstock pix/works
- **`run`** 개울: 흐르는 양 · 산에서 내려올 물 · 바닥에 부은 것 · 뜬 것. STREAM 이 있는 땅만
  - 꼴 `{up,q,sig,fill{칸:[[무엇,높이,씻긴 만큼]]},in,out,t,n,v,put,lost,gone{},last[],afloat[]}` · 저장됨 · 땅 brook
  - 바꾸는 데 `world.js:331·332·333` mark, `place.js:766` sag, `stream.js:42` running, `stream.js:48·50·51·52·56` courses, `stream.js:269·270·271·274·275·276` heapIn, `stream.js:287·293·294·297` shoves, `stream.js:161†` levels, `stream.js:221†·222†·223†·224†·227†·228†·232†` washes, `span.js:795` adrift, `span.js:808·809·810` strand, `doing.js:772·775†` pours, `doing.js:844` scoops, `doing.js:868·871·872·873†·890†` shovels
  - 읽는 파일 body3 doing flow give grown heat place push span stream stuff world · 화면 pix/brookview pix/works
- **`fl`** 물이 든 집: 언제부터 · 가장 깊었던 만큼 · 어느 쪽에서. `e` 는 log 에 넣은 그 사건 객체라 나중에 본 사람이 거기 덧붙는다
  - 꼴 `{집:{on,max,side,e,saw{}}}` · 저장됨 · 땅 brook river
  - 바꾸는 데 `flow.js:135·142·143·145` floods, `flow.js:179·182` wade
  - 읽는 파일 course flow talk world shell†
- **`blots`** 쏟은 자국. 그림에만 쓴다
  - 꼴 `[{x,at,L,L0,…}]` · 저장됨 · 1,500걸음에서는 안 보임
  - 바꾸는 데 `flow.js:59†·60†` waters, `flow.js:613†` pourOut
  - 읽는 파일 flow · 화면 pix/works
- **`pits`** 꺼진 칸들의 서명. 달라졌는지 알아채는 데
  - 꼴 `정수` · 저장됨 · 1,500걸음에서는 안 보임
  - 바꾸는 데 `body3.js:572` holes
  - 읽는 파일 body3
- **`pitL`** 꺼지거나 깊이 고인 데의 목록. `sea` 에서 다시 셀 수 있는 값이지만 저장된다
  - 꼴 `[[x,z]]` · 저장됨 · 1,500걸음에서는 안 보임
  - 바꾸는 데 `body3.js:574·578` holes
  - 읽는 파일 body3 world

### 짐승 (5)

- **`beasts`** 닭과 고양이
  - 꼴 `[{id,kind,x,z,fx,fz,path,rest,den,to?,in?,hurt?,dead?,gone?,tr[] 그림용 자취}]` · 저장됨
  - 바꾸는 데 `world.js:139` 세울 때, `give.js:166` each, `give.js:240·245·246` gale, `give.js:376·377·378·379·380` bruise, `give.js:392·393` noise, `body3.js:491·492†·494·495·496` washedOff, `beasts.js:32†·34·36·43·50·60·61·62·63·67·68·69·74·75·77·89·90·91·95·99·100` prowl, `beasts.js:137·138·140·142·143·147·148·150·153·155·156` step, `beasts.js:195·196·197` shy
  - 읽는 파일 beasts body3 give hurt place shelter world · 화면 pix/view
- **`mice`** 집마다 쥐가 얼마나 있나
  - 꼴 `{집:수}` · 저장됨
  - 바꾸는 데 `world.js:138` 세울 때, `beasts.js:123` prowl, `beasts.js:202` hunt
  - 읽는 파일 beasts world† · 화면 pix/view
- **`gnaw`** 집마다 쥐가 곡식을 갉은 때
  - 꼴 `{집:정수}` · 저장됨 · 1,500걸음에서는 안 보임
  - 바꾸는 데 `beasts.js:126†` prowl
  - 읽는 파일 beasts
- **`gnawed`** 쥐가 갉아 먹은 것의 합. 읽는 데가 없다
  - 꼴 `정수` · 저장됨 · 1,500걸음에서는 안 보임
  - 바꾸는 데 `beasts.js:125†` prowl
  - 읽는 파일 없음
- **`caught`** 고양이가 잡은 쥐의 수. 읽는 데가 없다
  - 꼴 `정수` · 저장됨 · 땅 brook hill sky
  - 바꾸는 데 `beasts.js:203` hunt
  - 읽는 파일 beasts

### 사람 (2)

- **`p`** 사람. 0번은 비어 있다. 2절
  - 꼴 `[null, 사람…]` · 저장됨
  - 바꾸는 데 `world.js:147` 세울 때, `world.js:1075†` missing, `world.js:2261†` home, `world.js:2563†` short, `world.js:2872†` folk, `hands.js:382†` hands2, `rest.js:277†` owned, `hurt.js:322†` unpin, `mouth.js:25†` do_say, `raise.js:148†` bother
  - 읽는 파일 beasts body3 doing feel flow give hands hurt mouth place push raise rest sense shell span stood stuff world stream† · 화면 beyond pass thingsui trail ui pix/brookview pix/folk pix/laid pix/riverview pix/view pix/works
- **`bodies`** 사람마다 지난번에 적은 앓음과 젖음. 몸의 사건에 「얼마나 나빠졌나」를 셀 때 쓴다(`hurt.js hap`)
  - 꼴 `{사람:{sick,wet}}` · 저장됨 · 땅 brook river sky
  - 바꾸는 데 `world.js:1536` body, `hurt.js:142·144` hap
  - 읽는 파일 hurt world†

### 문 (4)

- **`door`** 문 너머로 가는 문
  - 꼴 `{k 열린 정도,open,pull,far,lend,t?}` · 저장됨
  - 바꾸는 데 `world.js:146` 세울 때, `world.js:2152·2153·2155†·2157†·2158†·2160†` gate, `world.js:2195†·2208†·2211` beyond
  - 읽는 파일 world · 화면 beyond ui pix/view
- **`far`** 문 너머의 세계 통째(`Field` 객체, 제 시계 · 제 난수 · 제 사람 · 대공). 하늘섬만
  - 꼴 `Field{t,seed,n,gate,want,ev[],said[],p[],duke{},embers[],walls[],worn{},gone{},…}` · 저장됨 · 1,500걸음에서는 안 보임
  - 바꾸는 데 `world.js:2194†·2200·2201·2204†·2205·2206·2209†` beyond, `world.js:2217†·2219·2220·2224†·2227†` farStep, `field.js:56` enter, `field.js:252·254·255·299` step, `field.js:803` lord
  - 읽는 파일 field world · 화면 beyond ui
- **`luck`** 문 너머의 씨에 더하는 값. `ui.js:394` 이 넣는다
  - 꼴 `정수` · 저장됨 · 1,500걸음에서는 안 보임
  - 바꾸는 데 `ui.js:394†` (화면)
  - 읽는 파일 world · 화면 ui
- **`watched`** 화면이 문 너머를 보고 있나. `beyond.js` · `ui.js` 가 넣고, 참이면 세계가 문 너머를 흘리지 않는다
  - 꼴 `참/거짓` · **저장 안 됨** · 1,500걸음에서는 안 보임
  - 바꾸는 데 `ui.js:446†` (화면), `beyond.js:151†·156†` (화면)
  - 읽는 파일 world · 화면 beyond ui

### 한 걸음 (9)

- **`hands`** 이번 걸음에 그 자리에 손댄 사람. `tidy` 가 읽고 비운다
  - 꼴 `{자리:{w,took[]}}` · **저장 안 됨**
  - 바꾸는 데 `world.js:424` take, `rest.js:49` stir, `place.js:528` tidy
  - 읽는 파일 place world rest†
- **`stirred`** 이번 걸음에 손이 간 천. `rest` 가 읽고 비운다
  - 꼴 `{자리:{how,w}}` · **저장 안 됨** · 땅 river
  - 바꾸는 데 `rest.js:51·53` stir, `rest.js:120` rest
  - 읽는 파일 rest world
- **`quiet`** 「떨어짐」을 알리지 말라는 표시. 부르는 동안만 1 — `fell` 에 건네는 숨은 인자다
  - 꼴 `0/1` · 저장됨 · 땅 brook sky
  - 바꾸는 데 `give.js:273·276` dropAt, `span.js:1474·1476` gives, `hurt.js:252†·258†` heave
  - 읽는 파일 rest give† hurt† span†
- **`skipUp`** 들보 위에 올려 둔 것은 빼고 덜라는 표시. 부르는 동안만 1 — `take` 에 건네는 숨은 인자다
  - 꼴 `0/1` · 저장됨
  - 바꾸는 데 `hands.js:199·201` thing4
  - 읽는 파일 world hands†
- **`shown`** 이번 걸음에 집고 놓은 것. 화면(ui · pix/laid · pix/view)이 읽는다
  - 꼴 `[{w,x,n,how,o,at,ps?}]` · **저장 안 됨**
  - 바꾸는 데 `world.js:1149` step, `world.js:2134` show, `world.js:2975` load, `place.js:630·631` sort2
  - 읽는 파일 place world · 화면 pix/laid pix/view
- **`trail`** 이번 걸음에 사람이 지난 점들. 화면(`pass.js`)이 읽는다
  - 꼴 `{사람:[[x,z]]}` · **저장 안 됨**
  - 바꾸는 데 `world.js:1148` step, `world.js:2067·2093·2100` walk, `world.js:2974` load, `doing.js:438` hauls
  - 읽는 파일 body3 doing span world · 화면 pass
- **`moves`** 이번 걸음에 떨어지거나 구른 것이 처음 어떤 모습이었나. 화면이 같은 물리를 다시 돌린다
  - 꼴 `[{ref,t,how,B[],wind,boxes[],floor,at,low[],hide?,end…}]` · **저장 안 됨** · 땅 brook river sky
  - 바꾸는 데 `rest.js:173·181` sink, `place.js:425·433·437·440·446·447·458·462·495` tumble, `body3.js:424` sweeps
  - 읽는 파일 body3 doing flow give grown heat hurt place push rest world · 화면 pix/laid pix/softview
- **`dents`** 무거운 것이 떨어진 자국 마흔 개. 화면만 읽는다
  - 꼴 `[[t,x,z,mm]]` · 저장됨 · 1,500걸음에서는 안 보임
  - 바꾸는 데 `give.js:332·333†` lands
  - 읽는 파일 give world · 화면 pix/view
- **`splashes`** 물이 튄 자국 스무 개. 화면만 읽는다
  - 꼴 `[[t,x,y,z,리터,R]]` · 저장됨 · 땅 brook
  - 바꾸는 데 `give.js:352·353` splash
  - 읽는 파일 give world · 화면 pix/view

### 외운 값 (8)

- **`met`** 이 사람들이 살며 겪었을 물건. 세울 때 한 번 센다. Set 이라 저장하면 `{}` 이 된다(다시 쓰는 데는 없다)
  - 꼴 `Set` · 저장됨
  - 바꾸는 데 `world.js:210` met2
  - 읽는 파일 world
- **`leanB`** 비스듬히 기댄 조각들의 둘레 네모. `staked` 가 frames 에서 센다
  - 꼴 `[[x0,x1,z0,z1]]` · **저장 안 됨**
  - 바꾸는 데 `raise.js:93` staked
  - 읽는 파일 body3 world raise†
- **`prL`** 딛고 설 만한 놓인 것(`props3`). prT · prN 이 그것을 센 때와 uid
  - 꼴 `[{ref,x,l,i,p,b,u}]` · **저장 안 됨**
  - 바꾸는 데 `world.js:416` take, `place.js:577·608` sort2, `body3.js:126` props3
  - 읽는 파일 body3 give hands heat hurt mind place push rest span world
- **`prT`** prL 을 센 때
  - 꼴 `정수` · **저장 안 됨**
  - 바꾸는 데 `body3.js:124` props3, `body3.js:188` snaps, `body3.js:425` sweeps
  - 읽는 파일 body3 world
- **`prN`** prL 을 센 때의 uid
  - 꼴 `정수` · **저장 안 됨**
  - 바꾸는 데 `body3.js:125` props3
  - 읽는 파일 body3 world
- **`hiL`** 땅에서 떠 있는 놓인 것(`highs`)
  - 꼴 `[{x,l,i,p,b}]` · **저장 안 됨**
  - 바꾸는 데 `push.js:210` highs
  - 읽는 파일 body3 flow give hands heat hurt mind place push rest span world
- **`hiT`** hiL 을 센 때
  - 꼴 `정수` · **저장 안 됨**
  - 바꾸는 데 `push.js:208` highs
  - 읽는 파일 push world
- **`hiN`** hiL 을 센 때의 uid
  - 꼴 `정수` · **저장 안 됨**
  - 바꾸는 데 `push.js:209` highs
  - 읽는 파일 push world

## 2. 사람 객체의 칸

갈래: 태생(세운 뒤 안 바뀐다) · 몸(참 상태) · 몸짓(하는 중인 일의 진행) · 마음(기억 `mem` 밖에 있는 것) · 그림 · 죽은 칸(쓰기만 하거나 읽기만 한다). 갈래는 읽고 가른 것이다. 태생의 칸은 `world.js:232 born` 에서만 정한다.

### 태생 (6)

- **`id`** 사람의 번호
  - 꼴 `정수`
  - 바꾸는 데 없음
  - 읽는 파일 body3 coin doing feel flow give hands heat hurt known mind mouth needs order place push raise rest rite sense span talk world · 화면 beyond pass thingsui trail ui voice pix/ashview pix/brookview pix/folk pix/riverview pix/view pix/works
- **`age`** 나이. `PEOPLE` 에서 베낀다
  - 꼴 `정수`
  - 바꾸는 데 없음
  - 읽는 파일 body3 course flow hurt mind mouth needs place raise rite shell span talk world · 화면 look pass thingsui ui voice pix/town
- **`t`** 성미 일곱(부지런 · 정직 · 인정 · 믿음 · 말수 · 성미 · 겁)
  - 꼴 `{이름:0~1}`
  - 바꾸는 데 없음
  - 읽는 파일 body3 course feel flow hands hurt mind mouth needs order place rite span talk world · 화면 pass pix/view
- **`frail`** 몸이 약한가
  - 꼴 `참/거짓`
  - 바꾸는 데 없음
  - 읽는 파일 world
- **`aim`** 품고 온 뜻(하늘섬 넷만). 판단이 읽는다
  - 꼴 `글자?`
  - 바꾸는 데 없음
  - 읽는 파일 mind rite talk world · 화면 beyond ui
- **`kit`** 제 몸처럼 지니는 물건
  - 꼴 `[물건]?`
  - 바꾸는 데 없음
  - 읽는 파일 mind · 화면 pix/skystock pix/view

### 몸 (46)

- **`g`** 일곱 괴로움: 허기 · 목마름 · 피로 · 추움 · 외로움 · 신심 · 심심. 앞의 넷은 몸이고 뒤의 셋은 마음이라 한 칸에 둘이 섞여 있다
  - 꼴 `{이름:0~100}`
  - 바꾸는 데 `world.js:1393` settle, `world.js:1472·1473·1474·1485·1486·1487·1489·1490·1491·1534` body, `world.js:1599` chill, `world.js:2149` gate, `world.js:2457·2458` toils, `world.js:2528` chafes, `world.js:2723` turn1, `world.js:2734·2752` learn, `world.js:2245†` home, `hurt.js:453` covers, `hurt.js:332†` unpin, `hands.js:139·140` felt, `hands.js:275` wears, `hands.js:333` do_part, `hands.js:546†·564·565` gulp, `hands.js:711` do_ease, `hands.js:787` jostle, `hands.js:805` pulls, `flow.js:592` slip, `flow.js:299†` cleared, `mouth.js:100·101` prays, `mouth.js:176` utter, `span.js:632` brink, `span.js:775` plunge, `doing.js:154` deemed, `doing.js:510` winds, `doing.js:547·548` steadies, `doing.js:602` seats, `doing.js:762` pours, `doing.js:830` scoops, `doing.js:908` wipes, `doing.js:935` drives, `doing.js:996` propsUp, `doing.js:1009` leans, `doing.js:709†` unties, `body3.js:238·247` feet, `body3.js:354` sinks, `body3.js:714` climb, `body3.js:647†` haul
  - 읽는 파일 body3 course doing flow hands hurt mind mouth needs order place rite sense span talk world · 화면 ui pix/folk pix/view
- **`x`** 서 있는 자리(동서)
  - 꼴 `수`
  - 바꾸는 데 `world.js:177` 세울 때, `world.js:1398` settle, `world.js:2089·2095·2113` walk, `world.js:2242†·2253†` home, `hurt.js:360` unhands, `hurt.js:375` bearing, `hands.js:369` unhand, `hands.js:581` do_pose, `hands.js:784` jostle, `hands.js:831` end4, `give.js:245` gale, `span.js:731·734` tread, `span.js:765·782` plunge, `span.js:829` fords, `doing.js:441` hauls, `doing.js:788` laysDown, `body3.js:224·232·253·261` feet, `body3.js:380` swims, `body3.js:711` climb, `body3.js:305†` falls, `body3.js:649†` haul, `body3.js:528†` washedOff
  - 읽는 파일 beasts body3 doing flow give hands heat hurt mouth order place push rest sense shell shelter span stood world · 화면 beyond pass thingsui ui pix/ashstage pix/ashview pix/brookstage pix/folk pix/hillstage pix/laid pix/riverstage pix/skystage pix/view
- **`z`** 서 있는 자리(남북)
  - 꼴 `수`
  - 바꾸는 데 `world.js:178` 세울 때, `world.js:1399` settle, `world.js:2090·2096·2114` walk, `world.js:2243†·2254†` home, `hurt.js:361` unhands, `hurt.js:376` bearing, `hands.js:370` unhand, `hands.js:582` do_pose, `hands.js:785` jostle, `hands.js:832` end4, `give.js:246` gale, `span.js:763·766·783` plunge, `span.js:830` fords, `doing.js:441` hauls, `doing.js:788` laysDown, `body3.js:224·232·254·262` feet, `body3.js:380` swims, `body3.js:712` climb, `body3.js:306†` falls, `body3.js:650†` haul, `body3.js:527†` washedOff
  - 읽는 파일 beasts body3 doing flow give hands heat hurt mouth order place push rest sense shell shelter span stood world · 화면 beyond pass ui pix/ashview pix/folk pix/laid pix/view
- **`y`** 발이 땅에서 떠 있을 때의 높이. 땅 위면 undefined
  - 꼴 `수?`
  - 바꾸는 데 `span.js:786` plunge, `doing.js:789` laysDown, `body3.js:205†·233·243†·255·263·276` feet, `body3.js:382` swims, `body3.js:713` climb, `body3.js:651†` haul
  - 읽는 파일 body3 push · 화면 beyond ui pix/ashstage pix/ashview pix/brookstage pix/folk pix/hillstage pix/riverstage pix/skystage
- **`gy`** 지난번에 잰 발밑 땅의 높이. 땅이 꺼진 것을 알아채는 데(`aloft`)
  - 꼴 `수`
  - 바꾸는 데 `body3.js:274` feet, `body3.js:478` aloft
  - 읽는 파일 body3
- **`at`** 지금 어느 자리에 있다고 치나. 걷는 동안 null. 자리의 이름이라 x · z 와 겹치는 값이고 어긋날 수 있다
  - 꼴 `자리|null`
  - 바꾸는 데 `world.js:179` 세울 때, `world.js:1397` settle, `world.js:1961` head, `world.js:2115·2120·2121` walk, `world.js:2185†` pass, `world.js:2241†` home, `hurt.js:377` bearing, `hands.js:371` unhand, `mouth.js:299` acts, `span.js:774` plunge, `doing.js:178` comes, `doing.js:379·380` arrives, `doing.js:445` hauls, `doing.js:790` laysDown, `body3.js:383` swims
  - 읽는 파일 beasts course doing hands hurt mind mouth needs order place sense span talk world · 화면 labels pix/ashview pix/folk pix/laid pix/town
- **`fx`** 바라보는 쪽(동서)
  - 꼴 `수`
  - 바꾸는 데 `world.js:2097` walk, `world.js:2867` turn, `hands.js:584` do_pose, `doing.js:439` hauls, `doing.js:791` laysDown, `body3.js:709` climb, `sense.js:39` sounds
  - 읽는 파일 hands hurt world · 화면 pix/folk
- **`fz`** 바라보는 쪽(남북)
  - 꼴 `수`
  - 바꾸는 데 `world.js:2098` walk, `world.js:2868` turn, `hands.js:585` do_pose, `doing.js:440` hauls, `doing.js:792` laysDown, `body3.js:710` climb, `sense.js:40` sounds
  - 읽는 파일 hands hurt world · 화면 pix/folk
- **`hand`** 손과 등에 지닌 물건. store 와 같은 꼴이고 `bag("p1")` 로 store 처럼 쓰인다
  - 꼴 `{물건:[묶음]}`
  - 바꾸는 데 `world.js:313·326` put, `world.js:416·421·425·428` take, `world.js:2490` lights, `give.js:113` each, `doing.js:1013·1016` leans, `hands.js:172†·208†` thing4, `hands.js:254†` fromHand4
  - 읽는 파일 body3 course doing flow give hands heat hurt mind mouth needs order push span stuff world · 화면 thingsui trail pix/folk pix/view
- **`clad`** 겉에 걸친 것
  - 꼴 `물건|null` · 1,500걸음에서는 안 보임
  - 바꾸는 데 `hands.js:266†` wears, `hands.js:310†` do_part
  - 읽는 파일 hands mind world · 화면 labels thingsui trail pix/folk pix/view
- **`cladLot`** 겉에 걸친 그 묶음
  - 꼴 `묶음?` · 1,500걸음에서는 안 보임
  - 바꾸는 데 `hands.js:267†` wears, `hands.js:311†` do_part
  - 읽는 파일 hands† · 화면 thingsui trail
- **`sick`** 앓는 만큼
  - 꼴 `0~100`
  - 바꾸는 데 `world.js:1338` dawnless, `world.js:1458†·1503·1504·1505·1507` body, `world.js:1602` chill, `world.js:2237†` home, `hurt.js:135` wounds, `hurt.js:341·343` worsen, `hands.js:551` gulp, `body3.js:341` drown
  - 읽는 파일 body3 hands hurt mind mouth needs place rite sense span talk world · 화면 pix/folk
- **`wound`** 부위마다 상한 만큼
  - 꼴 `{부위:0~1}?` · 땅 sky
  - 바꾸는 데 `world.js:1321` dawnless, `world.js:2235†` home, `hurt.js:125·126` wounds
  - 읽는 파일 harm hurt mind world · 화면 ui
- **`scar`** 크게 다친 적 있는 부위
  - 꼴 `[부위]?` · 땅 sky
  - 바꾸는 데 `hurt.js:132` wounds, `world.js:2236†` home
  - 읽는 파일 hurt world · 화면 ui
- **`brew`** 먹은 것이 언제 얼마나 탈을 낼까. 아직 안 나타난 일
  - 꼴 `[{t,n,done?}]?` · 1,500걸음에서는 안 보임
  - 바꾸는 데 `world.js:1457†·1465†·1466†` body, `hands.js:563†` gulp
  - 읽는 파일 world
- **`hurt`** 마지막으로 다치거나 쓰러진 때
  - 꼴 `정수?` · 땅 river sky
  - 바꾸는 데 `world.js:1526` body, `hurt.js:131` wounds, `hurt.js:190` drop2
  - 읽는 파일 world
- **`down`** 쓰러졌나
  - 꼴 `참/거짓`
  - 바꾸는 데 `world.js:1522·1528` body, `hurt.js:183` drop2, `hurt.js:392` die
  - 읽는 파일 body3 doing give hands heat hurt mind mouth needs place rite sense shell world · 화면 beyond labels ui pix/ashview pix/folk
- **`dead`** 숨진 때
  - 꼴 `정수?` · 1,500걸음에서는 안 보임
  - 바꾸는 데 `hurt.js:391` die, `world.js:2225†` farStep
  - 읽는 파일 beasts body3 doing give hands hurt place push sense world · 화면 beyond labels ui pix/ashview
- **`buried`** 묻힌 때
  - 꼴 `정수?` · 1,500걸음에서는 안 보임
  - 바꾸는 데 `hurt.js:447` covers
  - 읽는 파일 doing hands hurt · 화면 labels
- **`lay0`** 주검을 내려놓은 데의 땅 높이(묻혔는지 재는 데)
  - 꼴 `정수?` · 1,500걸음에서는 안 보임
  - 바꾸는 데 `hurt.js:449` covers, `doing.js:488` takesUp, `doing.js:793` laysDown
  - 읽는 파일 hurt
- **`pit`** 이 주검을 묻으려고 땅을 파기 시작한 자리. 파는 사람의 기억(mem.pit)에서 옮겨 적는다
  - 꼴 `[x,z]?` · 1,500걸음에서는 안 보임
  - 바꾸는 데 `hurt.js:448` covers, `doing.js:850` scoops
  - 읽는 파일 hurt
- **`wet`** 젖은 만큼
  - 꼴 `0~100`
  - 바꾸는 데 `world.js:918` drop3, `world.js:1494` body, `world.js:1591` chill, `hands.js:274` wears, `give.js:359` splash, `flow.js:591` slip, `span.js:631` brink, `span.js:690` tread, `span.js:768·773` plunge, `doing.js:603` seats, `doing.js:936` drives, `body3.js:279` feet, `body3.js:352` sinks, `body3.js:507` washedOff
  - 읽는 파일 body3 doing give hands hurt mind needs span world · 화면 pix/works
- **`gut`** 비우고 싶은 만큼
  - 꼴 `0~100`
  - 바꾸는 데 `world.js:1479` body, `hands.js:747` voids
  - 읽는 파일 hands mind world
- **`grime`** 때
  - 꼴 `0~100`
  - 바꾸는 데 `world.js:1481` body, `hands.js:467` bathes
  - 읽는 파일 mind world
- **`worn`** 속옷을 갈아입은 지 며칠
  - 꼴 `수`
  - 바꾸는 데 `world.js:1482` body, `hands.js:270` wears
  - 읽는 파일 mind
- **`singe`** 살에 쌓인 뜨거움
  - 꼴 `수`
  - 바꾸는 데 `world.js:1590` chill, `hurt.js:151·156` scorch
  - 읽는 파일 hurt world
- **`burnt`** 마지막으로 덴 때
  - 꼴 `정수?` · 땅 sky
  - 바꾸는 데 `hurt.js:154` scorch
  - 읽는 파일 hurt
- **`sleep`** 자나(1)
  - 꼴 `0/1`
  - 바꾸는 데 `world.js:180` 세울 때, `world.js:1401` settle, `world.js:1524` body, `world.js:1626` wake, `hurt.js:185` drop2, `hurt.js:393` die, `hands.js:699` do_ease
  - 읽는 파일 beasts body3 doing flow give hands heat hurt mind mouth raise rest rite sense shell span world · 화면 labels pass pix/folk pix/view
- **`slept`** 잠든 때
  - 꼴 `정수`
  - 바꾸는 데 `world.js:181` 세울 때, `hands.js:700` do_ease
  - 읽는 파일 world
- **`wokeAt`** 깬 때
  - 꼴 `정수`
  - 바꾸는 데 `world.js:1476` body, `world.js:1630` wake
  - 읽는 파일 world
- **`risen`** 밤잠에서 깬 때(새 하루의 시작)
  - 꼴 `정수`
  - 바꾸는 데 `world.js:1631` wake
  - 읽는 파일 mind
- **`pose`** 자세: 눕기 · 앉기 · 쪼그리기 · null
  - 꼴 `글자|null`
  - 바꾸는 데 `world.js:182` 세울 때, `world.js:1400` settle, `world.js:1523·1532` body, `world.js:1627` wake, `world.js:1737` stop, `world.js:1822` act, `world.js:1962` head, `world.js:2431` toils, `world.js:2523` chafes, `hurt.js:184` drop2, `hurt.js:394` die, `hands.js:577` do_pose, `hands.js:610` berth, `hands.js:920` nigh, `hands.js:964·997` toward, `mouth.js:301` acts, `span.js:785` plunge, `doing.js:168` begins, `doing.js:204` comes, `doing.js:444` hauls, `stood.js:473†` spills
  - 읽는 파일 hands world · 화면 labels pix/folk pix/view
- **`inbed`** 받친 잠자리에 누웠나
  - 꼴 `참/거짓`
  - 바꾸는 데 `world.js:183` 세울 때, `world.js:1533` body, `world.js:1628` wake, `world.js:1964` head, `hurt.js:187` drop2, `hurt.js:378` bearing, `hurt.js:396` die, `hands.js:110` body4, `hands.js:372` unhand, `hands.js:579` do_pose, `hands.js:611` berth, `hands.js:921` nigh, `hands.js:998` toward, `doing.js:205` comes, `doing.js:485` takesUp
  - 읽는 파일 hands hurt sense world · 화면 pix/folk pix/view
- **`nest`** 한데의 잠자리 이름
  - 꼴 `자리|null`
  - 바꾸는 데 `world.js:1623` wake, `hurt.js:186` drop2, `hurt.js:395` die, `hands.js:578` do_pose
  - 읽는 파일 flow hurt world · 화면 pix/folk
- **`mien`** 얼굴과 몸짓에 드러난 만큼. 남은 이것만 본다
  - 꼴 `{hun,dry,cold,tired,ill}`
  - 바꾸는 데 `world.js:1496` body
  - 읽는 파일 world
- **`away`** 이 땅에 없나(문 너머로 갔거나 묻혔다)
  - 꼴 `0/1?` · 1,500걸음에서는 안 보임
  - 바꾸는 데 `hurt.js:446` covers, `world.js:2184†` pass, `world.js:2240†` home
  - 읽는 파일 body3 doing flow give hands hurt mouth sense span stood world · 화면 ui pix/folk
- **`swim`** 물에 빠져 떠가는 중: 언제 어디로 나오나
  - 꼴 `{t,to}|null` · 땅 brook
  - 바꾸는 데 `span.js:784` plunge, `body3.js:374` sinks, `body3.js:381` swims, `body3.js:520†` washedOff
  - 읽는 파일 body3 push span world · 화면 pix/brookview
- **`stuck`** 빠져서 못 나오나
  - 꼴 `때|0?` · 1,500걸음에서는 안 보임
  - 바꾸는 데 `body3.js:214†·235` feet, `body3.js:375` sinks, `body3.js:633†·652†` haul
  - 읽는 파일 body3 hands sense world
- **`pin`** 무엇에 깔려 있나(자리 이름)
  - 꼴 `자리|null` · 땅 brook sky
  - 바꾸는 데 `place.js:515·516` tumble, `hurt.js:261†` heave, `hurt.js:270†` pinned, `hurt.js:314†` unpin
  - 읽는 파일 doing hands hurt place sense world · 화면 labels
- **`tug`** 얹힌 것을 밀어 본 횟수
  - 꼴 `정수?` · 1,500걸음에서는 안 보임
  - 바꾸는 데 `hurt.js:278†·279†` pinned
  - 읽는 파일 hurt†
- **`tug0`** 깔린 것을 알린 때
  - 꼴 `정수?` · 땅 brook sky
  - 바꾸는 데 `place.js:518·521` tumble
  - 읽는 파일 place
- **`bear`** 업은 사람의 번호
  - 꼴 `정수|0?` · 1,500걸음에서는 안 보임
  - 바꾸는 데 `hurt.js:356·365` unhands, `hands.js:109` body4, `hands.js:367` unhand, `doing.js:482` takesUp, `doing.js:786` laysDown
  - 읽는 파일 body3 doing hands hurt order push world · 화면 pass pix/ashview pix/folk
- **`carried`** 나를 업은 사람의 번호
  - 꼴 `정수|0?` · 1,500걸음에서는 안 보임
  - 바꾸는 데 `hurt.js:359·366` unhands, `hands.js:108` body4, `hands.js:368` unhand, `doing.js:374` tugs, `doing.js:484` takesUp, `doing.js:787` laysDown
  - 읽는 파일 body3 doing hands hurt world · 화면 pass pix/folk pix/view
- **`grip`** 여럿이 함께 쥔 것. `W.loads` 의 그 객체다
  - 꼴 `객체|null` · 땅 brook
  - 바꾸는 데 `world.js:1697·1699` set, `doing.js:263·264` grips, `doing.js:299·300` hoist, `doing.js:308·315` ungrip, `doing.js:373` tugs, `doing.js:416·457·458` hauls, `doing.js:615` seats
  - 읽는 파일 doing order push world
- **`clasp`** 붙들고 있는 사람이나 줄의 이름
  - 꼴 `글자|null`
  - 바꾸는 데 `world.js:1736` stop, `world.js:1963` head, `hands.js:92` aim3, `hands.js:107` body4, `hands.js:346` unhand, `hands.js:898` knot4, `hands.js:906` unrope
  - 읽는 파일 hands world
- **`bank`** 개울의 어느 쪽 기슭 사람인가. 물 위에서는 x · z 로 알 수 없어 따로 적는다
  - 꼴 `'w'|'e'` · 땅 brook
  - 바꾸는 데 `span.js:109·117·119` banks
  - 읽는 파일 span

### 몸짓 (15)

- **`crawl`** 쓰러진 채 기어서 하는 중인가
  - 꼴 `0/1`
  - 바꾸는 데 `world.js:1529·1560` body, `world.js:1744†` act, `hurt.js:188` drop2, `hurt.js:400` die, `hands.js:111` body4, `hands.js:705` do_ease, `doing.js:486` takesUp
  - 읽는 파일 world · 화면 pix/folk
- **`tow`** 함께 든 것을 끌고 온 자취
  - 꼴 `[[x,z]]|null` · 땅 brook
  - 바꾸는 데 `world.js:1887` do_go, `doing.js:372` tugs, `doing.js:417·419·460·461` hauls, `doing.js:616` seats
  - 읽는 파일 doing
- **`drawn`** 가려던 쪽과 다르게 끌린 느낌
  - 꼴 `{t,w}|null?` · 땅 brook
  - 바꾸는 데 `doing.js:371` tugs, `doing.js:389` drawnOff
  - 읽는 파일 doing world
- **`doing`** 손을 쓰는 중인 일. `s` 는 plan[0] 의 그 객체, `spot` 은 heaps 의 `at` 그 배열이라 `===` 로 견준다
  - 꼴 `{s,a,p,at,spot,i,tool?,hot?,with?,k?,v,all,left,n,act?,put?}|null`
  - 바꾸는 데 `world.js:1718·1722` quit, `world.js:1794·1820` act, `world.js:2335` heap, `world.js:2430·2460·2461·2462·2463·2475` toils, `world.js:2514·2522·2529·2530·2531` chafes, `hands.js:403` give, `doing.js:167·171` begins, `doing.js:520` wrapUp, `doing.js:530·544` steadies, `doing.js:600·605` seats, `doing.js:764` pours, `doing.js:831·833·834·841·843` scoops, `doing.js:910` wipes, `doing.js:711†` unties
  - 읽는 파일 doing flow hands keep mind mouth order sense world · 화면 labels pix/brookview pix/folk pix/laid pix/riverview pix/view pix/works
- **`pull`** 업힌 사람을 여럿이 함께 들 때 이번 분에 누가 어느 쪽으로 끄나. 들보면 `W.loads[].pull` 에 적는다(doing.js:339 tugs)
  - 꼴 `{t,lead,k,u,off}?` · 1,500걸음에서는 안 보임
  - 바꾸는 데 `doing.js:373` tugs
  - 읽는 파일 doing world
- **`path`** 걸을 점들
  - 꼴 `[[x,z]]|null`
  - 바꾸는 데 `world.js:1531` body, `world.js:1731` stop, `world.js:1745` act, `world.js:1918` after, `world.js:1957` head, `world.js:2017` shift, `world.js:2066·2081·2092·2103·2119` walk, `world.js:2172†·2182†` pass, `world.js:2256†·2272†` home, `hurt.js:276` pinned, `hands.js:112` body4, `mouth.js:297` acts, `span.js:621` brink, `doing.js:200·201` comes, `doing.js:378` arrives, `doing.js:443` hauls, `doing.js:487` takesUp, `body3.js:225·234·244†·256·264` feet, `body3.js:653†` haul
  - 읽는 파일 body3 doing flow hurt mouth sense span world · 화면 pix/riverview pix/view
- **`spot`** 가서 설 점
  - 꼴 `[x,z]`
  - 바꾸는 데 `world.js:1958` head, `world.js:2018` shift, `span.js:625` brink, `doing.js:202` comes
  - 읽는 파일 body3 doing world
- **`dest`** 닿으면 `at` 이 될 자리
  - 꼴 `자리|null`
  - 바꾸는 데 `world.js:1959` head, `world.js:2019` shift, `span.js:626` brink, `doing.js:203` comes
  - 읽는 파일 doing world
- **`via`** 건너는 중인 다리의 이름
  - 꼴 `글자|null` · 땅 brook
  - 바꾸는 데 `span.js:669` legs, `span.js:703†·752` tread, `span.js:767·772` plunge
  - 읽는 파일 push span world · 화면 pix/brookview
- **`wade`** 일부러 물에 들어선 중인가
  - 꼴 `0/1` · 땅 brook
  - 바꾸는 데 `span.js:627·630` brink
  - 읽는 파일 span
- **`eating`** 먹고 마시는 데 남은 분
  - 꼴 `정수`
  - 바꾸는 데 `world.js:1732` stop, `world.js:1752·1753` act, `hands.js:445` feeds, `hands.js:535` do_swallow, `hands.js:702` do_ease
  - 읽는 파일 flow hands mouth sense world · 화면 labels pix/folk
- **`food`** 입에 넣은 것
  - 꼴 `{x,n}|null`
  - 바꾸는 데 `world.js:1733` stop, `world.js:1754` act, `hands.js:444` feeds, `hands.js:534` do_swallow, `hands.js:703` do_ease
  - 읽는 파일 world · 화면 pix/folk
- **`hold`** 이때까지 멈춰 서 있는다
  - 꼴 `정수?` · 땅 river
  - 바꾸는 데 `flow.js:593` slip, `mouth.js:181` utter, `mouth.js:240†` heard
  - 읽는 파일 world · 화면 pix/town
- **`wait`** 답을 기다리는 중. 남이 `done` 을 채운다
  - 꼴 `{t,c,done?}|null`
  - 바꾸는 데 `world.js:1734` stop, `world.js:1816†` act, `hands.js:726` awaits, `talk.js:376·385†·397` hear, `mouth.js:45` do_say, `mouth.js:131` speak, `mouth.js:309` answered, `mouth.js:293†` acts
  - 읽는 파일 coin hands known mind mouth said talk
- **`spokeAt`** 마지막으로 말하거나 들은 때
  - 꼴 `정수`
  - 바꾸는 데 `mouth.js:173·174` utter
  - 읽는 파일 mouth talk world

### 마음 (34)

- **`plan`** 하려는 걸음들. 걸음 하나에 진행(on · n · got · 곁 · 손… · spent)이 함께 적힌다. mem 의 객체(`s.done` 할 말 · `s.debt` 빚 · `s.did` 한 일 · `s.til` 불 위의 것)를 그대로 가리키는 칸이 있다
  - 꼴 `[{a,x?,n?,from?,to?,b?,on?,…}]`
  - 바꾸는 데 `world.js:1530·1562` body, `world.js:1633` wake, `world.js:1659` sense, `world.js:1700` set, `world.js:1729` stop, `world.js:1755·1764·1787·1797·1807·1812†·1814†·1818` act, `world.js:1844·1863` seek, `world.js:1892·1905` do_go, `world.js:1911` after, `world.js:1923·1926·1927` dodge, `world.js:2335` heap, `world.js:2477` toils, `world.js:2515·2516·2530` chafes, `world.js:2578` blunt, `world.js:2860` stow, `world.js:2169†·2183†` pass, `world.js:2255†` home, `mind.js:2037` before, `hands.js:609·633·639·640·642` berth, `hands.js:695·704·712` do_ease, `hands.js:919` nigh, `hands.js:961·981·985` toward, `hands.js:362†` unhand, `flow.js:453·480·486` trace2, `mouth.js:61` do_say, `mouth.js:298·305` acts, `span.js:580·620` brink, `span.js:851` bankCall, `doing.js:182·183` comes, `doing.js:259` grips, `doing.js:408` drawnOff, `doing.js:481` takesUp, `doing.js:509·512·513` winds, `doing.js:532` steadies, `doing.js:601` seats, `doing.js:761` pours, `doing.js:831·833·834·841` scoops, `doing.js:909` wipes, `body3.js:667·687` climb
  - 읽는 파일 body3 coin doing flow give grown hands heat hurt keep known labels limbs mind mouth order place rest said sense span stood talk world · 화면 labels pix/brookview pix/folk
- **`goal`** 바라는 것(거꾸로 따질 목표)
  - 꼴 `{k|cut|who|with…,since}|null`
  - 바꾸는 데 `world.js:1709` set, `world.js:1730` stop, `world.js:1819` act, `doing.js:111·120` onward
  - 읽는 파일 doing hurt order span world · 화면 pix/laid
- **`why`** 왜 하나(허기 · 살림 · 놀이 …). 법칙도 읽는다: `walk` 의 빠르기(비), `urge`
  - 꼴 `글자`
  - 바꾸는 데 `world.js:1561` body, `world.js:1701` set, `world.js:2861†` stow
  - 읽는 파일 flow world · 화면 beyond labels
- **`val`** 하던 일의 값
  - 꼴 `수`
  - 바꾸는 데 `world.js:1702` set
  - 읽는 파일 doing world
- **`x3`** 하던 일이 노리는 물건(같은 일인지 견주는 데)
  - 꼴 `물건?`
  - 바꾸는 데 `world.js:1703` set
  - 읽는 파일 world
- **`whom`** 하던 일이 누구를 위한 것인가
  - 꼴 `번호|글자?`
  - 바꾸는 데 `world.js:1704` set
  - 읽는 파일 world · 화면 beyond
- **`key`** 하던 일의 솜씨 이름. 「놀이」인지 남도 본다(`sight`)
  - 꼴 `글자|null`
  - 바꾸는 데 `world.js:1705` set, `world.js:1735` stop
  - 읽는 파일 hands mouth world · 화면 labels pix/folk
- **`hunt`** 찾아 나선 것
  - 꼴 `글자?`
  - 바꾸는 데 `world.js:1706` set, `mouth.js:239†` heard
  - 읽는 파일 mouth world · 화면 labels
- **`since`** 하던 일을 고른 때
  - 꼴 `정수`
  - 바꾸는 데 `world.js:1707` set
  - 읽는 파일 world
- **`vow`** 지키려는 약속. mem.vow 의 그 객체다
  - 꼴 `객체|null`
  - 바꾸는 데 `world.js:1708` set, `world.js:1801` act
  - 읽는 파일 world
- **`cut`** 급해서 하던 일을 끊은 때
  - 꼴 `정수?` · 땅 brook
  - 바꾸는 데 `world.js:1691` urge
  - 읽는 파일 world
- **`think`** 새로 알게 된 것이 있으니 다시 견주라는 표시. 법칙 · 남이 켠다
  - 꼴 `0/1`
  - 바꾸는 데 `world.js:1236` weather, `world.js:1723` quit, `world.js:1828` weigh, `world.js:2478` toils, `hands.js:152` tagged, `hands.js:420` give, `talk.js:77` bidden, `talk.js:248·321·338·358` tell, `sense.js:42` sounds, `sense.js:90` jolt, `hurt.js:304†` pinned
  - 읽는 파일 world
- **`making`** 재료를 거꾸로 따지는 동안의 표시(`crave0`). 부르는 동안만 — 숨은 인자다
  - 꼴 `글자?`
  - 바꾸는 데 `mind.js:316·324` crave0
  - 읽는 파일 mind
- **`asks`** 신에게 비는 중인 것(문 · 비 …). 남도 본다(`begs`)
  - 꼴 `글자|null` · 1,500걸음에서는 안 보임
  - 바꾸는 데 `world.js:2146` gate, `world.js:2179†` pass, `world.js:2244†` home, `hurt.js:399` die, `mouth.js:109` prays
  - 읽는 파일 rite world
- **`voice`** 곧 할 말
  - 꼴 `[{at,k{to,c,re?…}}]`
  - 바꾸는 데 `hurt.js:398` die, `mouth.js:119·120` say, `mouth.js:127` speak, `world.js:2181†` pass
  - 읽는 파일 coin known mind mouth order said span talk voice world
- **`chat`** 이야기의 내 쪽
  - 꼴 `{w,left,next,heard,said,dud}|null`
  - 바꾸는 데 `world.js:2877` chat, `world.js:2884·2889` heeds, `world.js:2901·2911·2915·2921·2922` talks, `world.js:2180†` pass, `hurt.js:130` wounds, `hurt.js:397` die, `mouth.js:179` utter
  - 읽는 파일 mouth world · 화면 labels pix/folk
- **`news`** 한 사람에게 잇달아 말한 횟수
  - 꼴 `{q,t,n}`
  - 바꾸는 데 `talk.js:653` spoke
  - 읽는 파일 talk
- **`sk`** 솜씨. 하면 는다
  - 꼴 `{일:0~1}`
  - 바꾸는 데 `world.js:2718` turn1, `world.js:2746` learn, `doing.js:678` seats, `doing.js:771` pours, `doing.js:847` scoops
  - 읽는 파일 course doing flow mind span talk want world
- **`habit`** 하루 스물네 때마다 무엇을 하던가
  - 꼴 `{일:[24]}`
  - 바꾸는 데 `world.js:214` lived, `world.js:1322` dawnless, `mind.js:260·261` practise
  - 읽는 파일 mind world
- **`tried`** 해 본 일. 먹어 본 것은 mem.tried 로 따로 있다(이름이 같고 뜻이 다르다)
  - 꼴 `{일:1}`
  - 바꾸는 데 `world.js:217` lived, `world.js:2710` turn1
  - 읽는 파일 mind world
- **`done`** 일마다 며칠 했나
  - 꼴 `{일:{n,d}}`
  - 바꾸는 데 `world.js:2740·2742·2743` learn
  - 읽는 파일 world · 화면 ui
- **`worked`** 마지막으로 일을 마친 때
  - 꼴 `정수`
  - 바꾸는 데 `world.js:2747` learn, `doing.js:679` seats, `doing.js:848` scoops
  - 읽는 파일 mind
- **`met`** 사람마다 마지막으로 이야기한 때
  - 꼴 `{사람:정수}`
  - 바꾸는 데 `world.js:2878` chat, `world.js:2902` talks
  - 읽는 파일 mouth world
- **`told`** 사람마다 이미 한 말의 서명. mem.told 와 이름이 같고 뜻이 다르다
  - 꼴 `{사람:[글자]}`
  - 바꾸는 데 `talk.js:469` topic, `talk.js:645·646·647` spoke
  - 읽는 파일 talk world
- **`prayed`** 마지막으로 빈 때
  - 꼴 `정수?` · 땅 hill river sky
  - 바꾸는 데 `mouth.js:106` prays
  - 읽는 파일 mind
- **`ate`** 방금 먹은 것과 만든 사람
  - 꼴 `{t,x,by,p}?`
  - 바꾸는 데 `hands.js:531` do_swallow
  - 읽는 파일 talk
- **`shun`** 미운 사람을 피하거나 따진 때
  - 꼴 `정수?` · 땅 brook river
  - 바꾸는 데 `mind.js:1963†·1968` onSee, `mouth.js:188` utter
  - 읽는 파일 mind
- **`scold`** 욕심을 나무란 때
  - 꼴 `정수?` · 1,500걸음에서는 안 보임
  - 바꾸는 데 `world.js:593†` witness
  - 읽는 파일 mind
- **`cry`** 마지막으로 소리쳐 부른 때
  - 꼴 `정수?` · 땅 river
  - 바꾸는 데 `sense.js:64` cries, `hurt.js:285†` pinned
  - 읽는 파일 hurt sense
- **`shy2`** 불길에서 물러난 때
  - 꼴 `정수?` · 땅 hill sky
  - 바꾸는 데 `hurt.js:161` scorch
  - 읽는 파일 hurt
- **`lost`** 그리운 이의 이름. 처음 값은 `PEOPLE`
  - 꼴 `글자?`
  - 바꾸는 데 `mind.js:1908` mourn, `mind.js:1924†` found
  - 읽는 파일 hurt mind talk world
- **`grief`** 슬픔
  - 꼴 `0~100`
  - 바꾸는 데 `world.js:1319` dawnless, `mind.js:1910` mourn, `mind.js:1922†` found, `hands.js:335` do_part, `hands.js:716†` do_ease
  - 읽는 파일 hands hurt mind talk world
- **`home`** 돌아갈 집. 남이 `q.home` 을 읽는 데가 많고(식구인지 재는 데), 손님은 짐을 놓은 자리다
  - 꼴 `자리`
  - 바꾸는 데 `world.js:1402` settle, `world.js:1436†` lodge
  - 읽는 파일 course feel flow hands known mind mouth needs order place raise sense shell span talk world · 화면 labels look thingsui ui voice pix/folk pix/town pix/view
- **`mem`** 기억. 3절
  - 꼴 `객체`
  - 바꾸는 데 없음
  - 읽는 파일 beasts† · 화면 beyond labels thingsui ui voice pix/view

### 그림 (2)

- **`last`** 마지막으로 견준 후보 다섯. 화면(ui)만 읽는다. 걸음의 `b` 는 plan 과 같은 객체다
  - 꼴 `[{why,v,s,whom,key}]`
  - 바꾸는 데 `world.js:1776` act, `world.js:2335` heap
  - 읽는 파일 coin doing feel hands heat keep known labels mind mouth order place said talk voice world · 화면 beyond ui
- **`said`** 마지막에 한 말. `e` 는 log 의 그 사건이다. 화면과 `gate`(2146)가 읽는다
  - 꼴 `{e,t}`
  - 바꾸는 데 `mouth.js:93` prays, `mouth.js:172` utter
  - 읽는 파일 mouth†

### 죽은 칸 (9)

- **`face`** 사람을 만들 때 0. 엔진에서 읽지 않는다
  - 꼴 `0`
  - 바꾸는 데 없음
  - 읽는 파일 없음
- **`warmed`** 이번 분에 불에서 받은 열. 쓰기만 한다
  - 꼴 `수`
  - 바꾸는 데 `world.js:1589` chill
  - 읽는 파일 없음
- **`leave`** 떠나온 자리. 쓰기만 한다
  - 꼴 `자리`
  - 바꾸는 데 `world.js:1960` head
  - 읽는 파일 없음
- **`shy`** 남의 눈 때문에 손을 거둔 때. 쓰기만 한다
  - 꼴 `정수` · 1,500걸음에서는 안 보임
  - 바꾸는 데 `world.js:1792` act
  - 읽는 파일 없음
- **`fallen`** 미끄러진 때. 쓰기만 한다
  - 꼴 `정수` · 1,500걸음에서는 안 보임
  - 바꾸는 데 `flow.js:605` slip
  - 읽는 파일 없음
- **`freed`** 깔렸다 풀려난 때. 쓰기만 한다
  - 꼴 `정수` · 1,500걸음에서는 안 보임
  - 바꾸는 데 `hurt.js:262†` heave
  - 읽는 파일 없음
- **`lift`** 얹힌 것을 들어 준 때. 쓰기만 한다
  - 꼴 `정수` · 1,500걸음에서는 안 보임
  - 바꾸는 데 `hurt.js:330†` unpin
  - 읽는 파일 없음
- **`gale`** 바람에 버틴 정도. 쓰기만 한다(시험이 읽을 수 있다)
  - 꼴 `수` · 땅 brook hill
  - 바꾸는 데 `give.js:226·240` gale
  - 읽는 파일 없음
- **`run`** `heeds`(world.js:2887)가 읽지만 쓰는 데가 없다. 늘 undefined
  - 꼴 `-` · 1,500걸음에서는 안 보임
  - 바꾸는 데 없음
  - 읽는 파일 world

## 3. 기억 `p.mem` 의 칸

무엇에 대한 기억인지로 묶었다. `mind.js` · `talk.js` · `feel.js` · `needs.js` 같은 판단 파일뿐 아니라 법칙 파일이 곧장 쓰는 칸이 많다.

### 물건 (17)

- **`tried`** 먹어 보거나 들어서 아는 것: 배가 차는 만큼 · 목이 풀리는 만큼 · 앓는 만큼 · 몇 번
  - 꼴 `{물건:{h,d,raw,ill,n,cure?,warm?,src?}}`
  - 바꾸는 데 `world.js:166` 세울 때, `world.js:1389` settle, `world.js:978†·979†` regard, `mind.js:98·99·100·101·102†·103†·104·105` taste, `mind.js:119` heed, `mind.js:112†·113†` saw, `mind.js:136†·137†·138†` blame, `talk.js:275†·281†·323†·324†·325†·352` tell, `talk.js:650†` spoke
  - 읽는 파일 hands mind mouth needs span talk world · 화면 ui
- **`tv`** `tried` · `odd` 가 바뀐 횟수. 모듈에 외운 `LIST` 가 낡았는지 아는 번호
  - 꼴 `정수`
  - 바꾸는 데 `world.js:958·981†` regard, `mind.js:107` taste, `mind.js:121` heed, `mind.js:114†` saw, `mind.js:140†` blame, `talk.js:283†·326†` tell
  - 읽는 파일 mind world talk†
- **`odd`** 있는 것은 봤지만 무엇인지 모르는 것
  - 꼴 `{물건:때}`
  - 바꾸는 데 `world.js:956·957·982†` regard, `mind.js:106` taste, `mind.js:120` heed, `mind.js:139†` blame, `talk.js:282†` tell
  - 읽는 파일 mind world talk†
- **`stock`** 어디에 무엇이 몇 있다고 믿나
  - 꼴 `{자리:{물건:{n,t,src?,top}}}`
  - 바꾸는 데 `world.js:805` look, `world.js:1392` settle, `mind.js:239` hopes, `mind.js:243·244` note
  - 읽는 파일 mind order span talk world stuff† · 화면 ui
- **`nx`** 이름을 배운 물건
  - 꼴 `{물건:때}` · 땅 river
  - 바꾸는 데 `mouth.js:346` names
  - 읽는 파일 coin mouth†
- **`heft`** 들어 봐서 무게를 아는 물건
  - 꼴 `{물건:1}` · 땅 river
  - 바꾸는 데 `hands.js:214` thing4
  - 읽는 파일 mind rest hands†
- **`from`** 연장을 어디서 집었나
  - 꼴 `{물건:자리}` · 땅 river sky
  - 바꾸는 데 `world.js:2579` blunt, `hands.js:215` thing4, `hands.js:318` do_part
  - 읽는 파일 hands mind world
- **`took`** 우리 것에서 꺼내 쓴 양
  - 꼴 `{물건:{n,t}}`
  - 바꾸는 데 `mind.js:2060` used
  - 읽는 파일 mind talk
- **`bit`** 요즘 먹은 것 여섯(탈이 나면 탓할 것)
  - 꼴 `[{x,t}]`
  - 바꾸는 데 `hands.js:560·561` gulp
  - 읽는 파일 hands world
- **`sour`** 앓게 한 줄 안 때
  - 꼴 `{물건:때}` · 1,500걸음에서는 안 보임
  - 바꾸는 데 `world.js:980†` regard, `world.js:1461†` body
  - 읽는 파일 talk† world†
- **`sawEat`** 남이 무엇을 먹는 것을 봤나
  - 꼴 `{사람:{x,t}}`
  - 바꾸는 데 `world.js:974` regard
  - 읽는 파일 world
- **`nope`** 손이 안 닿아 내버려 둔 묶음
  - 꼴 `{묶음번호:때}` · 1,500걸음에서는 안 보임
  - 바꾸는 데 `hands.js:232†` givesUp
  - 읽는 파일 place hands†
- **`shard`** 깨진 조각을 이미 본 묶음
  - 꼴 `{묶음번호:때}` · 1,500걸음에서는 안 보임
  - 바꾸는 데 `rest.js:260` fell, `place.js:283` spill
  - 읽는 파일 place rest†
- **`fell`** 굴러 떨어진 채인 것
  - 꼴 `{자리:[{x,at,t,mine,k}]}` · 땅 sky
  - 바꾸는 데 `place.js:274·287` spill, `hands.js:233†` givesUp
  - 읽는 파일 mind place world hands†
- **`hot`** 불 위나 볕에 두고 온 것. `at` 은 heaps 의 그 배열이라 `===` 로 찾는다
  - 꼴 `[{ref,at,x,n,key,t,due,cut?}]`
  - 바꾸는 데 `world.js:870` notes3, `world.js:1331` dawnless, `world.js:1641` sense, `world.js:2627·2688` turn1, `hands.js:222` thing4, `hands.js:733` awaits
  - 읽는 파일 hands mind world
- **`quest`** 찾아 묻고 있는 물건
  - 꼴 `물건`
  - 바꾸는 데 `mouth.js:168·169` utter
  - 읽는 파일 talk mouth†
- **`hold`** 쳐 둔 천이 무엇을 버티고 못 버티나
  - 꼴 `{자리:{no{물건:때},ok,kg}}` · 땅 river
  - 바꾸는 데 `rest.js:227·228` sink, `rest.js:287·290·291` holds
  - 읽는 파일 mind rest

### 자리 (16)

- **`place`** 아는 자리: 보이는 것 · 임자 · 쓰임 · 사람이 모이는 만큼 · 거기서 한 일 · 부르는 이름. `see` 는 땅 자료 `SPOTS[..].see` 의 그 객체다
  - 꼴 `{자리:{see,own,alms,gift,lend,pull,wild,use{},folk,been,nm?,said{},did{},last{},who{}}}`
  - 바꾸는 데 `world.js:500·502·503·504` trace, `world.js:539` gleans, `world.js:945·950·965·975·988·989·991` regard, `world.js:1391·1404` settle, `mind.js:172` meet, `hands.js:752·753` voids, `mouth.js:160·164·165` utter, `mouth.js:256·260·261·264` heard
  - 읽는 파일 coin feel hands hurt mind mouth needs order place sense span talk world rest† shell† · 화면 labels ui voice
- **`st`** 자리의 상태를 본 대로(그물이 해진 만큼 · 지붕이 새는 만큼 …)
  - 꼴 `{자리:{성질:수}}`
  - 바꾸는 데 `world.js:158` 세울 때, `world.js:827·829·832` look, `world.js:858` notes3, `world.js:1316` dawnless, `world.js:2749` learn, `rest.js:285·289` holds
  - 읽는 파일 matter mind rest world
- **`plots`** 우리 밭이 어떤가
  - 꼴 `[{i,own,g,sown,dry,thin,busy}]`
  - 바꾸는 데 `world.js:651` know, `world.js:2991·2992` grows
  - 읽는 파일 matter mind talk world
- **`fire`** 어디에 불이 있고 언제까지 가나
  - 꼴 `{자리:{t,until}}`
  - 바꾸는 데 `world.js:220·221` lived, `world.js:842·845` notes3
  - 읽는 파일 mind needs world†
- **`cold`** 불씨가 죽은 것을 와 보고 안 때
  - 꼴 `{자리:때}` · 땅 river
  - 바꾸는 데 `world.js:2487·2498` lights
  - 읽는 파일 mind world†
- **`drip`** 방이 새는 것과 받쳐 놓았나
  - 꼴 `{집:{t,v,pan}}` · 1,500걸음에서는 안 보임
  - 바꾸는 데 `world.js:850` notes3
  - 읽는 파일 needs world
- **`full`** 일할 자리가 없던 때
  - 꼴 `{자리:때}`
  - 바꾸는 데 `world.js:2337` heap
  - 읽는 파일 mind world
- **`empty`** 가 보니 아무도 없던 집
  - 꼴 `{집:때}`
  - 바꾸는 데 `mouth.js:29` do_say
  - 읽는 파일 mind mouth
- **`razed`** 일하던 물건이나 담을 그릇이 없어진 것을 안 때
  - 꼴 `{자리|"*물건":때}` · 1,500걸음에서는 안 보임
  - 바꾸는 데 `world.js:1004·1013·1021†` razes, `world.js:319†` put
  - 읽는 파일 mind world
- **`lit`** 켜진 것을 본 등
  - 꼴 `{등번호:때}` · 땅 sky
  - 바꾸는 데 `world.js:1135` lampFor
  - 읽는 파일 world
- **`lit2`** 누가 불을 지폈는지 본 것
  - 꼴 `{자리:{w,t}}`
  - 바꾸는 데 `world.js:620` asSeen
  - 읽는 파일 world
- **`hole`** 꺼진 데를 아나
  - 꼴 `{"x,z":때}` · 1,500걸음에서는 안 보임
  - 바꾸는 데 `body3.js:588·595` minds, `body3.js:602` learnt
  - 읽는 파일 body3
- **`mouse`** 쥐가 갉은 자국을 본 때
  - 꼴 `정수` · 1,500걸음에서는 안 보임
  - 바꾸는 데 `beasts.js:108†` prowl
  - 읽는 파일 beasts talk
- **`beast`** 요즘 본 짐승
  - 꼴 `{x,t}` · 땅 brook hill sky
  - 바꾸는 데 `beasts.js:112` prowl
  - 읽는 파일 talk beasts†
- **`bs`** 짐승마다 마지막으로 본 때
  - 꼴 `{이름:때}` · 땅 brook hill sky
  - 바꾸는 데 `beasts.js:110·111` prowl
  - 읽는 파일 beasts
- **`like`** 어떤 자리에서 무엇이 풀리는지에 대한 타고난 짐작(다른 땅에서 온 사람)
  - 꼴 `{괴로움:[보이는 것]}` · 땅 river
  - 바꾸는 데 `world.js:1390` settle
  - 읽는 파일 mind world†

### 사람 (20)

- **`seen`** 사람마다 마지막으로 본 때 · 자리 · 형편. 남의 참자리 x · z 와 `nook` 이 든다
  - 꼴 `{사람:{t,at,x,z,inn,hun,dry,cold,sick,down,bad,stuck,load,loadn,lame,bed,crowd,sleep,met,by,hurt,visited,said{},gave{},looked…}}`
  - 바꾸는 데 `world.js:597·598` witness, `world.js:748·749·750·751·752·753·754·755·756·757·758·759·760·761·764·770·771·774·776·777·781·782·783` look, `world.js:1712` set, `world.js:1873·1874` lostTrack, `hurt.js:381·382` bearing, `hurt.js:295†·296†·297†·298†·299†·300†·301†·302†` pinned, `mind.js:1957` onSee, `mind.js:2080` gave, `hands.js:142` felt, `hands.js:374` unhand, `talk.js:208·210·211·212·213·241·243·244·245†·246·247·341·342·343·344` tell, `talk.js:86†·87†` bidden, `mouth.js:55·56` do_say, `mouth.js:177·178` utter, `sense.js:75·76·77·78·79·80·81·82·83` cries, `feel.js:146·149·150·151·152†·153·154·155·156·158·159·160·161` learnOf, `body3.js:655†` haul
  - 읽는 파일 feel hands hurt mind mouth needs rite sense span talk world body3†
- **`rel`** 사람마다 좋아하는 만큼 · 서운한 만큼 · 싫다고 한 때
  - 꼴 `{사람:{like,sore,no,kind?,clumsy?}}`
  - 바꾸는 데 `world.js:187` 세울 때, `world.js:1326·1327` dawnless, `world.js:2721` turn1, `mind.js:60` rel, `mind.js:1807·1809·1810` swayBy, `mind.js:1964†` onSee, `hands.js:148` tagged, `hands.js:412` give, `mouth.js:189` utter, `feel.js:135·136·137` sway
  - 읽는 파일 feel hands hurt mind mouth needs order raise rite talk world · 화면 ui
- **`who`** 함께 살아온 적 없는 사람에 대해 아는 것(known.js 머리말)
  - 꼴 `{사람:{f,nm,h,hn,told,out,inn{},does{}}}` · 땅 river
  - 바꾸는 데 `world.js:608·611` witness, `world.js:1403` settle, `world.js:1410·1413†·1418·1419·1422` faces, `world.js:1440†·1441†·1442†·1443†` lodge, `mind.js:1890` learnName, `talk.js:267` tell, `talk.js:655·656` spoke, `mouth.js:338` names, `mouth.js:35†` do_say, `known.js:33` about
  - 읽는 파일 known mind mouth talk world · 화면 ui voice
- **`wv`** `who` 가 바뀐 횟수. 읽는 데가 없다
  - 꼴 `정수` · 땅 river
  - 바꾸는 데 `world.js:612` witness, `world.js:1411·1423` faces, `world.js:1444†·1446†` lodge, `mind.js:1891` learnName, `mouth.js:36†` do_say
  - 읽는 파일 mind world
- **`deft`** 남이 무엇을 얼마나 잘하나. 처음 값은 그 사람의 참 솜씨를 다섯 눈금으로 옮긴 것이다(world.js:188)
  - 꼴 `{사람:{일:0~1}}`
  - 바꾸는 데 `world.js:191` 세울 때, `world.js:604·605` witness
  - 읽는 파일 mind world span†
- **`liar`** 말이 어긋났던 만큼
  - 꼴 `{사람:수}`
  - 바꾸는 데 `world.js:1030` belie, `world.js:1329` dawnless, `talk.js:290†` tell
  - 읽는 파일 talk world
- **`pious`** 비는 것을 본 횟수
  - 꼴 `{사람:정수}`
  - 바꾸는 데 `world.js:548·549` witness
  - 읽는 파일 rite world
- **`thank`** 고마운 일
  - 꼴 `{사람:{t,v,e}}`
  - 바꾸는 데 `feel.js:138` sway
  - 읽는 파일 needs world feel†
- **`nogo`** 찾아갔다 못 만난 때
  - 꼴 `{사람:때}`
  - 바꾸는 데 `world.js:1810·1811` act, `world.js:1871` lostTrack, `talk.js:215` tell, `talk.js:378` hear, `mouth.js:53` do_say
  - 읽는 파일 mind needs talk mouth† world†
- **`sought`** 찾고 있는 사람
  - 꼴 `{w,t,asked[]}`
  - 바꾸는 데 `world.js:1876` lostTrack, `talk.js:217` tell, `talk.js:657` spoke
  - 읽는 파일 talk world
- **`led`** 찾던 사람이 거기 있다고 들은 것
  - 꼴 `{w,at,t}` · 땅 brook river sky
  - 바꾸는 데 `world.js:1877` lostTrack, `talk.js:218` tell
  - 읽는 파일 mind world talk†
- **`hailed`** 모르는 사람에게 말을 걸어 볼까 한 때
  - 꼴 `{사람:때}` · 땅 river
  - 바꾸는 데 `world.js:1674` sense
  - 읽는 파일 world
- **`tag`** 술래잡기: 누구를 잡았나, 잡혔나
  - 꼴 `{w,t,it}` · 땅 river sky
  - 바꾸는 데 `hands.js:149·151` tagged
  - 읽는 파일 mind hands†
- **`gone`** 숨졌거나 못 돌아온다고 아는 사람
  - 꼴 `{사람:때}` · 1,500걸음에서는 안 보임
  - 바꾸는 데 `mind.js:1903` mourn, `mind.js:1915†` found
  - 읽는 파일 hands hurt known mind needs rite span talk world
- **`miss`** 잃은 사람마다 그리운 만큼
  - 꼴 `{사람:수}` · 1,500걸음에서는 안 보임
  - 바꾸는 데 `mind.js:1909` mourn, `mind.js:1923†` found
  - 읽는 파일 mind†
- **`body`** 주검이 놓인 데
  - 꼴 `{사람:[x,z,t]}` · 1,500걸음에서는 안 보임
  - 바꾸는 데 `world.js:590` witness, `hurt.js:411` know3, `hurt.js:435` resting, `hurt.js:497` mourning, `doing.js:794` laysDown
  - 읽는 파일 doing hurt order span talk world†
- **`tomb`** 무덤이 있는 데
  - 꼴 `{사람:[x,z]}` · 1,500걸음에서는 안 보임
  - 바꾸는 데 `hurt.js:452` covers, `hurt.js:488` eye3
  - 읽는 파일 hands hurt talk†
- **`wept`** 무덤에서 운 때
  - 꼴 `{사람:때}` · 1,500걸음에서는 안 보임
  - 바꾸는 데 `hands.js:715†` do_ease
  - 읽는 파일 hurt hands†
- **`toodeep`** 팔이 안 닿아 못 꺼낸 사람
  - 꼴 `{사람:때}` · 1,500걸음에서는 안 보임
  - 바꾸는 데 `body3.js:640†` haul
  - 읽는 파일 body3† needs†
- **`fetch`** 도우러 가자고 부른 때
  - 꼴 `{사람:때}` · 땅 river
  - 바꾸는 데 `mouth.js:21` do_say
  - 읽는 파일 mouth needs

### 일 (12)

- **`ev`** 본 일과 들은 일 일흔 개
  - 꼴 `[{eid,e{…},t,src,hop,sal,told{},seen[],scold?}]`
  - 바꾸는 데 `mind.js:1711·1713†·1714†·1715†·1717†·1718†·1723·1734` remember, `mind.js:1894` learnName, `mind.js:1843†·1844†·1848†` owns, `talk.js:644·652` spoke, `talk.js:260†·261†` tell
  - 읽는 파일 coin feel known mind mouth said talk voice world · 화면 ui
- **`used2`** 어떤 일을 몇 번 겪었나(처음 보는 일은 더 남는다)
  - 꼴 `{서명:수}`
  - 바꾸는 데 `feel.js:114·115·117†` usual
  - 읽는 파일 feel
- **`did`** 내가 한 떳떳하지 못한 일
  - 꼴 `[{a,x,n,to|from,t,w,sly?,own?,told?}]`
  - 바꾸는 데 `world.js:1332` dawnless, `mind.js:2054` sneaked, `rest.js:265` fell, `rest.js:280†` owned, `talk.js:167` blamed, `talk.js:299†` tell, `mouth.js:95†` prays
  - 읽는 파일 mind place rest talk world
- **`guilt`** 마음에 걸리는 만큼
  - 꼴 `0~2`
  - 바꾸는 데 `world.js:1317` dawnless, `mind.js:2055` sneaked, `mind.js:2064` regrets, `talk.js:169` blamed, `mouth.js:96†·104` prays, `rest.js:282†` owned
  - 읽는 파일 mind talk mouth† rest† world†
- **`owe`** 갚을 것
  - 꼴 `[{to,x,n,t,mk?,tried?}]`
  - 바꾸는 데 `world.js:1333` dawnless, `talk.js:170` blamed, `talk.js:386†` hear, `mouth.js:318` answered, `hands.js:328†` do_part, `hands.js:415†` give
  - 읽는 파일 hands mind mouth talk world
- **`lent`** 받을 것
  - 꼴 `[{to,x,n,t}]`
  - 바꾸는 데 `world.js:1334` dawnless, `talk.js:69` bidden, `mouth.js:319` answered, `hands.js:329†` do_part, `hands.js:416†` give
  - 읽는 파일 mouth talk world hands† · 화면 thingsui
- **`let`** 가져가도 된다고 한 것
  - 꼴 `{사람:{x,t}}` · 땅 river sky
  - 바꾸는 데 `talk.js:67` bidden
  - 읽는 파일 feel talk†
- **`put2`** 우리 집에 갖다 놓는 것을 본 물건
  - 꼴 `{자리+물건:{w,n,…}}` · 1,500걸음에서는 안 보임
  - 바꾸는 데 `feel.js:169·171` judge
  - 읽는 파일 feel
- **`asked2`** 없어진 것을 알고 물은 때
  - 꼴 `{물건:때}` · 땅 brook river sky
  - 바꾸는 데 `world.js:1069·1071` missing
  - 읽는 파일 world
- **`lack2`** 없어진 것을 두고 식구에게 묻는 중
  - 꼴 `{x,n,t,left[]}` · 땅 brook sky
  - 바꾸는 데 `world.js:1074` missing, `talk.js:226·230·233†` tell
  - 읽는 파일 talk world
- **`lost2`** 식구가 아니라 하여 이제 의심할 것
  - 꼴 `{x,n}` · 1,500걸음에서는 안 보임
  - 바꾸는 데 `mouth.js:213†` heard, `talk.js:234†` tell
  - 읽는 파일 mouth talk†
- **`claim`** 어디에 있다고 들은 말(가 보고 맞춰 본다)
  - 꼴 `{자리:{물건:{w,t}}}` · 땅 hill river sky
  - 바꾸는 데 `world.js:1033` belie, `talk.js:357` tell
  - 읽는 파일 world talk†

### 말 (9)

- **`say`** 할 말. plan 의 `done` 이 이 객체를 가리킨다
  - 꼴 `[{to,c,t,tried?}]`
  - 바꾸는 데 `world.js:585` witness, `world.js:639` thanks, `world.js:1062` accuse, `world.js:1075` missing, `world.js:1330` dawnless, `world.js:2565†` short, `mind.js:1905` mourn, `mind.js:1839†·1845†·1847†` owns, `mind.js:2065†` regrets, `raise.js:153` bother, `talk.js:74·80†` bidden, `talk.js:231` tell, `talk.js:658·659` spoke, `talk.js:395†` hear, `mouth.js:69` do_say, `mouth.js:191` utter, `span.js:636` brink, `span.js:1178` consults, `span.js:509†` agree, `span.js:1170†` cautions, `doing.js:681` seats, `rest.js:281†` owned, `place.js:295†` wonder, `flow.js:436†` traces, `flow.js:505†` trace2, `flow.js:550†·554†` sees2, `rite.js:60†·61†` vow, `shell.js:129†` recall
  - 읽는 파일 coin doing known mind mouth raise said span talk world flow† place† rest† rite† shell†
- **`asked`** 낯선 사람에게 물은 때
  - 꼴 `{물건:때}`
  - 바꾸는 데 `world.js:1667` sense
  - 읽는 파일 mind world†
- **`asked3`** 짓는 법을 물은 때
  - 꼴 `{터:때}` · 땅 brook
  - 바꾸는 데 `span.js:1177` consults
  - 읽는 파일 span
- **`told`** 한 사전에 뜻이 둘이다: 「사람번호+지식」(그 사람에게 말해 준 앎)과 「자리+물건」(떨어졌다고 말한 때)
  - 꼴 `{글자:수}` · 땅 brook
  - 바꾸는 데 `world.js:2564` short, `talk.js:194` tell, `talk.js:649` spoke, `span.js:1464` gives
  - 읽는 파일 span talk world
- **`vow`** 한 약속
  - 꼴 `[{to,k,day,t}]` · 1,500걸음에서는 안 보임
  - 바꾸는 데 `world.js:1800` act, `talk.js:91` bidden
  - 읽는 파일 mind talk world
- **`bid`** 함께 들어 달라고 받은 부탁
  - 꼴 `[{w,f,t}]` · 땅 brook
  - 바꾸는 데 `talk.js:76` bidden
  - 읽는 파일 order talk world
- **`bade`** 함께 들어 달라고 한 부탁
  - 꼴 `{x,to,t}` · 땅 brook
  - 바꾸는 데 `talk.js:379` hear, `talk.js:648` spoke
  - 읽는 파일 order talk
- **`heard`** 마지막으로 들은 소리. 쓰기만 하고 엔진에서 읽지 않는다
  - 꼴 `{t,p,v}` · 땅 brook
  - 바꾸는 데 `sense.js:35` sounds
  - 읽는 파일 world
- **`yank`** 함께 든 것이 딴 데로 끌리는 일
  - 꼴 `{w,x,n,asked?,to?,wait?}` · 땅 brook
  - 바꾸는 데 `mouth.js:216` heard, `doing.js:265` grips, `doing.js:391·392·394·399` drawnOff, `doing.js:483` takesUp
  - 읽는 파일 doing mouth

### 몸 (2)

- **`ease`** 무엇이 추움 · 허기를 덜어 주더라
  - 꼴 `{괴로움:{방법:얼마}}`
  - 바꾸는 데 `needs.js:23·24` eased
  - 읽는 파일 needs
- **`hope`** 듣거나 보고 바라는 만큼
  - 꼴 `{괴로움:{방법:얼마}}` · 1,500걸음에서는 안 보임
  - 바꾸는 데 `needs.js:66` E2
  - 읽는 파일 needs

### 솜씨 (7)

- **`how`** 무슨 일을 무엇으로 어느 쪽으로 얼마나 세게 하면 되나
  - 꼴 `{일:{d,z,t{연장:얼마}}}`
  - 바꾸는 데 `mind.js:1166·1170·1171·1173` felt, `mind.js:1177·1178` watched
  - 읽는 파일 doing mind world
- **`watched`** 남이 하는 것을 본 횟수
  - 꼴 `{일:수}`
  - 바꾸는 데 `world.js:601` witness, `world.js:2719` turn1
  - 읽는 파일 mind world talk†
- **`fail`** 망친 때
  - 꼴 `{일:때}` · 땅 brook hill sky
  - 바꾸는 데 `world.js:2751` learn
  - 읽는 파일 mind world†
- **`drilled`** 홀로 익힌 때
  - 꼴 `정수` · 땅 sky
  - 바꾸는 데 `world.js:2733` learn
  - 읽는 파일 mind world†
- **`vain`** 해 보고 안 된 걸음
  - 꼴 `{서명:{t,n}}`
  - 바꾸는 데 `mind.js:2003·2006·2007` vain, `mind.js:2010` worked
  - 읽는 파일 mind
- **`craft`** 짓고 파며 배운 버릇과 앎(기울기 · 깊이 · 몇 번 감나 · 묶은 데는 못 믿는다 …)
  - 꼴 `{tilt?,deep?,turns?,cut?,nolash?,wide?,vent?,dry?,wash{}?}` · 땅 brook
  - 바꾸는 데 `talk.js:196·200` tell, `span.js:484` saw, `span.js:1459·1461` gives, `span.js:694†·745†·746†` tread, `span.js:1597†·1598†` sawWash, `want.js:26·27†·28†·29†` lesson, `mouth.js:203†` heard, `flow.js:535†·536†` sees2, `flow.js:263†·264†` spillover
  - 읽는 파일 course order span talk want flow† mouth† stream† · 화면 thingsui
- **`taught`** 누구에게 배웠나
  - 꼴 `{key,by,t}` · 1,500걸음에서는 안 보임
  - 바꾸는 데 `talk.js:201` tell
  - 읽는 파일 talk

### 죽은 칸 (1)

- **`dest`** `talk.js:149` 가 읽지만 쓰는 데가 없다. 목적지는 `me.dest` 에 있다
  - 꼴 `-` · 1,500걸음에서는 안 보임
  - 바꾸는 데 없음
  - 읽는 파일 talk

### 짓기 (12)

- **`irk`** 거슬리는 것이 쌓인 만큼
  - 꼴 `{자리|"~집"|"o:번호"|터:{n,t,c}}` · 땅 brook river
  - 바꾸는 데 `world.js:1320` dawnless, `raise.js:152` bother, `span.js:1083·1084·1112` ponder, `span.js:500†·512†` agree, `want.js:6·8·9·10` irk, `rest.js:71†` moulder, `shell.js:172†` yields2, `flow.js:300†` cleared
  - 읽는 파일 course flow mouth raise shell span want world rest† talk† · 화면 thingsui
- **`balk`** 비 때문에 일을 접은 자리. 다음 판단에서 `irk` 가 된다
  - 꼴 `자리` · 1,500걸음에서는 안 보임
  - 바꾸는 데 `world.js:1779` act, `mind.js:1680` make
  - 읽는 파일 world mind†
- **`pic`** 머릿속 그림: 무엇을 어디에 놓나
  - 꼴 `{터:{parts[],how,fill,tilt,dir,g,t,sig,none?,from?,saw?,lack?…}}` · 땅 brook river
  - 바꾸는 데 `talk.js:202` tell, `span.js:271·290` building, `span.js:465` lostWay, `span.js:1086·1087·1122·1128·1129·1136·1137·1150` ponder, `span.js:1185` follows, `span.js:1330` repic, `span.js:513†` agree
  - 읽는 파일 doing flow order shell span stood talk world · 화면 thingsui
- **`site`** 벌여 놓은 것을 본 대로
  - 꼴 `{터:{t,parts[],whole,drip,tilt,loose{},lie{},clog?…}}` · 땅 brook river
  - 바꾸는 데 `span.js:1150` ponder, `span.js:1202·1204·1216·1218` regards, `span.js:1233·1234·1237·1239·1245·1248·1256·1259` fathoms
  - 읽는 파일 doing hands hold keep mind order span world
- **`fr`** 선 것을 본 대로
  - 꼴 `{터:{whole,tilt,n,drip,t,free,t0?}}` · 땅 brook
  - 바꾸는 데 `span.js:471·472` saw
  - 읽는 파일 mind needs shell span talk
- **`sig3`** 지금 아는 버릇을 글자로 적은 것. 달라지면 그림을 다시 그린다
  - 꼴 `글자`
  - 바꾸는 데 `span.js:1105` ponder
  - 읽는 파일 span
- **`thot`** 어떤 그림을 떠올렸다고 알린 때
  - 꼴 `{터:{how,t}}` · 땅 brook river
  - 바꾸는 데 `span.js:1143` ponder
  - 읽는 파일 span
- **`hands`** 거기서 손을 놀리는 것을 본 사람
  - 꼴 `{터:{사람:때}}` · 땅 brook
  - 바꾸는 데 `world.js:622·623` asSeen
  - 읽는 파일 span flow† world†
- **`fall`** 무너진 것을 겪은 까닭
  - 꼴 `{k,how,push}` · 땅 brook
  - 바꾸는 데 `span.js:1458` gives
  - 읽는 파일 span
- **`fell2`** 무너진 자리를 이미 본 때
  - 꼴 `{터:때}` · 땅 brook
  - 바꾸는 데 `span.js:520` ruins
  - 읽는 파일 span
- **`camp`** 한데서 잘 자리
  - 꼴 `자리` · 땅 brook
  - 바꾸는 데 `span.js:1288` camps
  - 읽는 파일 shell span
- **`stuck`** 집에 못 간 지
  - 꼴 `때` · 땅 brook
  - 바꾸는 데 `span.js:1074·1075` ponder
  - 읽는 파일 shell span

### 물 (14)

- **`deep`** 못 건너는 물을 아나
  - 꼴 `{k,z,t,d,v}` · 땅 brook
  - 바꾸는 데 `span.js:458·462` lostWay, `span.js:633` brink, `span.js:646` heardDeep, `span.js:1089` ponder
  - 읽는 파일 mind mouth span world flow†
- **`way`** 건널 데를 아나
  - 꼴 `{k,z,t,hard?}` · 땅 brook
  - 바꾸는 데 `span.js:439·440·447·452` farther, `span.js:457` lostWay, `span.js:598†` brink
  - 읽는 파일 mind span world
- **`dunk`** 물에 빠진 때
  - 꼴 `정수` · 땅 brook
  - 바꾸는 데 `span.js:776` plunge, `body3.js:353` sinks
  - 읽는 파일 span body3†
- **`soaked`** 건너다 젖은 때
  - 꼴 `정수` · 땅 brook
  - 바꾸는 데 `span.js:692` tread
  - 읽는 파일 span
- **`wets`** 건너다 젖은 횟수
  - 꼴 `정수` · 땅 brook
  - 바꾸는 데 `span.js:693` tread
  - 읽는 파일 span
- **`slid`** 미끄러진 때
  - 꼴 `정수` · 1,500걸음에서는 안 보임
  - 바꾸는 데 `flow.js:590` slip
  - 읽는 파일 flow
- **`flood`** 우리 방에 물이 든 일: 어느 쪽 · 얼마나 · 어디에 고였나 · 어디에 버리나
  - 꼴 `{집:{n,t,d,side,out,out2,low[],lows{},pools[],traced…}}` · 땅 brook
  - 바꾸는 데 `flow.js:160·169·170·171·174·176·180·181` wade, `flow.js:197·198·199·205` puddles, `flow.js:464·492` trace2, `flow.js:515†` dams, `flow.js:532†` sees2
  - 읽는 파일 course doing flow order shell world
- **`cut`** 땅에 그려 본 물길
  - 꼴 `{줄:{k,ref,deep,side,near,avoid,cells[{c,at,b,y,to}],heap?,turn?,none?,t?}}` · 땅 brook
  - 바꾸는 데 `flow.js:340` resees, `flow.js:351` lines, `flow.js:438·439` traces, `flow.js:389†·392†·394†·395†` redraws
  - 읽는 파일 course flow mind order span world
- **`ct`** 판 데를 본 대로
  - 꼴 `{줄:{whole,left,deep,done,avoid,at,t}}` · 1,500걸음에서는 안 보임
  - 바꾸는 데 `flow.js:317` eye2
  - 읽는 파일 course flow world shell†
- **`dug`** 누가 팠나
  - 꼴 `{줄:사람}` · 1,500걸음에서는 안 보임
  - 바꾸는 데 `flow.js:326` eye2
  - 읽는 파일 flow†
- **`over`** 판 데가 넘친 때
  - 꼴 `{줄:때}` · 1,500걸음에서는 안 보임
  - 바꾸는 데 `flow.js:262†` spillover
  - 읽는 파일 flow
- **`lay`** 비 오는 날 젖은 땅과 마른 땅
  - 꼴 `{칸:-9~4}` · 땅 brook
  - 바꾸는 데 `shell.js:62·74` survey
  - 읽는 파일 shell
- **`sorry`** 남의 집으로 물을 보냈다고 들은 것
  - 꼴 `{줄:{to,t}}` · 1,500걸음에서는 안 보임
  - 바꾸는 데 `flow.js:566†` told2
  - 읽는 파일 flow
- **`pit`** 묻으려고 그린 자리
  - 꼴 `{사람:{at,side,low[],high[],done}}` · 1,500걸음에서는 안 보임
  - 바꾸는 데 `hurt.js:417·427·434·436` resting, `hurt.js:498` mourning
  - 읽는 파일 doing hurt mind order

### 날 (3)

- **`rain`** 비 오는 것을 본 때
  - 꼴 `정수` · 땅 brook hill river
  - 바꾸는 데 `world.js:1231` weather
  - 읽는 파일 talk world†
- **`dry`** 비를 못 본 지 며칠
  - 꼴 `정수`
  - 바꾸는 데 `world.js:1232` weather, `world.js:1314` dawnless
  - 읽는 파일 mind talk world
- **`joy`** 꾸밀 것을 만든 때
  - 꼴 `정수` · 땅 river
  - 바꾸는 데 `world.js:1710` set
  - 읽는 파일 mind world†

### 믿음 (5)

- **`askedRain`** 비를 빈 때
  - 꼴 `정수` · 땅 sky
  - 바꾸는 데 `mouth.js:98·99†` prays
  - 읽는 파일 talk world mouth†
- **`awe`** 빈 것이 이루어진 듯한 마음
  - 꼴 `0~1.5`
  - 바꾸는 데 `world.js:1233` weather, `world.js:1318` dawnless, `world.js:2856` grace, `mouth.js:103` prays
  - 읽는 파일 mind world mouth†
- **`bell`** 부르는 종소리를 들은 때
  - 꼴 `정수` · 땅 hill river sky
  - 바꾸는 데 `mouth.js:105` prays, `sense.js:30` sounds
  - 읽는 파일 mind mouth† sense†
- **`begged`** 재료를 빈 때
  - 꼴 `정수` · 땅 river
  - 바꾸는 데 `mouth.js:111·114` prays
  - 읽는 파일 mind mouth†
- **`gave`** 나눔 자리에 놓은 때
  - 꼴 `정수` · 땅 sky
  - 바꾸는 데 `hands.js:332` do_part
  - 읽는 파일 mind hands†

### 문 (11)

- **`pact`** 문을 열기로 한 날
  - 꼴 `{day,by}|null` · 1,500걸음에서는 안 보임
  - 바꾸는 데 `world.js:2247†` home, `talk.js:82†` bidden, `talk.js:381†·394†` hear, `rite.js:46†·59†·90†` vow
  - 읽는 파일 rite talk† world† · 화면 pix/view
- **`lend`** 붙들어 주기로 한 날
  - 꼴 `{day,to}|null` · 1,500걸음에서는 안 보임
  - 바꾸는 데 `talk.js:83†` bidden, `rite.js:47†` vow
  - 읽는 파일 rite talk†
- **`began`** 그날 나선 날
  - 꼴 `정수` · 1,500걸음에서는 안 보임
  - 바꾸는 데 `rite.js:51†` vow
  - 읽는 파일 rite†
- **`door`** 문이 열린 것을 본 때
  - 꼴 `정수?` · 1,500걸음에서는 안 보임
  - 바꾸는 데 `rite.js:68†·85†` vow
  - 읽는 파일 rite†
- **`holder`** 붙들어 달라고 청한 사람
  - 꼴 `번호|-1` · 1,500걸음에서는 안 보임
  - 바꾸는 데 `talk.js:421†` overhear, `rite.js:73†·97†` vow
  - 읽는 파일 rite† talk†
- **`held`** 문을 붙들고 있나
  - 꼴 `0/1` · 1,500걸음에서는 안 보임
  - 바꾸는 데 `rite.js:104†·106†` vow
  - 읽는 파일 rite†
- **`off`** 다음으로 미룬 때
  - 꼴 `정수` · 1,500걸음에서는 안 보임
  - 바꾸는 데 `rite.js:91†` vow
  - 읽는 파일 rite
- **`looked`** 문을 구경한 때
  - 꼴 `정수` · 1,500걸음에서는 안 보임
  - 바꾸는 데 `world.js:1711†` set
  - 읽는 파일 rite† world†
- **`out`** 문으로 들어가 아직 안 나온 사람
  - 꼴 `{사람:때}` · 1,500걸음에서는 안 보임
  - 바꾸는 데 `world.js:552†·553†·554†` witness, `world.js:2177†` pass, `world.js:2248†·2249†` home, `mind.js:1904†` mourn, `talk.js:307†` tell, `rite.js:39†` vow
  - 읽는 파일 mind rite talk† world†
- **`been`** 문 너머에 다녀온 때
  - 꼴 `정수` · 1,500걸음에서는 안 보임
  - 바꾸는 데 `world.js:2246†` home
  - 읽는 파일 rite talk world† · 화면 ui pix/view
- **`won`** 이기고 왔나
  - 꼴 `참/거짓` · 1,500걸음에서는 안 보임
  - 바꾸는 데 `world.js:2238†` home
  - 읽는 파일 talk† world†

## 4. 세계 객체 밖에 있는 변하는 값 (모듈 상태)

「세계마다」는 한 프로세스에 세계가 둘일 때 갈라 쓰는 장치가 있나, 「저장」은 저장했다 새 프로세스에서 이었을 때 어긋날 수 있나이다.

재어 본 것: 한 프로세스에서 씨 1과 씨 2의 세계를 한 걸음씩 번갈아 1,500걸음 살리면, 따로 산 것과 저장 해시가 300걸음마다 모두 같았다(brook · hill, `/tmp/inv/two.mjs`). 걸음 밖에서 두 세계의 함수를 섞어 부르는 경우는 재지 않았다.

### 4-1. 세계의 참 상태를 베껴 둔 것 (세계가 바뀌면 다시 세야 하는 것)

- **`nav.js` 길 지도**: `base`(15행) · `wall`(14) · `dyn` · `CM` · `WB` · `PANE`(43~46) · `TR`(205) · `SL`(321)
  - 담는 것: 0.2m 칸마다 막혔나, 이어진 땅의 번호, 못 본 사람의 지도(`WB`), 벽 조각, 외운 길, 앉을 데 · 설 데
  - 바꾸는 데: `nav.js:68` `posts()` 하나. 부르는 데는 `raise.js:98` `staked()` 하나뿐이고, `staked` 는 걸음마다(world.js:1154)와 `stood.js:438`(`spills`)에서 불린다
  - 세계마다: `free` · `route` · `part` · `parted` · `slots` 는 세계를 받지 않는다. 마지막으로 `staked` 를 부른 세계의 지도로 답한다. `raise.js:54` `NOW` · `VER` 가 「지금 도는 세계와 `fv`」를 기억해 다르면 다시 센다
  - JOIN 이 없는 땅이면 `staked` 가 없어 처음 지도 그대로다(지금 넷은 모두 JOIN 이 있다)
  - 저장: 없음. 이은 뒤 첫 걸음에서 다시 센다. 그 앞에 부르면 처음 땅의 지도다
- **`solid.js:66` `OUTER`**: 서 있는 물체 목록
  - 바꾸는 데: `nav.js:71` 이 `gone` 깃발을 뒤집고, `nav.js:70·87` 이 사람이 세운 기둥을 뒤에 붙이고 뗀다
  - 이 안의 객체는 땅 자료 `GROUND.OUT` 의 그 객체다(`solid.js:66` 이 펼쳐 담는다). 실행에서 `GROUND.gone` 쓰기로 잡혔다. 즉 **땅 자료가 돌면서 바뀐다**
  - 읽는 데: hands(459·856·872) · matter(`holders` · `there` · `beside`) · nav · tops · rest(16) · grown · stood(439~) · world(1016 · 1134) · solid(`clear` · `seated` · `still` · `lying`) · 화면 pass · pix/folk · pix/town. 모두 세계를 받지 않는다
- **`solid.js:75` `NET`** (2m 칸마다 걸친 물체)과 **`MEMO`**(69, 함께 비울 캐시 목록): `forget()`(70)이 비운다. 부르는 데는 `posts` 하나
  - `MEMO` 에 든 것: `keep.js:6·19` `C` `D`(손이 닿게 설 자리), `matter.js:68` `NEAR`(둘레에 선 것), `tops.js:16·91` `C` `W`(받치는 면 · 부딪히는 것)
- **`shelter.js:29~34`** `WHO` `VER` `G` `L2` `MC` `MN`: 선 벽과 덮은 것, 점마다 외운 「위가 덮였나」「둘레가 막혔나」. `this` 와 `fv` 를 견주어 다시 센다. 세계마다 갈린다(둘을 번갈으면 그때마다 다시 센다)
- **`flow.js:24` `SEEP`, `flow.js:616` `CAP`**: 벽이 물을 막는 칸, 지붕이 비를 옮기는 칸. `of` · `v`(fv)로 견준다. `SEEP` 은 `sea.seep` 으로 걸려 있어 `Pool` 이 `World` 를 되가리킨다(flow.js:55 → wet.js:84)
- **`stream.js:316` `LV`** (내보내는 객체): 개울 줄마다 수위 · 기울기 · 물가. `of` 로 세계를 견준다. 다르면 `levelAt`(165) 은 -9, `deepAt`(168) 은 0을 돌려준다. 저장했다 이은 세계는 첫 `courses` 앞까지 **개울이 없는 것으로 답한다**
- **`wet.js:49~52`** `RANK` `CUR` `NEXT` `ROW`: 물을 흘리는 차례표와 작업판. `Pool.flow` 안에서만 쓴다. `ROW` 가 지금 `Pool` 의 차례표인지 견준다

### 4-2. 한 번 세고 버리지 않는데, 세는 때의 세계에 달린 것 (저장과 어긋날 수 있다)

코드로만 본 것이고 어긋나는 장면을 돌려 보지는 않았다.

- **`shell.js:25` `SITES`**: 움집 터가 될 만한 자리 목록. 처음 물은 때 한 번 센다. 거르는 `clear()` 가 지금의 `OUTER`(그때까지 사람이 세운 기둥과 없어진 물체)를 본다. `MEMO` 에도 없고 세계도 견주지 않는다. 줄곧 산 프로세스와 이은 프로세스가 세는 때가 다르면 목록이 다르다. 같은 프로세스의 다른 세계에도 그대로 쓰인다
- **`raise.js:36` `REG`**: 일하는 자리의 둘레. `WORK` 자리는 불러올 때 다 재지만(52행), `WORK` 에 없는 `SPOTS` 자리는 처음 물은 때(`span.js:995`) `around()` 로 재고, `around` 는 지금의 `free` · `parted` 를 본다
- **`stuff.js:122·123` `bit()`**: 부러진 도막의 이름(`들보~80`)을 땅 자료 `STUFF` · `BODY` 와 `rs`(RODS)에 새 칸으로 넣는다. 프로세스의 모든 세계가 함께 본다. 저장에서 되살리는 `recut`(130)이 훑는 것은 `store` · `hand` · `frames` 조각 · `run.afloat` · `mem.stock` 다섯뿐이고 `loads` · `ropes` · `plan` 은 훑지 않는다. 먼저 외운 `sp` · `ss` · `cs` · `AL`(아래)에는 나중에 생긴 도막이 없다
- **`nav.js:181·182` `GATE` · `POS`**: 자리의 좌표. 짓는 자리 이름이 돌면서 는다: `shell.js:22`(n:), `span.js:61·63`(c: · l:), `stood.js:30`(u:, 불러올 때). 이은 세계에서 되살리는 것은 `irk` · `store` · `pic` 에 있는 이름뿐이다(world.js:2966~2971. `frames` 의 n: 은 `staked` 가 되살린다). 걸음 `to` · `camp` · `nest` · `seen[].at` 에만 남은 이름은 되살리는 줄이 없다

### 4-3. 땅 자료에서만 나와 세계와 상관없는 것

- `stuff.js`: `C`(5 재질) `SH`(21 모양) `DG`(54 파는 힘) `rs` `ss`(87·88 막대 · 덮개) `sp`(90 디딜 것) `AL`(139 대신 쓸 것) `LK`(168 닮은 정도) `cs`(195 끈)
- `matter.js`: `BY`(9 자리마다 일을 받는 물건. `gone` 은 부를 때 본다) `KNOWN`(88 사람들이 아는 받침) `TK`(108) `BT`(158 가장 좋은 연장) `TL`(176) `W` `seen`(222 만드는 길)
- `tops.js`: `S`(57 물건의 몸) `Q`(76 놓이는 것인가) · `stood.js`: `LUMP`(327) `PLAN`(390 집의 본디 모습) · `body3.js:36` `CALL`(점 → 자리 이름, 2만 개가 넘으면 비운다)
- `known.js` `FOLK`(7) `far` · `mind.js` `KIN`(31) `KIDS` `GARB` `TRADE` · `heat.js:63` `DRYTO` · `terrain.js:36` `FIX`(불러올 때의 `OUTER` 사본) · `wet.js:21~26` 땅 높이 · 흙 · 방 · `war.js:35` `bearing`
- `mind.js:1306` `BEARS`: 일 × 연장 × 자리의 받침 값. `beside0`(위 `KNOWN`)만 보므로 세계와 상관없다. 다만 열쇠가 되는 연장(`mine`)은 부르는 사람의 기억에서 온다

### 4-4. 사람에 달린 것

- **`mind.js:143` `LIST`** (WeakMap, 열쇠가 사람 객체): 먹을 것 · 마실 것으로 아는 목록. `mem.tv` 가 같으면 다시 안 센다. 세계마다 갈리고, 이은 뒤에는 새로 센다. `tried` · `odd` 를 바꾸면서 `tv` 를 올리지 않으면 낡는다

### 4-5. 부르는 동안만 쓰는 것 (숨은 인자)

- `mind.js:296` `memo`: `heart` 가 켜고 끈다(2021 · 2023). 그 안에서만 `crave` 를 외운다
- `nav.js` `cost` `mark2` `from` `turn` `seenC` `stack` `round`: 길찾기 작업판
- `voice.js:31~33·179` `NO` `NX` `PL` `NM`: 말로 옮기는 동안 「말하는 사람이 모르는 이름」. 화면 쪽
- `scenes.js:6·7` `NAME` `READ`(WeakMap): 장면을 세는 쪽. 엔진은 안 쓴다
- `World.prototype` 자체: `world.js:3047~3067` 이 19개 객체의 함수를 섞어 넣고, `field.js:824` 가 `Field.prototype` 에 `LAW` 를 섞는다
- `globalThis.LAND` · `globalThis.LAND_MASK`: `land.js:2·21` 이 불러올 때 한 번 읽는다. 한 프로세스에 땅은 하나다

## 5. 한 걸음의 차례

`World.step` (world.js:1147~1203)이 부르는 차례다. 「바꾼 것」은 땅 넷 여섯 판(이레 밑 짧은 실행)에서 그 부름 아래(더 깊이 부른 것까지)에서 실제로 쓴 칸이다. 드문 일(죽음 · 큰불 · 문 너머)은 이 실행에 안 나왔을 수 있으니 1 ~ 3절의 줄을 함께 본다.

1. (곧장) — world.js:1148~1151
   - `trail` · `shown` 을 비우고 `t` 를 1 올린다

2. **`courses`** — world.js:1152 → `stream.js:45` (20줄)
   - STREAM 있는 땅만. 산에 내린 비가 개울로 내려오고(`run.up` · `run.q`), 양이 바뀌었으면 수위를 다시 센다(`levels` → 모듈 `LV`, `fv`+1). 둑을 넘으면 `spread` 가 `sea.W` · `sea.sum` 에 물을 넘긴다. 열 분마다 `washes`(부은 것이 씻긴다), 다섯 분마다 `shoves`(뜬 것이 떠간다)
   - 바꾼 것 세계(5) dn fate loads run store

3. **`staked`** — world.js:1154 → `raise.js:89` (19줄)
   - JOIN 있는 땅만. 지금 도는 세계의 기둥 · 벽 · 물 · 없어진 물체를 길 지도(`nav.js`)와 `OUTER` 에 옮긴다. 세계도 `fv` 도 그대로면 아무것도 안 한다. `leanB` 를 고친다
   - 바꾼 것 세계(4) leanB prL prN prT ‖ 모듈(13) keep.js:C keep.js:D land.js:GROUND matter.js:NEAR nav.js:SL nav.js:TR nav.js:base nav.js:wall solid.js:OUTER tops.js:C tops.js:W

4. **`weathers`** — world.js:1155 (t%10=5) → `raise.js:180` (41줄)
   - 덮은 것이 젖고 마르고, 새거나 비바람을 견딘 것을 적는다(`frames[].wet` · `drip` · `proof`). 새면 곁의 사람 기억(`craft` · `irk` · `ev`)을 바꾼다
   - 바꾼 것 세계(1) frames

5. **`waters`** — world.js:1157 → `flow.js:38` (25줄)
   - WATER 있는 땅만. 비의 세기를 정하고(`pour` · `poured`) `sea.step`(고이고 흐르고 스민다). 다섯 분마다 `floods`(방에 물이 든다 → `fl` · 식구의 `mem.flood` · `irk` · 자던 사람을 깨운다), 열 분마다 `soaks`(바닥 것이 젖어 다른 것이 된다)
   - 바꾼 것 세계(6) dn fl log pour poured sea ‖ 사람(15) clasp dest eating food goal inbed key nest path plan pose sleep spot wait wokeAt ‖ 기억(6) ev flood irk rel say used2 ‖ 모듈(8) flow.js:CAP flow.js:SEEP keep.js:D

6. **`banked`** — world.js:1158 → `span.js:341` (3줄)
   - STREAM. 사람마다 어느 기슭인지(`bank`)
   - 바꾼 것 사람(1) bank

7. **`holes`** — world.js:1159 (안에서 t%5=0) → `body3.js:566` (18줄)
   - 파이거나 깊이 고인 데를 찾아 `pits` · `pitL` · `fv` 를 고치고 거기 놓인 것을 내려앉힌다
   - 바꾼 것 이 실행들에서는 없음

8. **`fallen`** — world.js:1160 (안에서 t%5=0) → `span.js:1528` (68줄)
   - STREAM. 저절로 가로누워 양쪽 기슭에 걸친 긴 것을 `store` 에서 빼어 건널 것(`frames`)으로 옮긴다
   - 바꾼 것 이 실행들에서는 없음

9. **`strains`** — world.js:1161 → `push.js:256` (15줄)
   - 바람 · 물 · 무게에 못 버티는 이음을 찾아 무너뜨린다(→ `gives`: 조각이 물건이 되어 `store` 로, `wrecks`, 본 사람의 `mem.fall` · `craft` · `irk`)
   - 바꾼 것 세계(17) dents fate frames fv heaps hiL hiN hiT leanB linen log moves quiet sea stood store uid ‖ 사람(4) fx fz pin tug0 ‖ 기억(3) ev heard used2 ‖ 모듈(14) body3.js:CALL keep.js:C keep.js:D land.js:GROUND matter.js:NEAR nav.js:SL nav.js:TR nav.js:base nav.js:wall solid.js:OUTER tops.js:C tops.js:Q tops.js:W

10. **`dampen`** — world.js:1162 (t%10=3) → `give.js:192` (27줄)
   - 물건과 조각과 짐승의 젖음. 다 젖거나 마르면 다른 물건이 된다
   - 바꾼 것 세계(6) beasts frames stood store uid warm ‖ 사람(1) hand ‖ 모듈(1) tops.js:S

11. **`sweeps`** — world.js:1163 (안에서 t%5=0) → `body3.js:415` (45줄)
   - 고인 물이 차면 뜨는 것이 물낯으로 오르고, 개울에 닿은 것은 떠내려간다(`store` → `run.afloat`)
   - 바꾼 것 세계(3) prT run store

12. **`roots`** — world.js:1164 → `grown.js:128` (15줄)
   - 물살에 포기가 상하고(`plants[].hp`) 잠긴 밭의 곡식이 준다(`plots[].g`)
   - 바꾼 것 세계(1) plants

13. **`washedOff`** — world.js:1165 → `body3.js:485` (52줄)
   - 선 채로 물에 쓸린 사람과 짐승을 옮긴다
   - 바꾼 것 세계(1) beasts ‖ 사람(1) wet

14. **`aloft`** — world.js:1166 → `body3.js:469` (16줄)
   - 발밑이 꺼지거나 돋은 사람의 높이(`y` · `gy`)를 맞춘다. 많이 꺼졌으면 떨어진다
   - 바꾼 것 세계(3) prL prN prT ‖ 사람(2) gy y

15. **`drop3`** — world.js:1167 → `world.js:904` (30줄)
   - 비가 새는 데로 떨어져 그릇(`fill`)이나 바닥(`sea`)이나 사람(`wet`)에 간다. 한데 놓인 그릇에 빗물이 찬다
   - 바꾼 것 모듈(1) stood.js:PLAN

16. **`ignites`** — world.js:1169 · 1171 → `heat.js:158` (52줄)
   - 타는 불이 있으면 걸음마다, 없으면 다섯 분마다: 둘레의 탈 것이 열을 받고(`warm`) 붙는다(`blaze`, 조각의 `burn`)
   - 바꾼 것 세계(10) blaze facts frames log moves quiet stood store uid warm ‖ 사람(13) clasp doing eating food goal hand key path pin plan pose tug0 wait ‖ 기억(3) ev rel used2 ‖ 모듈(3) body3.js:CALL tops.js:C tops.js:W

17. **`burning`** — world.js:1170 → `heat.js:308` (42줄)
   - 옮겨 붙은 불이 줄고 꺼지고, 다 탄 것이 재가 된다
   - 바꾼 것 세계(4) blaze fate store uid

18. **`fires`** — world.js:1172 → `heat.js:138` (10줄)
   - 돌려준 목록을 `lit` 에 넣는다. 그 뒤 이 걸음의 온기 · 화상 · 빛은 모두 이 목록을 본다
   - 바꾼 것 이 실행들에서는 없음

19. **`parches`** — world.js:1173 (t%5=0) → `give.js:416` (19줄)
   - 불이 땅의 물기를 말린다(`sea.bake`)
   - 바꾼 것 세계(1) sea

20. **`weather`** — world.js:1174 (t%30=0) → `world.js:1204` (37줄)
   - 하늘을 바꾼다. 바뀌면 깨어 있는 사람의 `mem.rain` · `mem.dry` · `mem.awe` · `think` 를 고친다. 바람이면 바로 `gale`, 비가 그치면 `cleared`
   - 바꾼 것 세계(13) beasts blowy bodies dry facts log moves n sky st store turned warm ‖ 사람(20) chat clasp eating food gale goal hurt key path pin plan pose scar sick think tug0 wait wound x z ‖ 기억(7) awe dry ev rain rel seen used2 ‖ 모듈(3) keep.js:C tops.js:C tops.js:W

21. **`gale`** — world.js:1175 (t%60=45, 바람) → `give.js:220` (32줄)
   - 바람이 사람을 밀고 든 것을 채 가고 열매와 가벼운 것을 날린다
   - 바꾼 것 세계(9) beasts bodies facts log moves stood store uid warm ‖ 사람(19) chat clasp eating food gale goal hurt key path pin plan pose scar sick tug0 wait wound x z ‖ 기억(4) ev rel seen used2 ‖ 모듈(4) body3.js:CALL keep.js:C tops.js:C tops.js:W

22. **`dawnless`** — world.js:1176 (자정) → `world.js:1242` (101줄)
   - 하루에 한 번: 상한 포기가 되살아나고(`creeps`), 밭이 자라고, 저절로 나는 것이 나고, 상하고, 삭고, 지붕이 낡고, 사람마다 기억이 옅어진다(`rel` · `liar` · `habit` · `awe` · `guilt` · `irk` · 묵은 `say` `did` `owe` `lent` `hot` 을 버린다). 백에 아홉은 아무나 하나 앓는다
   - 바꾼 것 세계(13) dry fate frames grabs loads mulch n plants plots st stood store uid ‖ 사람(4) grief habit sick wound ‖ 기억(14) awe did dry guilt hot irk lent liar owe plots rel say st stock

23. **`yield1`** — world.js:1178 → `world.js:1344` (10줄)
   - 비 · 안개 동안 나는 것의 몫. 읽기만
   - 바꾼 것 이 실행들에서는 없음

24. **`grow`** — world.js:1179 → `world.js:1354` (11줄)
   - 비 · 안개 동안 저절로 나는 것(`store[자리][물건]` 의 자취 없는 묶음)을 늘린다
   - 바꾼 것 세계(1) store

25. (곧장) — world.js:1181 (06:00)
   - 등을 모두 끈다(`lamps`)

26. **`gate`** — world.js:1182 → `world.js:2140` (25줄)
   - 문: 비는 사람의 힘을 모아 열고 닫는다(`door`), 비는 사람의 피로, 자리를 뜬 사람의 `asks`. 이어 `beyond` 가 문 너머(`far`)를 스무 걸음 흘리고, 나온 사람을 `home` 으로 돌려놓는다
   - 바꾼 것 세계(1) door ‖ 사람(2) asks g

27. **`body`** — world.js:1183 (사람 번호 차례) → `world.js:1453` (127줄)
   - 숨진 사람 빼고 모두. 괴로움이 쌓이고, 먹은 것이 탈을 내고, `chill`(춥고 젖고 불에 녹고 덴다), 드러난 얼굴(`mien`), 앓음이 낫거나 깊어지고, `worsen`(상처), 쓰러지고 일어나고, `cries`(소리쳐 부른다), 쓰러진 사람이 기어갈 계획을 세우고, 잠에서 깬다. **법칙과 판단이 한 함수에 있다**(world.js:1539~1564, 1565~1577)
   - 바꾼 것 세계(5) bodies dn facts log n ‖ 사람(42) burnt chat clasp crawl cry dest down eating food g goal grime gut hunt hurt inbed key mien nest path plan pose risen scar shy2 sick since singe sleep spot think val vow wait warmed wet whom why wokeAt worn wound x3 ‖ 기억(7) ease ev irk rel say seen used2

28. **`folk`** — world.js:1184 → `world.js:2870` (4줄)
   - 사람을 번호가 아니라 씨 · 때 · 번호의 해시로 섞은 차례로 돌린다. 아래 여섯은 한 사람씩 이 차례로
   - 바꾼 것 이 실행들에서는 없음

29. **`pinned`** — world.js:1186 → `hurt.js:266` (44줄)
   - 깔린 사람: 스스로 밀어 내거나 소리친다. 참이면 `speak` 만 하고 넘어간다
   - 바꾼 것 이 실행들에서는 없음

30. **`sense`** — world.js:1190 (깬 뒤 네 분마다) → `world.js:1636` (44줄)
   - `look`(보는 것 모두가 기억에 든다) → `view`(판단이 받을 c) → 문의 마음 `vow` → 마주친 사람에게 바로 하는 것 `onSee` → 말 걸기 → 급하면 하던 일을 끊는다(`urge`)
   - 바꾼 것 세계(4) frames log n store ‖ 사람(22) chat clasp cut doing eating food goal hunt key met path plan pose shun since val voice vow wait whom why x3 ‖ 기억(33) asked asked2 ct cut deep dug ev fell fire fr hailed hot irk lack2 lay lit odd pic place plots razed rel sawEat say seen st stock tried tv used2 way who wv ‖ 모듈(4) keep.js:D matter.js:BY mind.js:LIST stood.js:PLAN

31. **`act`** — world.js:1191 → `world.js:1740` (86줄)
   - 걷는 중이면 `walk`, 먹는 중이면 줄이고, 할 걸음이 없으면 `onward`(바라던 것 잇기) → `ponder`(짓기 그림) → `look` → `mind.js heart`(후보를 세우고 고른다) → `set`. 걸음이 있으면 `before`(먼저 할 것) → `dares` → `DO[a]`(여덟 행동의 함수) → 되면 걸음을 지우고, 안 되면 계획을 버린다. 한 걸음에 저를 다시 부를 수 있다
   - 바꾼 것 세계(34) bodies cutn cuts dn facts fate frames fv grabs hands heaps hiL hiN hiT lamps linen loads log n plots prL prN prT run sea shown skipUp soot st stirred stood store trail uid ‖ 사람(63) asks at ate chat clasp crawl dest doing done eating fallen food fx fz g goal grief grime grip gut gy habit hand hold hunt inbed key last leave making met nest path plan pose prayed said shy since sk sleep slept spot swim think tow tried val via voice vow wade wait wet whom why wokeAt worked worn x x3 y z ‖ 기억(84) asked2 asked3 askedRain awe balk begged bell bit camp claim cold craft ct cut deep deft did drilled dug dunk empty ev fail fall fell fetch fire flood fr from full gave guilt hands heard heft hot how irk joy lack2 lay led lent liar lit lit2 nogo odd owe pic pious place plots put2 razed rel sawEat say seen shard sig3 site slid soaked sought st stock stuck tag thank thot told took tried tv used2 vain watched way wets who wv yank ‖ 모듈(18) body3.js:CALL keep.js:C keep.js:D matter.js:BY matter.js:KNOWN matter.js:NEAR mind.js:BEARS mind.js:LIST nav.js:POS nav.js:SL raise.js:REG stood.js:LUMP stood.js:PLAN stuff.js:AL stuff.js:DG stuff.js:LK stuff.js:SH tops.js:S

32. **`bearing`** — world.js:1192 → `hurt.js:370` (17줄)
   - 업은 사람을 데리고 간다
   - 바꾼 것 이 실행들에서는 없음

33. **`apart`** — world.js:1194 → `world.js:2023` (38줄)
   - 겹쳐 섰으면 비켜선다
   - 바꾼 것 사람(3) dest path spot ‖ 모듈(1) nav.js:SL

34. **`speak`** — world.js:1195 → `mouth.js:122` (14줄)
   - 할 말(`voice`)을 하나 꺼내 `utter`: 말이 사건이 되고 들은 사람의 기억이 바뀌고(`heard` → `talk.js hear`) 대꾸가 `voice` 에 든다
   - 바꾼 것 세계(5) facts frames log n store ‖ 사람(30) at chat clasp eating food fx fz g goal hold hunt key making met path plan pose said shun since spokeAt think told val voice vow wait whom why x3 ‖ 기억(30) bade bid claim deep did ev guilt irk lack2 led let lit nogo nx odd owe pic place quest rel say seen sought stock thank tried tv used2 who wv ‖ 모듈(1) mind.js:LIST

35. **`matter`** — world.js:1197 → `world.js:2756` (43줄)
   - 사람이 없어도 되는 것: 시간이 차거나 불에 익거나 탄다(`heaps`). 되면 `turn1` 이 벌인 사람의 솜씨 · `mem.hot` · 곁 사람의 기억을 바꾼다
   - 바꾼 것 세계(13) ember facts fate hands heaps loads log shown soot st stirred store uid ‖ 사람(6) done g habit sk tried worked ‖ 기억(14) deft ev fail place plots rel say st stock thank used2 watched who wv ‖ 모듈(3) keep.js:C matter.js:NEAR stuff.js:AL

36. **`rest`** — world.js:1198 → `rest.js:117` (6줄)
   - 이번 걸음에 손이 간 천의 물리를 흘린다(`stirred` → `linen`, 떨어진 것은 `store`)
   - 바꾼 것 세계(8) facts linen log moves st stirred store uid ‖ 기억(6) did ev hold rel st used2 ‖ 모듈(1) keep.js:C

37. **`tidy`** — world.js:1199 → `place.js:526` (38줄)
   - 늘고 준 만큼 놓인 자리(`P`)를 맞추고 받쳐지지 않는 것을 떨어뜨린다(`tumble` → `moves`). `hands` · `dn` 을 비운다
   - 바꾼 것 세계(13) dn facts hands linen litter log moves run shown stood store tally uid ‖ 사람(4) fx fz pin tug0 ‖ 기억(8) did ev heard irk lit rel shard used2 ‖ 모듈(6) body3.js:CALL keep.js:C tops.js:C tops.js:Q tops.js:S tops.js:W

38. **`talks`** — world.js:1200 → `world.js:2892` (58줄)
   - 이야기를 잇거나 끊고, 새 사람에게 말을 건다(`chat` → `utter`)
   - 바꾼 것 세계(4) facts log n store ‖ 사람(13) chat fx fz g hold met news said shun spokeAt think told voice ‖ 기억(24) claim craft deep ev hold irk lit odd pic place quest rel say seen sought st stock taught thank told tried tv used2 who ‖ 모듈(1) mind.js:LIST

39. **`unheld`** — world.js:1201 → `doing.js:1022` (20줄)
   - 손을 뗐는데 매이지도 박히지도 않은 조각이 떨어진다
   - 바꾼 것 세계(13) facts frames fv hiL hiN hiT log moves splashes stood store uid warm ‖ 사람(6) fx fz hand pin tug0 wet ‖ 기억(4) ev heard rel used2 ‖ 모듈(5) body3.js:CALL keep.js:C stood.js:LUMP tops.js:C tops.js:W

40. **`prowl`** — world.js:1202 (beasts.js:29)
   - 짐승이 움직이고, 열 분마다 가까운 사람이 짐승과 쥐 자국을 보고(`mem.bs` · `beast` · `mouse`), 새벽 두 시에 쥐가 곡식을 먹는다(`store` · `mice` · `gnaw`)
   - 바꾼 것 세계(10) beasts caught lamps lit mice n shown store t trail ‖ 기억(2) beast bs (걸음이 곧장 하는 것과 함께 잡힌다)

## 6. 파일마다

「세계를 쓰나」는 세계 객체를 받는지다. 함수 수는 `World.prototype` 에 들어가는 것만 센다.

### 법칙 · 걸음

- **`world.js`** `World` 클래스. 걸음의 차례, 날씨, 몸이 쌓이고 낫는 것, 보는 것, 계획 한 걸음, 일감이 되는 것, 물건 넣고 빼기, 문, 이야기, 저장. 함수 132
  - 세계: 제 것 · 불러오는 것: light land tops hurt mind harm shell nav solid keep hands limbs matter force lands/made_of rest place stood give shelter grown raise flow stream said talk mouth span push doing heat body3 sense feel stuff wet beasts coin known rite

### 법칙

- **`hands.js`** 손과 몸: 잇기 · 끊기 · 삼키기 · 자세 · 쉬기 · 맨손으로 미는 것. 45
  - 세계: `this` · 불러오는 것: land mind limbs solid keep nav matter tops stuff force hurt rest stream known
- **`push.js`** 지은 것을 누르고 미는 힘을 모으고 무너뜨린다. 17
  - 세계: `this` · 불러오는 것: land strain stream wet solid phys tops hurt mind stuff
- **`place.js`** 놓기와 떨어지기. 걸음 끝 `tidy`. 26
  - 세계: `this` · 불러오는 것: said nav wet stuff land body3 phys solid mind keep tops
- **`rest.js`** 쳐 둔 천의 물리, 삭는 것, 「떨어졌다」 알리기. 15
  - 세계: `this` · 불러오는 것: said stuff land phys solid keep tops place
- **`give.js`** 힘 · 물기 · 바람 · 소리 · 빛이 넘어간다. 13
  - 세계: `this` · 불러오는 것: land stuff nav solid tops wet stream body3 light hurt mind
- **`heat.js`** 불과 열. `flux` · `cbrt` · `coal` 은 순수 계산. 20
  - 세계: `this` · 불러오는 것: land stuff matter nav solid tops wet
- **`body3.js`** 딛는 면, 오르내리기, 떨어지기, 빠지기, 파인 데. 36
  - 세계: `this` · 불러오는 것: land stuff tops stream wet solid hurt nav mind
- **`sense.js`** 보이나 · 들리나 · 소리쳐 부르기. 7
  - 세계: `this` · 불러오는 것: feel solid mind
- **`mouth.js`** 말이 나가고 들린다. 말이 참인지(`real`)도 여기서 센다. 12
  - 세계: `this` · 불러오는 것: land said limbs mind talk known coin rite stream span shell want
- **`stream.js`** 개울의 수위와 씻기는 것. 15
  - 세계: `this` · 불러오는 것: land wet terrain
- **`shelter.js`** 막는 것과 덮은 것. 10
  - 세계: `this`(읽기만, 모듈에 외운다) · 불러오는 것: solid stuff land
- **`stood.js`** 처음부터 서 있던 것의 본디 모습(순수 계산)과 지금 모습. 12
  - 세계: `this` · 불러오는 것: harm land matter keep solid nav heat tops
- **`grown.js`** 포기와 나무 열매. 12
  - 세계: `this` · 불러오는 것: land tops keep solid stuff heat mind
- **`beasts.js`** 짐승과 쥐. `prowl(W)` 이 세계를 통째로 받아 `store` · 사람 기억까지 바꾼다
  - 세계: `W` 를 받음 · 불러오는 것: land solid nav

### 법칙 + 판단

- **`doing.js`** 땅 · 조각 · 물 · 함께 드는 것에 하는 행동이 무엇이 되나. `onward`(다음 할 것) · `drawnOff`(따를까)는 판단이다. 40
  - 세계: `this` · 불러오는 것: land stuff wet stream nav solid tops body3 stood raise span order said limbs mind
- **`span.js`** 건너는 물과 지은 것. 앞쪽(`barred` · `building` · `wading` …)은 `me` 만 받는 판단 함수, 뒤쪽 `Span`(52)은 세계 함수. 그 안의 `ponder` · `imagine` · `consults` · `camps` · `farther` 는 판단인데 세계를 읽는다
  - 세계: `this` + `me` · 불러오는 것: land hold stream body3 wet nav solid keep tops shell want raise mind light needs stood said known stuff order
- **`hurt.js`** 맞고 깔리고 업고 숨지고 묻는다. `mourning`(판단)과 `resting` · `plotFor`(묻을 자리 고르기, 세계를 읽는다)가 함께 있다. 22
  - 세계: `this` + `me` · 불러오는 것: said limbs land phys wet solid nav mind order harm
- **`flow.js`** 물과 사람 사이. `ditches` · `redraws` · `lines`(물길 그리기)와 `trace2` · `sees2`(까닭 찾기)는 판단인데 `sea` 를 통째로 읽는다. 27
  - 세계: `this` · 불러오는 것: said land wet course keep nav solid terrain tops stream want known mind
- **`raise.js`** 지은 것의 비바람, 길 지도에 알리기(`staked`), 거슬림(`bother`). `lay` · `flatOf` · `region` 은 계산. 8 + Shell 5
  - 세계: `this` · 불러오는 것: land solid nav keep tops want mind shell stood

### 판단 + 법칙

- **`shell.js`** 움집 터 떠올리기(`recall`), 둘러막는 법. `rests` 는 `me` 만 받는 판단. 5(`Raise` 에 섞여 들어간다)
  - 세계: `this` + `me` · 불러오는 것: land wet solid nav want mind stream span
- **`feel.js`** 사건의 무게와 좋고 싫음. `deltas(W, e)` 만 세계를 통째로 받는다
  - 세계: `deltas` 만 받음 · 불러오는 것: said land mind matter known limbs

### 판단

- **`mind.js`** 후보 세우기와 고르기, 기억에 적기. 제 몸 · 제 기억 · c 만 받는다고 적혀 있다. 남의 태생(`PEOPLE`)은 읽는다(7절)
  - 세계: 안 받음 · 불러오는 것: land rite span shell order hurt course feel needs limbs stuff heat said talk known matter
- **`needs.js`** 괴로움에서 할 일로
  - 세계: 안 받음(`me` · c) · 불러오는 것: said land mind known matter stuff hurt span limbs
- **`talk.js`** 말할 것 고르기, 들은 것 받아들이기. 기억을 바꾼다
  - 세계: 안 받음(`me` · c) · 불러오는 것: land said mind known matter course nav feel
- **`order.js`** 바라는 것에서 거꾸로 모자란 것 하나 찾기
  - 세계: 안 받음(`me` · c) · 불러오는 것: land stuff stood shell span want
- **`known.js`** 사람에 대해 아는 것. `liveAt` 은 함께 산 사람이면 `PEOPLE[..].home` 을 읽는다
  - 세계: 안 받음 · 불러오는 것: said land
- **`want.js`** 거슬림과 짓는 버릇
  - 세계: 안 받음 · 불러오는 것: land
- **`rite.js`** 문 앞의 마음. `vow` 가 기억을 바꾼다
  - 세계: 안 받음(`me` · c) · 불러오는 것: said land mind limbs

### 판단이 부르는 계산

- **`course.js`** 물이 어디로 가고 어디로 보낼 수 있나. **`Pool`(온 땅의 참 물 · 땅 높이)을 받는다**
  - 세계: `sea` 를 받음 · 불러오는 것: land order limbs needs known wet nav solid

### 이름 붙이기

- **`coin.js`** 이름 없는 자리를 부르는 말. 판단에 안 쓴다고 적혀 있다. mouth · world(`nameX`)가 부른다
  - 세계: 안 받음 · 불러오는 것: said land known mind matter

### 순수 계산

- **`hold.js`** 받칠 조각을 거꾸로 짜기. 땅은 함수로 받는다
  - 세계: 안 받음(함수로) · 불러오는 것: 없음
- **`strain.js`** 힘이 조각을 타고 땅까지
  - 세계: 안 받음 · 불러오는 것: 없음
- **`phys.js`** 물건의 물리(위치 기반). `Phys` 객체는 부를 때 만들고 버린다
  - 세계: 안 받음 · 불러오는 것: 없음
- **`force.js`** 힘이 재료에 듣는 몫
  - 세계: 안 받음 · 불러오는 것: 없음
- **`harm.js`** 맞은 세기가 상처가 되는 법
  - 세계: 안 받음 · 불러오는 것: lands/made_of
- **`light.js`** 때마다 어두운 만큼
  - 세계: 안 받음 · 불러오는 것: 없음
- **`shape.js`** 모양 재기와 집 안 살림의 자리
  - 세계: 안 받음 · 불러오는 것: 없음
- **`said.js`** 말의 내용을 짓고 읽기
  - 세계: 안 받음 · 불러오는 것: 없음
- **`limbs.js`** 행동 한 걸음의 모양
  - 세계: 안 받음 · 불러오는 것: 없음

### 땅 계산

- **`terrain.js`** 땅의 높이. 불러올 때의 `OUTER` 사본을 쓴다
  - 세계: 안 받음 · 불러오는 것: land solid nav

### 땅

- **`land.js`** 땅 자료를 골라 읽고 재질을 붙여 내놓는다
  - 세계: - · 불러오는 것: lands/made_of

### 땅 + 상태

- **`solid.js`** 서 있는 물체 목록 `OUTER`. **돌면서 바뀐다**(4-1)
  - 세계: 안 받는데 상태를 지닌다 · 불러오는 것: land lands/made_of shape
- **`nav.js`** 길 지도와 길찾기. **돌면서 바뀐다**(4-1)
  - 세계: 안 받는데 상태를 지닌다 · 불러오는 것: land solid

### 땅 + 외운 값

- **`keep.js`** 물건이 놓이는 자리와 손이 닿게 설 자리
  - 세계: 안 받음 · 불러오는 것: land solid nav
- **`tops.js`** 받치는 면과 물건의 몸
  - 세계: 안 받음 · 불러오는 것: land solid keep
- **`stuff.js`** 물건의 성질. `bit` 이 땅 자료에 새 물건을 넣는다
  - 세계: `recut(W)` 만 받음 · 불러오는 것: land lands/made_of force
- **`matter.js`** 놓인 것이 무엇이 되나. `there` · `thing` · `hearth` · `beside` 는 지금의 `OUTER` 를, `named0` · `fires0` · `beside0` 은 처음 모습을 본다
  - 세계: 안 받는데 `OUTER` 를 본다 · 불러오는 것: stuff force land solid

### 상태 객체

- **`wet.js`** `Pool`: 땅 위의 물. 정수 셈
  - 세계: 제 것 · 불러오는 것: land terrain nav solid

### 딴 세계

- **`field.js`** 문 너머 `Field` 클래스. 제 시계(0.05초)와 난수
  - 세계: 제 것(`W.far`) · 불러오는 것: said land solid ash war nerve
- **`war.js`** 싸움의 법칙 `LAW`. `Field` 에 섞인다
  - 세계: `this`(Field) · 불러오는 것: ash harm

### 딴 세계 · 판단

- **`nerve.js`** 싸우는 마음
  - 세계: 안 받음(`me` · c) · 불러오는 것: said war

### 딴 세계 · 땅

- **`ash.js`** 재의 섬 자료
  - 세계: 안 받음 · 불러오는 것: land harm solid

### 보는 쪽

- **`names.js`** 사건에 이름 붙이기(먹기 · 훔치기 …)
  - 세계: 안 받음 · 불러오는 것: land said
- **`verbs.js`** 일 이름을 말의 줄기로
  - 세계: 안 받음 · 불러오는 것: 없음
- **`span_words.js`** 짓기의 일을 말로
  - 세계: 안 받음 · 불러오는 것: stream land
- **`voice.js`** 사건을 문장으로
  - 세계: 안 받음 · 불러오는 것: stood span_words span verbs land matter stuff lands/works coin known said
- **`labels.js`** 사건과 계획에 이름표
  - 세계: 안 받음 · 불러오는 것: land matter stood names limbs span_words verbs voice
- **`trail.js`** 물건의 자취를 글로
  - 세계: `W` 를 받아 읽음 · 불러오는 것: land voice
- **`book.js`** 장면 목록(하늘섬)
  - 세계: 기록만 · 불러오는 것: names
- **`scenes.js`** 이 땅의 장면 고르기
  - 세계: 기록만 · 불러오는 것: land book said
- **`strict.js`** 장면 판별 둘을 엄하게
  - 세계: 기록만 · 불러오는 것: 없음

### 화면

- **`pass.js`** 비켜 걷기
  - 세계: `W` 를 읽음 · 불러오는 것: solid nav land
- **`look.js`** 모습의 재료(three)
  - 세계: 안 받음 · 불러오는 것: ../models
- **`ui.js`** 지켜보는 화면. `W.luck` · `W.watched` 를 넣는다
  - 세계: `W` 를 읽고 조금 씀 · 불러오는 것: world span scenes land voice labels names known coin nav thingsui tryui mind strict solid
- **`thingsui.js`** 물건 보기
  - 세계: `W` 를 읽음 · 불러오는 것: land wet course want voice trail nav
- **`tryui.js`** 직접 놓아 보기
  - 세계: `W` 를 읽음 · 불러오는 것: land rest voice
- **`beyond.js`** 문 너머 화면. `W.watched` 를 넣고 `farStep` 을 부른다
  - 세계: `W` 를 읽고 조금 씀 · 불러오는 것: field ash voice war

### 땅 자료 `lands/`

- `lands/basin.js` ← 없음
- `lands/brook.js` ← lands/hill lands/river lands/works
- `lands/brook_book.js` ← names book lands/works_book land span_words
- `lands/brook_ground.js` ← lands/brook shape
- `lands/brook_years.js` ← 없음
- `lands/hill.js` ← lands/sky lands/made_of lands/river lands/works
- `lands/hill_book.js` ← book lands/works_book
- `lands/hill_ground.js` ← lands/hill shape
- `lands/made_of.js` ← 없음
- `lands/river.js` ← lands/sky lands/made_of lands/works
- `lands/river_book.js` ← names book lands/works_book
- `lands/river_ground.js` ← lands/river shape
- `lands/sky.js` ← lands/works lands/basin lands/made_of
- `lands/sky_ground.js` ← lands/sky lands/basin shape
- `lands/works.js` ← 없음
- `lands/works_book.js` ← names land span_words

### import 가 맴도는 곳

맴도는 무리는 하나이고 열두 파일이다(강하게 이어진 무리로 셌다): `body3.js` · `course.js` · `feel.js` · `hurt.js` · `mind.js` · `needs.js` · `order.js` · `raise.js` · `rite.js` · `shell.js` · `span.js` · `talk.js`

무리 안의 화살표:

- `body3.js` → hurt(tall), mind(*)
- `course.js` → order(order spent), needs(ripe caring)
- `feel.js` → mind(*)
- `hurt.js` → mind(*), order(order spent)
- `mind.js` → rite(doorway), span(building barred wading fording), shell(rests), order(granting joining), hurt(mourning), course(draining), feel(mark usual sway), needs(relief shelter tending catching ripe eased caring), talk(prayer urge)
- `needs.js` → mind(*), hurt(tall), span(barred)
- `order.js` → shell(isSite), span(barred digger refOf pairs midOf)
- `raise.js` → mind(*), shell(Shell isSite siteOf)
- `rite.js` → mind(mourn found)
- `shell.js` → mind(*), span(barred)
- `span.js` → body3(axis3 floats), shell(isSite siteOf), raise(lay flatOf region), mind(*), needs(ripe), order(order effort spent)
- `talk.js` → mind(* rel kin isChild press powi bel belT held foods drinks tap eff target lose sum crave spot note staple parch heed guess), course(yields), feel(sway learnOf feel)

지금 차례로는 멈추지 않고 불러와진다. 맨 위에서 고리 안의 값을 쓰는 것으로 본 것은 `raise.js:86` 이 `Shell` 을 펼치는 것 하나다(다른 곳은 다 찾아보지 않았다). 판단(mind · needs · talk · order · course · feel · rite)이 법칙 파일(span · shell · raise · hurt · body3)을 부르고, 법칙 파일이 다시 `mind.js` 를 통째로(`* as M`) 부르는 것이 고리의 뼈대다.

## 7. 땅 자료

`land.js` 가 땅 넷 가운데 하나를 골라 내놓는 이름 모두다. 「불러오는 파일」은 import 로 셌다. ⚠ 는 판단이 참값으로 읽으면 안 되는 것이 들어 있는 이름이다.

- **`LAND`** 땅의 이름(불러올 때 `globalThis.LAND`)
  - 불러오는 파일 scenes ui · 화면 stage
- **`R`** 땅의 반지름
  - 불러오는 파일 없음
- **`HOMES`** 집: 자리 · 문 쪽 방향 · 침상
  - 불러오는 파일 ash beasts body3 coin course feel flow hands heat hurt keep labels matter mind names nav needs order place push rest shell solid span stood talk thingsui tops trail ui voice wet world · 화면 brookstage brookstock folk hillstock laid riverstock riverview skystage skystock town view works
  - ⚠ 모든 집을 훑는 판단: `mind.js:408 · 780`(모든 집을 돌며 제가 믿는 재고가 있는 집만 고른다), `needs.js:111`(비를 그을 집. 거기 사는 줄 아는 사람으로 거른다). 가 보지 않은 집의 자리도 `c.dist` 가 참 좌표로 답한다
- **`SPOTS`** 곳: 자리 · 크기 · 이름 · 보이는 것(`see`) · 쓰임(`use`) · 놓인 것(`has`) · 임자(`own`)
  - 불러오는 파일 body3 coin flow grown hands heat hurt labels mouth names nav needs raise rite shell span stood terrain thingsui trail ui voice world · 화면 brookstage folk hillstage riverstage riverview skystage skystock town view works
  - ⚠ 좌표와 놓인 것과 쓰임은 가 봐야 아는 것이다. 판단은 대개 `mem.place` 로 받지만 곧장 읽는 줄이 있다: `rite.js:7`(문이 서는 자리), `needs.js:113`(이름이 곳인지 묻기만), `shell.js:42 · 113`(터 고르기. 113은 냄새 나는 곳의 참 좌표), `hurt.js:458~460`(묻을 자리), `coin.js:85~87 · 108`(부르는 이름)
- **`LAMPS`** 등의 자리 · sky 에만 있다
  - 불러오는 파일 give keep nav solid world · 화면 town view
  - `world.js:1130 lampFor` 가 모든 등의 참 좌표로 가까운 것을 찾는다. 켜졌는지는 보이는 것만 본다
- **`ARM`** 등의 팔이 뻗은 쪽 · sky 에만 있다
  - 불러오는 파일 keep · 화면 town
- **`PLOTS`** 밭뙈기: 자리 · 임자 · 처음 자란 정도 · sky 에만 있다
  - 불러오는 파일 grown nav world · 화면 skystage view
  - 판단은 `mem.plots` 로 받는다. 처음 값은 다 안다(world.js:184)
- **`STUFF`** 물건: 보이는 것(`see`) · 무게 · 값 · 먹으면 어떻게 되나(`h` `d` `raw` `ill` `cure` `warm`) · 재질 …
  - 불러오는 파일 beasts body3 coin doing feel flow give grown hands heat hurt labels matter mind mouth names needs order push rest rite span stood stream stuff talk thingsui tops trail voice world · 화면 apart folk riverview softview
  - ⚠ `h` · `d` · `ill` 은 겪거나 들어야 안다고 자료 머리말에 적혀 있다(lands/river.js). 판단은 `mem.tried` 로 짐작하지만 `X[x].h` 를 곧장 묻는 줄도 있다(`mind.js:1236` 근처: 먹는 것은 연장으로 치지 않는다). `mind.js` 가 STUFF 를 백 번 넘게 읽는데 칸마다 다 가리지는 못했다(못 잼)
- **`SPOIL`** 상하거나 망친 것의 이름
  - 불러오는 파일 beasts hands mind place raise rest world
- **`THING`** 자리가 무엇이 있는 데인가
  - 불러오는 파일 matter
- **`KIND`** 무엇의 갈래(화로 · 밭 · 등 · 지붕)
  - 불러오는 파일 matter world
- **`HEARTH`** 불 피우는 자리의 세기와 타는 빠르기
  - 불러오는 파일 heat matter
- **`TURNS`** 무엇이 무엇을 받으면 무엇이 되나
  - 불러오는 파일 matter
  - 만드는 법 모두를 `matter.js ways()` 로 판단이 받는다. 해 본 적 없는 법은 `mind.js:1443~1478` 이 `me.tried` · `mem.watched` 로 거른다
- **`WANT`** 자리마다 있어야 할 물건과 수
  - 불러오는 파일 mind world
  - 판단이 읽는다(mind.js). 무엇이 얼마나 있어야 하는지를 누구나 안다
- **`MEALS`** 끼니때
  - 불러오는 파일 world
- **`THATCH`** 지붕 이은 집
  - 불러오는 파일 mind nav stood world · 화면 yard
  - 판단이 읽는다(`mind.js:286 · 1322 · 1324`)
- **`PEOPLE`** 사람: 이름 · 나이 · 집 · 성별 · 성미 `t` · 솜씨 `sk` · 버릇 `hab` · 그리운 이 `lost` · 뜻 `aim` · 지닌 것 `kit` · 떠나온 땅 `from`
  - 불러오는 파일 coin field hurt known labels mind needs pass rite solid talk thingsui trail ui voice world · 화면 folk skystock town view
  - ⚠⚠ 판단이 남의 것을 참값으로 읽는 줄:
    - **뜻 `aim`**: `talk.js:589`, `rite.js:31 · 72 · 103 · 148`
    - **나이 `age`**: `mind.js:38 · 39 · 490 · 528`, `needs.js:137 · 261 · 268`, `talk.js:601`, `rite.js:31`, `coin.js:82`. 본 적 없는 사람이어도 답한다
    - **키(성별 · 나이)**: `needs.js:233`(`hurt.js:24 tall`)
    - **사는 집**: `known.js:15 liveAt`(함께 산 사람이면 참값), `mind.js:29~31`(식구 `KIN`)
    - **지닌 것 `kit`**: `mind.js:1238`(함께 사는 사람 것만)
    - **이름**: `mind.js:1908 · 1924`(그리운 이의 이름을 `me.lost` 에), `coin.js:27 · 83`(말로 옮길 때)
    - 남의 성미 `t` 와 솜씨 `sk` 를 `PEOPLE` 에서 읽는 줄은 판단 파일에서 못 찾았다. 다만 `me.t` 는 `PEOPLE[i].t` 그 객체다(world.js:237)
- **`PARTY`** 뜻을 품은 넷의 번호 · sky 에만 있다
  - 불러오는 파일 rite ui world
  - ⚠ `rite.js:24 mates` 가 동료를 여기서 안다. 기억에는 적혀 있지 않다
- **`COMMON`** 어른이면 누구나 하는 솜씨
  - 불러오는 파일 world
- **`FAMILY`** 어버이와 짝
  - 불러오는 파일 known mind needs voice world
  - ⚠ `mind.js:32 · 40`(식구), `needs.js:138`(내 아이인가), `known.js:35 · 36`(부르는 말)
- **`LARDER`** 집마다 처음 있는 물건
  - 불러오는 파일 world
  - 세울 때 모두의 기억에도 들어간다(world.js:150~153. 남의 집 것은 다섯 단위로 어림)
- **`TIES`** 처음부터 좋고 싫은 사이
  - 불러오는 파일 world
- **`GIVES`** 저절로 나는 것: 어디 · 무엇 · 하루에 얼마
  - 불러오는 파일 grown world
- **`BURNS`** 늘 켜 두는 불
  - 불러오는 파일 heat world
- **`ROTS`** 버린 것이 삭는 법
  - 불러오는 파일 world
- **`STATE`** 자리의 상태 수치와 하루에 바뀌는 만큼
  - 불러오는 파일 world
- **`CARE`** 상태마다 얼마나 걱정되나
  - 불러오는 파일 mind
  - 판단의 값(mind.js worry)
- **`HENS`** 닭 · sky 에만 있다
  - 불러오는 파일 beasts
- **`NEWS`** 며칠째에 떠내려오는 것 · river hill brook 에만 있다
  - 불러오는 파일 world
- **`LURE`** 타고나기를 끌리는 냄새
  - 불러오는 파일 mind
  - 판단의 값
- **`SAY`** 이 땅의 말
  - 불러오는 파일 labels tryui ui voice lands/brook_book
- **`BODY`** 물건의 크기 · 모양 · 미끄러운 정도
  - 불러오는 파일 flow matter rest stood stuff tops
- **`WEATHER`** 비 · 바람이 드는 확률 · river hill brook 에만 있다
  - 불러오는 파일 world
- **`JOIN`** 짓는 재료와 이음 · 흙의 수치
  - 불러오는 파일 body3 doing give mind mouth order place push raise shell shelter span span_words stood stuff talk thingsui tops want world lands/works_book · 화면 folk view works
  - 판단도 읽는다. 끈이 버티는 힘 `J.cord.tie`(`span.js imagine`)와 비를 막는 기울기 `mat.sheds`(`mind.js:1485`, `shell.js:88`)를 참값으로 안다
- **`WATER`** 비의 세기 · 물 칸의 크기 · 산에서 오는 물
  - 불러오는 파일 course doing flow heat hurt labels mind mouth span_words stream thingsui wet world · 화면 dug works
- **`FUEL`** 때는 것(STUFF 에서 뽑는다)
  - 불러오는 파일 heat labels matter mind needs span stuff world
- **`DUNG`** 뒷거름
  - 불러오는 파일 hands
- **`DRESS`** 갈아입는 옷
  - 불러오는 파일 world
- **`SOIL`** 파면 나오는 것
  - 불러오는 파일 doing world
- **`GROUND`** 땅의 생김새와 놓인 것(아래)
  - 불러오는 파일 body3 flow hands hurt keep mind nav place rest shell solid span stood stream terrain tops voice wet world · 화면 view works yard
  - ⚠ `span.js:424~429 farther` 가 `GROUND.ROOTED` 의 자리를 훑되 아는 자리만 본다. `mind.js:1410 · 1411` 이 `CLOTH` · `WORK` 를 읽는다. `course.js` 와 `span.js:874 imagine` 은 땅의 참 높이를 받는다

### `nav.js` 가 자료에서 만들어 내놓는 좌표

- **`POS`** 자리 이름 → 좌표(집 · 곳 · 등 · 밭 · 지붕 · 마당 u: · 터 n: · 기슭 c: · 한뎃잠 l:)
  - ⚠ 판단이 받는 `c.dist` · `c.span`(world.js:1098~1112)이 이것으로 답한다. 가 본 적 없는 자리도 참 거리가 나온다. `guess`(world.js:1122)도 남이 있다고 믿는 자리의 참 좌표를 준다
  - ⚠ 판단 파일이 곧장 읽는 줄: `talk.js:98 · 99`(어느 자리로 가는 셈인가), `span.js:228`(물을 건너야 하는 데인가), `span.js:531`(집이 저쪽인가), `span.js:904~907`(재료가 있는 데까지 거리)
- **`GATE`** 문 앞 좌표. 법칙(world · flow · hurt · body3)이 읽는다

### 땅의 생김새(`lands/*_ground.js` → `GROUND`)가 내놓는 이름

`solid.js` 가 많은 이름을 풀어 다시 내놓으므로 그 길로 읽는 파일을 「/」 뒤에 적는다. 화면은 `lands/*_ground.js` 를 곧장 불러오기도 한다.

- `ALTAR` 배열2 · 넷 다 — solid / ash field world pix/ashview pix/folk pix/riverview pix/view pix/yard
- `ANVIL` 배열2 · sky — solid / pix/yard
- `BENCH` 배열3 · sky river — solid / pix/folk pix/town pix/riverview
- `BLOCK` 배열2 · sky — solid / pix/yard
- `BUSH` 배열3 · 넷 다 — solid / pix/skystock pix/town
- `CLOTH` 객체1 · river — mind tops voice
- `COOP` 배열2 · sky — solid / beasts pix/skystock pix/view pix/yard
- `DEEP` number · brook — 엔진이 곧장 읽지 않음
- `DRAW` 배열3 · hill — 엔진이 곧장 읽지 않음
- `DRYING` 객체8 · river — 엔진이 곧장 읽지 않음
- `DUMMY` 배열2 · sky — solid / pix/yard
- `FALL` number · sky river hill — 엔진이 곧장 읽지 않음 / pix/hillstage pix/riverstage pix/skystage
- `FIRE` 배열2 · river — 엔진이 곧장 읽지 않음 / pix/riverview
- `FOOT` 객체1 · river hill brook — tops
- `FORGE` 배열2 · sky — solid / pix/view pix/yard
- `FRUIT` 배열5 · brook — 엔진이 곧장 읽지 않음 / pix/brookstage
- `GRAVES` 배열7 · 넷 다 — solid / pix/riverview pix/town
- `GREENS` 배열6 · sky — solid / pix/skystock
- `HALLOF` 배열1 · sky — 엔진이 곧장 읽지 않음
- `HALLS` 배열2 · sky — solid stood
- `HEAP` 배열2 · 넷 다 — solid / pix/brookstock pix/hillstock pix/riverstock pix/riverview pix/skystock pix/town
- `HIVES` 배열3 · sky — solid / pix/view pix/yard
- `HOMETOPS` 배열6 · 넷 다 — tops
- `HOOK` 배열3 · sky — solid / pix/yard
- `HUNG` 객체7 · 넷 다 — tops
- `IN` 배열11 · sky — 엔진이 곧장 읽지 않음
- `LEAN` number · hill — 엔진이 곧장 읽지 않음 / pix/hillstage
- `LINE` 배열2 · sky — solid / pix/skystock pix/yard
- `LOGS` 배열6 · sky — solid
- `MILL` 객체3 · sky — solid / nav pix/skystage pix/town pix/view
- `MOUND` 객체1 · 넷 다 — tops
- `NETS` 배열4 · sky — solid / pix/town
- `NOOK` 객체30 · 넷 다 — keep
- `OUT` 배열105 · 넷 다 — solid
- `OVEN` 배열2 · sky hill brook — solid / beasts pix/brookview pix/hillview pix/town pix/view
- `PEG` 함수 · sky river — solid
- `PEW` 배열6 · sky — solid / pix/town
- `PLACE` 객체18 · 넷 다 — keep nav
- `PRIVY` 배열2 · 넷 다 — solid / pix/yard
- `R0` number · hill brook — 엔진이 곧장 읽지 않음
- `RACK` 객체4 · sky river — solid / pix/riverstock pix/yard
- `RACKS` 배열4 · river hill brook — 엔진이 곧장 읽지 않음 / pix/brookview pix/hillview pix/riverstock pix/riverview
- `RAIL` 배열3 · sky — solid / pix/skystage pix/town pix/yard
- `RAILSEAT` 배열3 · sky — solid / pix/town
- `RIDGES` 배열4 · river — 엔진이 곧장 읽지 않음 / pix/riverstage pix/riverstock pix/riverview
- `ROADS` 배열14 · 넷 다 — nav
- `ROCK` 객체4 · river hill brook — 엔진이 곧장 읽지 않음 / pix/brookview pix/hillview pix/riverview
- `ROCKS` 배열6 · 넷 다 — solid / pix/town
- `ROOTED` 객체4 · 넷 다 — span tops
- `ROPES` 배열1 · sky — solid world pix/yard
- `ROWS` 객체2 · hill brook — 엔진이 곧장 읽지 않음 / pix/brookstage pix/brookstock pix/brookview pix/hillstage pix/hillstock pix/hillview
- `SACK` 배열4 · sky — solid
- `SHOAL` number · brook — 엔진이 곧장 읽지 않음
- `SOIL` 배열5 · 넷 다 — wet
- `SPRING` 배열2 · hill — 엔진이 곧장 읽지 않음 / pix/hillstage
- `STEP` 배열3 · hill — 엔진이 곧장 읽지 않음 / pix/hillstage
- `STREAM` 객체11 · brook — flow hands stream / pix/brookview
- `STUMPS` 배열3 · 넷 다 — solid / pix/town
- `TALL` 객체4 · 넷 다 — tops
- `TEMPLE` 객체4 · sky — solid / ash nav pix/ashview pix/skystage pix/town pix/view
- `TOPS` 객체6 · 넷 다 — tops
- `TOPY` number · sky — 엔진이 곧장 읽지 않음 / pix/skystage
- `TREES` 배열30 · 넷 다 — solid span / stood pix/town pix/view
- `TUB` 배열2 · sky — solid / pix/yard
- `WASH` 배열2 · river hill brook — 엔진이 곧장 읽지 않음 / pix/brookview pix/hillview pix/riverview
- `WELL` number · 넷 다 — solid / pix/skystock pix/town
- `WIDE` number · river — 엔진이 곧장 읽지 않음
- `WORK` 객체10 · 넷 다 — mind solid / keep matter raise pix/riverstock pix/riverview pix/brookview pix/hillview
- `WORN` 배열14 · 넷 다 — terrain
- `bankX` 함수 · river — 엔진이 곧장 읽지 않음 / pix/riverstage pix/riverview
- `bed` 함수 · brook — 엔진이 곧장 읽지 않음
- `halfW` 함수 · brook — 엔진이 곧장 읽지 않음 / pix/brookstage
- `high` 함수 · river — tops
- `land` 함수 · 넷 다 — hurt nav place shell span
- `lift` 함수 · 넷 다 — terrain pix/view pix/works / pix/brookstage pix/hillstage pix/riverstage pix/skystage
- `midX` 함수 · brook — 엔진이 곧장 읽지 않음 / pix/brookstage
- `roofed` 함수 · sky — wet
- `shape` 함수 · 넷 다 — terrain
- `sink` 함수 · sky river brook — stream wet
- `slow` 함수 · 넷 다 — hurt nav shell
- `soilAt` 함수 · 넷 다 — wet
- `st01` 함수 · brook — 엔진이 곧장 읽지 않음
- `terrace` 함수 · hill — pix/view
- `WALL` 벽 갈래마다의 재질과 무게. `land.js:63` 이 `made_of.js` 에서 붙인다 — stood span

이 가운데 판단이 참값으로 읽으면 안 되는 것: `ROOTED`(어디에 무엇이 나나) · `land` · `lift` · `shape` · `sink` · `soilAt`(안 본 땅의 높이와 흙) · `STREAM.bed`(물 밑바닥) · `TREES` · `CLOTH`.

### 그 밖의 땅 파일이 내놓는 이름

- `lands/made_of.js`: `MADE` `BARE` `SOGGY` `EDGE` `HOLDS` `madeOf` `fixedOf` `WALL` `DIG` → land · stuff · solid · harm · world
- `lands/works.js`: `THINGS` `BODIES` `join` `water` `words` `units` `acts` → lands/* 와 voice(`words`)
- `lands/basin.js`: `RIM` `FULL` → lands/sky · sky_ground
- `lands/brook_years.js`: `YEARS` → 시험과 도구만
- `lands/*_book.js`: 장면 목록 → scenes.js 만

## 8. 설계할 때 걸리는 뜻밖의 사실

- **세계의 상태 하나가 세계 밖에 산다.** 막힌 데와 길(`nav.js wall`), 서 있는 물체(`solid.js OUTER[].gone`), 개울 수위(`stream.js LV`)는 모듈에 있고 `free` · `clear` · `slots` · `there` · `lying` 같은 함수는 세계를 받지 않는다. `raise.js:89 staked` 가 걸음마다 지금 세계의 것으로 바꿔 끼운다. `gone` 은 땅 자료 `GROUND.OUT` 의 객체에 적힌다
- **객체 하나를 여러 소유자가 함께 쥐고 `===` 로 견준다.** 소유자를 나누려면 이 이음마다 이름표가 필요하다
  - 일감의 자리 배열 `at`: `heaps[].at` = 거기 놓인 묶음의 `at` = 계획 걸음의 `b.at` = `doing.spot` = `mem.hot[].at` (world.js:365 · 2278 · 2340 · 2473, hands.js:730)
  - `me.grip` = `W.loads` 의 그 객체(doing.js:264)
  - `doing.s` = `plan[0]` (world.js:1760 · 1793)
  - 계획 걸음의 `done` · `debt` · `did` · `til` = `mem.say` · `mem.owe` · `mem.did` · `mem.hot` 의 그 객체. 법칙이 `s.debt.tried`(world.js:1812) · `s.done.tried`(mouth.js:69) · `s.did.told`(mouth.js:95)로 기억을 바꾼다
  - `me.vow` = `mem.vow` 의 약속, `me.said.e` · `fl[집].e` = `log` 의 그 사건(뒤에 본 사람이 `seen` 에 덧붙는다)
  - `blaze[].q` = `frames` · `stood` 의 조각, `lit[].h` · `.b` = `heaps` · `blaze`
  - 저장(`pack`)은 이 함께 쥔 것을 이어진 채로 되살린다. 단 `log` 는 저장에서 빠지므로 `said.e` 와 `fl.e` 는 저만 남는다
- **읽기만 하는 듯한 함수가 상태를 만든다.** `bag(ref)`(world.js:310, `has` · `take` · `put` 이 모두 부른다)는 없는 자리를 `store` 에 만들고, `M.rel`(mind.js:60)과 `about`(known.js:33)은 없는 사람을 기억에 만들고, `bedOf`(rest.js:45)는 `linen` 을 만든다. 저장 해시가 부른 차례에 달린다
- **난수가 부르는 차례에 묶여 있다.** `pick`(world.js:297)은 `this.n++` 을 섞고 `n` 은 되돌리지 않는다. 함수를 옮기거나 한 번 더 부르면 그 뒤가 다 달라진다. `dice`(place.js:216)는 걸음마다 0으로 되돌아가고, `dice3` · `folk` 는 번호 없이 때와 사람으로만 섞는다. 난수 길이 셋이다
- **판단이 법칙 파일 안에 있고 땅의 참값을 읽는다.** `ponder` · `imagine`(span.js:1073 · 874), `ditches` · `redraws`(flow.js:367~), `resting` · `plotFor`(hurt.js:414~), `recall` · `camps` · `onward` 는 `World` 의 함수다. `course(this.sea, …)`(flow.js:378)는 온 땅의 물과 높이를, `imagine` 은 물 밑바닥 `bedAt` 과 길 지도 `part` 를 받는다. `body`(world.js:1539~1564)는 쓰러진 사람의 계획까지 세운다
- **법칙이 남의 마음에 곧장 쓴다.** `turn1` 은 벌인 사람이 곁에 없어도 그 사람의 `mem.hot` 에 넣는다(world.js:2627 · 2688). `think = 1` 을 남이 켜는 데가 열 곳 넘는다(world 1723 · 2478, hands 152 · 420, sense 42 · 90, hurt 304 …). `quit` 은 거들던 사람의 `doing` 을 지운다(1722). 묻으려고 그린 자리(`mem.pit`)는 파기 시작하면 주검의 `pit` 칸으로 옮겨 적힌다(doing.js:850)
- **마음이 `mem` 밖에 서른네 칸 더 있다**(2절의 「마음」). 솜씨 `sk`, 버릇 `habit`, 해 본 일 `tried`, 한 말 `told`, 이야기한 때 `met`, 약속 `vow`, 슬픔 `grief` 가 몸과 같은 객체에 있다. 이름이 같고 뜻이 다른 것: `me.tried`/`mem.tried`, `me.told`/`mem.told`, `W.hands`/`mem.hands`/`heaps[].hands`. `mem.told` 는 한 사전에 열쇠의 뜻이 둘이다. `me.g` 한 칸에 몸 넷과 마음 셋이 섞여 있다
- **부르는 동안만 켜는 깃발이 숨은 인자 노릇을 한다.** `W.quiet` · `W.skipUp` · `me.making` · `mind.js memo`. `quiet` 가 켜져 있으면 `fell` 이 본 사람의 기억도 안 바꾼다(rest.js:246)
- **`World` 의 값과 함수가 한 이름칸을 쓴다.** 없는 함수를 `?.()` 로 부르면 조용히 지나간다. `this.owner?.(…)`(heat.js:273)는 어디에도 없어 「번짐」 사건의 `own` 이 늘 null 이다. `me.run`(world.js:2887)과 `mem.dest`(talk.js:149)는 쓰는 데가 없는데 읽는다. 쓰기만 하는 칸은 2 · 3절의 「죽은 칸」에 모았다
- **사건 `d` 로 남의 몸이 샌다.** `emit` 이 부르는 `deltas(W, e)`(feel.js:15)가 받은 사람의 참 허기와 목마름으로 「얼마나 나아졌나」를 세어(`eased`, world.js:369) 사건에 적고, 본 사람은 그 `d` 를 기억에 받는다
