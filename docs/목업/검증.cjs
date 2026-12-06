/* 목업 수정 후 반드시 실행한다.  node 검증.js
   문법 검사만으로는 함수 유실을 잡지 못한다. 호출부만 남아도 문법은 정상이다. */
const fs = require('fs'), path = require('path');
/* 파일명에 날짜판이 붙는다(brikka-mockup_YYYYMMDD.html). 개발자에게 보낸 판은 그대로 두고, 가장 늦은 날짜판(작업용)만 검증한다 */
const files = fs.readdirSync(__dirname).filter(f => /^brikka-mockup_\d{8}\.html$/.test(f)).sort();
if (!files.length) { console.log('✗ 목업 파일(brikka-mockup_YYYYMMDD.html)이 없다'); process.exit(1); }
const file = path.join(__dirname, files[files.length - 1]);
console.log('검증 대상: ' + files[files.length - 1]);
const html = fs.readFileSync(file, 'utf8');

const m = html.match(/<script>([\s\S]*)<\/script>/);
if (!m) { console.log('✗ script 블록을 찾지 못했다'); process.exit(1); }
const src = m[1];
const bare = src.replace(/seedJuly\(\);paintOp\(\);paintFold\(\);render\(\);/, '');

const stub = `
const document={querySelector:()=>({innerHTML:'',style:{},classList:{toggle(){}},textContent:''}),
  querySelectorAll:()=>[],getElementById:()=>null,addEventListener(){}};
const window={scrollTo(){},addEventListener(){}};
const location={hash:''};
const addEventListener=()=>{};
const localStorage={getItem:()=>null,setItem(){}};
`;

let fail = 0;

/* ① 전체 실행 — 미정의 함수를 잡는다 */
try { new Function(stub + src)(); console.log('① 전체 실행 (미정의 함수 탐지)   OK'); }
catch (e) { console.log('① ✗ ' + e.message); process.exit(1); }

/* ② 화면·탭·패널 렌더 */
const run = (label, code) => {
  try { new Function(stub + bare + ';' + code)(); }
  catch (e) { console.log('② ' + label + ' ✗ ' + e.message); fail = 1; }
};
for (const c of ['elec', 'water', 'gas', 'parking'])
  run('PAY-10 ' + c, "pCode='" + c + "';PAY10()");
run('PAY-10 항목 없음', "Object.keys(BILL).forEach(k=>BILL[k].on=false);PAY10()");
run('PAY-10 패널', "DRAWER='additem';dPick=['fund'];drawerHTML()");
run('CTR-3 비정기 청구 패널', "extraOpen('b1본관B201호');extraSet('n','엘리베이터 사용료');extraSet('amt','110000');extraSet('memo','이사');extraSave();drawerHTML();tab3c='요약';CTR3('b1본관B201호')");
run('PAY-10 배율 0', "BILL.elec.adj['본관201호']={mul:0};pCode='elec';PAY10()");
run('건물 관리비 설정 패널', "openCS('elec');drawerHTML();openCS('rent');drawerHTML();openCS('parking');drawerHTML()");
run('PAY-10 7월 마감 회차', "f10ym='2026-07';PAY10()");
for (const c of ['elec','water','fund','tv','parking']) run('PAY-10 6월 ' + c, "f10ym='2026-06';pCode='" + c + "';PAY10()");
run('PAY-13 6월', "RC.f.ym='2026-06';PAY13()");
run('PAY-6 6월', "RC.f.ym='2026-06';g6All=true;PAY6()");
run('PAY-10 6월 · 마감 취소 후', "delete MC.b1['2026-06'];f10ym='2026-06';PAY10()");
run('PAY-1 7월 마감 회차', "f1.ym='2026-07';PAY1()");
run('PAY-1 6월 마감 취소 후 · 다른 건물', "delete MC.b1['2026-06'];f1.ym='2026-06';PAY1();f1.b='b2';PAY1()");
run('PAY-13 7월 잠금', "seedJuly();RC.f.ym='2026-07';PAY13()");
run('CTR-2 자료', "nc=null;CTR2();upOpen('b1',true);Object.assign(up.files[0],{t:'임대차계약서.pdf',sz:'1 MB',ttl:'임대차계약서',c:'계약서'});upHTML();upSave();CTR2()");
run('CTR-3 청구 추가 · 청구 감액 패널', "seedJuly();fixOpen('b1본관101호','add');drawerHTML();fixOpen('b1본관101호','cut');drawerHTML();fxSet('item','수도요금');fxSet('amt','10000');drawerHTML()");
run('PAY-1 발행 · 취소 패널 · 메일', "f1.b='b2';PAY1();issue1(['b2본관501호']);PAY1();cancelOpen('b2본관501호');cancelHTML();cx1.why='약정 오기';cancelOK();mail1=false;PAY1()");
run('CTR-2 변경 일정', "nc=null;CTR2();nc.adj.push({d:'2028-11-01',rent:'3465000',mgmt:''});CTR2()");
run('PRO-1', 'PRO1()');
run('CTR-2 빈 화면', "nc=null;CTR2()");
run('CTR-2 입력 · 조회 · 토글', "nc=null;CTR2();ncSet('no','본관302호');ncSet('start','2026-09-01');nc.biz='211-86-40519';ncLookup();ncSet('diff',true);ncSet('proxy',true);ncSet('agent',true);ncSet('late',true);nc.adj.push({d:'',t:'임대료',amt:''});CTR2()");
run('CTR-2 렌트프리', "nc=null;CTR2();ncSet('start','2026-11-01');ncSet('rf','있음');CTR2();ncSet('rfD','30');CTR2();ncSet('rfEnd','2026-10-01');ncSet('rfMgmt',true);CTR2();ncSet('rf','없음');ncSet('late',true);ncSet('lateD','2026-10-01');CTR2()");
run('CTR-2 다른 건물', "nc=null;CTR2();ncSet('b','b2');CTR2()");
run('PRO-1 필터', "f1p={q:'',b:'b1',vac:'0'};PRO1()");
for (const t of ['요약', '유닛', '자료', '청구항목'])
  run('PRO-3 ' + t, "tab3='" + t + "';PRO3('b1')");
run('PRO-3 유닛 · 다음 계약', "CTRS.push({b:'b1',no:'본관302호',key:'b1본관302호@2026-11-01',ten:'(주)새임차',st:'준비중',base:'2026-11-01',it:[['임대료',3000000]]});tab3='유닛';PRO3('b1')");
{ const U = new Function(stub + bare + '; return BUILDINGS[0].units;')();
  const fl = n => (U.find(u => u.no === n) || {}).fl;
  if (!(U.length === 14 && fl('본관B101호') === -1 && fl('본관B201호') === -2 && fl('본관301호') === 3 && fl('별관401호') === 4)) { console.log('② 유닛 층 계산 ✗'); fail = 1; } }
for (const b of ['b2']) run('PRO-3 ' + b, "tab3='요약';PRO3('" + b + "')");
/* 뉴진스하우스 원장 — 중계기 3곳 선납 과납이 매달 청구를 채움 · 하니커피 6월분 2일 늦음 → 7월분 연체료 · 세움파트너스 6월분 890,000 부족 → 7월 입금이 이월 미납액부터 채워 7월분 부분납 · 나머지 완납 */
{ const NL = new Function(stub + bare + '; seedJuly(); return {ledgerOf,ctrPay,dueOf,BILLS,CREDITS,f2,PAY2,rcOpenB,RC,PAY13,BANKS_BY};')();
  const st = (no, ym) => NL.ctrPay('b2' + no, ym).st, bal = no => NL.ledgerOf('b2' + no).bal.매출채권;
  const rp = ['본관801호', '본관802호', '본관803호'];
  const pre = rp.every(no => bal(no) < 0 && st(no, '2026-07') === '완납') && NL.CREDITS.filter(x => x.k.startsWith('b2')).length === 6;
  const fee = NL.BILLS.some(i => i.k === 'b2본관101호' && i.ym === '2026-07' && i.fee && i.amt > 0);
  const seum = st('본관501호', '2026-06') === '미납' && st('본관501호', '2026-07') === '부분납' && bal('본관501호') === 890000;
  const rest = ['본관B101호', '본관101호', '본관201호', '본관301호', '본관401호', '본관601호'].every(no => bal(no) === 0 && st(no, '2026-07') === '완납')
    && st('본관701호', '2026-07') === '납부전' && NL.rcOpenB('b2') === 2;
  NL.f2.b = 'b2'; const p2 = /세움파트너스/.test(NL.PAY2());
  NL.RC.f.b = 'b2'; NL.RC.f.ym = '2026-08'; const p13 = NL.PAY13(), q13 = /김하늘/.test(p13) && !/미래상사/.test(p13);
  NL.RC.f.ym = '2026-06'; const j13 = /케이티/.test(NL.PAY13()) && NL.BANKS_BY.b2['2026-06'].dep.length === 3;
  const ok = pre && fee && seum && rest && p2 && q13 && j13; if (!ok) { fail = 1; console.log({pre, fee, seum, rest, p2, q13, j13}); }
  console.log('② 뉴진스하우스 원장 — 중계기 선납 · 하니커피 연체료 · 세움파트너스 부족분 · 쿠키랩 개인 이름 입금 2건 대기 · 입금 매칭 건물 전환 · 나머지 완납  ' + (ok ? 'OK' : '✗')); }
/* 선납 계약 발행 — 8월 청구서를 발행하면 남은 선납(과납)이 바로 채우고, 취소하면 과납으로 되돌린다(전월 과납액 배분은 입금이 아니라 취소를 막지 않는다) */
{ const PP = new Function(stub + bare + '; seedJuly(); return {issue1,cancelOpen,cancelOK,ledgerOf,ctrPay,CTRS,cancelBlock,f1,get cx1(){return cx1;}};')();
  const k = 'b2본관801호', b0 = PP.ledgerOf(k).bal.매출채권; PP.f1.b = 'b2'; PP.issue1([k]);
  const p8 = PP.ctrPay(k, '2026-08'), b1 = PP.ledgerOf(k).bal.매출채권, nb = !PP.cancelBlock(PP.CTRS.find(c => c.b === 'b2' && c.no === '본관801호'), '2026-08');
  PP.cancelOpen(k); PP.cx1.why = '시험'; PP.cancelOK(); const b2 = PP.ledgerOf(k).bal.매출채권;
  const ok = p8.st === '완납' && p8.credit > 0 && b1 === b0 + p8.bill && nb && b2 === b0; if (!ok) fail = 1;
  console.log('② 선납 계약 발행 — 선납에서 바로 채움 · 취소하면 되돌림  ' + (ok ? 'OK' : '✗')); }
/* 월 마감 보고서 — 이메일이 있는 임대인에게만 · 없는 임대인은 패널에 이름 · 아무도 없으면 보내기 잠김 (확인요청_261127 답변 질문 11) */
{ const RM = new Function(stub + bare + '; seedJuly(); return {repMail,repPanels,rpOpen,OWN_MAIL,BUILDINGS,TODAY_S,frb,set DRAWER(v){DRAWER=v;}};')();
  const bd = RM.BUILDINGS.find(x => x.owners.length > 1) || RM.BUILDINGS[0], o0 = bd.owners[0].n, keep = {...RM.OWN_MAIL};
  RM.frb.b = bd.id; delete RM.OWN_MAIL[o0]; RM.rpOpen('2026-07'); const h1 = RM.repPanels(), m1 = RM.repMail(bd.id, '2026-07', RM.TODAY_S + ' 10:00', '슈퍼관리자');
  bd.owners.forEach(o => delete RM.OWN_MAIL[o.n]); const h2 = RM.repPanels(), m2 = RM.repMail(bd.id, '2026-07', RM.TODAY_S + ' 10:01', '슈퍼관리자');
  const ok = new RegExp('받지 못하는 임대인: ' + o0).test(h1) && (bd.owners.length > 1 ? m1 && m1.to.every(x => x.mail) && m1.to.length === bd.owners.length - 1 : m1 === null)
    && m2 === null && /disabled title="이메일이 있는 임대인이 없습니다"/.test(h2); Object.assign(RM.OWN_MAIL, keep); if (!ok) fail = 1;
  console.log('② 월 마감 보고서 받는 사람 — 이메일 있는 임대인만 · 없는 임대인 이름 · 아무도 없으면 잠김  ' + (ok ? 'OK' : '✗')); }
/* 같은 상호 — (주) · 주식회사 · 띄어쓰기를 빼고 비교 · 등록 때도 막음 · 옛 상호가 다른 임차인의 입금자명이면 상호만 바꾸고 별칭은 남기지 않음 (확인요청_261127 답변 질문 12) */
{ const SN = new Function(stub + bare + '; seedJuly(); return {sameTen,tenRename,normName,CTRS,RC,ncMissing,get nc(){return nc;},set nc(v){nc=v;},CTR2};')();
  const t = SN.CTRS.find(c => /\(주\)|㈜|주식회사/.test(c.ten)) || SN.CTRS[0], core = SN.normName(t.ten);
  const same = SN.sameTen('주식회사 ' + core) && SN.sameTen(core + ' (주)') && !SN.sameTen(core, t.ten);
  const other = SN.CTRS.find(c => c.ten !== t.ten).ten, old = t.ten; SN.RC.alias[old] = SN.normName(other);
  const kept = SN.tenRename(old, core + '컴퍼니') === false && SN.RC.alias[old] === SN.normName(other) && SN.CTRS.some(c => c.ten === core + '컴퍼니');
  SN.CTR2(); Object.assign(SN.nc, {ten: '(주) ' + SN.normName(other), biz: '999-99-99999', found: '신규'}); const reg = SN.ncMissing().includes('상호');
  const ok = same && kept && reg; if (!ok) fail = 1;
  console.log('② 같은 상호 — 표기가 달라도 같은 상호 · 등록 때도 막음 · 옛 상호가 다른 임차인 입금자명이면 별칭 안 남김  ' + (ok ? 'OK' : '✗')); }
/* 이달의 메모 — 보낸 달도 고칠 수 있고 건물 이력에 남는다 (확인요청_261127 답변 확인 2) */
{ const MM = new Function(stub + bare + '; seedJuly(); return {rpMemo,REP_MEMO,BLOG,frb};')();
  MM.frb.b = 'b1'; MM.frb.ym = '2026-07'; MM.rpMemo('엘리베이터 검사 8/21 → 8/28로 변경');
  const ok = MM.REP_MEMO['b1|2026-07'] === '엘리베이터 검사 8/21 → 8/28로 변경' && MM.BLOG.b1[0].what === '월 마감 보고서' && /메모 수정/.test(MM.BLOG.b1[0].det); if (!ok) fail = 1;
  console.log('② 이달의 메모 — 마감 · 보낸 뒤에도 고침 · 건물 이력에 남음  ' + (ok ? 'OK' : '✗')); }
/* 미납 안내는 청구서 메일 받는 담당자에게 · 웰컴 메시지는 대표 담당자에게 (확인요청_261127 답변 질문 9) */
{ const DM = new Function(stub + bare + '; seedJuly(); return {dueMailOne,pplOf,CTRS,ckey,TODAY_S};')();
  const c = DM.CTRS.find(x => x.st === '진행중'), L = DM.pplOf(c); L.forEach(x => x.bill = false); const acc = {n:'경리담당', t:'', tel:'', mail:'pay@x.kr', bill:true}; L.push(acc);
  const m = DM.dueMailOne(DM.ckey(c), DM.TODAY_S + ' 10:00', '슈퍼관리자'); acc.bill = false; const none = DM.dueMailOne(DM.ckey(c), DM.TODAY_S + ' 10:01', '슈퍼관리자');
  const ok = m && m.to.length === 1 && m.to[0].n === '경리담당' && none === null; if (!ok) fail = 1;
  console.log('② 미납 안내 받는 사람 — 청구서 메일 받는 담당자(경리담당) · 아무도 없으면 보내지 않음  ' + (ok ? 'OK' : '✗')); }
/* 청구서 취소로 돌아온 과납은 남은 미납을 바로 채운다(확인요청_261126 답변 질문 2) · 감액이 있는 청구서는 취소 불가(확인 2) */
{ const CX = new Function(stub + bare + '; seedJuly(); return {issue1,issueAdhoc,cancelOpen,cancelOK,cancelBlock,addCut,ledgerOf,overOf,paidNet,BILLS,CTRS,f1,TODAY_S,get cx1(){return cx1;}};')();
  const k = 'b2본관801호', c = CX.CTRS.find(x => x.b === 'b2' && x.no === '본관801호'); CX.f1.b = 'b2'; CX.issue1([k]);
  CX.issueAdhoc(k, '수선비', 50000, '세금계산서', '시험'); const ad = CX.BILLS[CX.BILLS.length - 1];
  const b0 = CX.ledgerOf(k).bal.매출채권, unpaid0 = CX.paidNet(ad.id) === 0;
  CX.cancelOpen(k); CX.cx1.why = '시험'; CX.cancelOK();
  const filled = CX.paidNet(ad.id) === 50000, bal = CX.ledgerOf(k).bal.매출채권;
  const CY = new Function(stub + bare + '; seedJuly(); return {issue1,cancelBlock,addCut,BILLS,CTRS,f1,TODAY_S};')();
  CY.f1.b = 'b2'; CY.issue1(['b2본관501호']); const c5 = CY.CTRS.find(x => x.b === 'b2' && x.no === '본관501호');
  const free = !CY.cancelBlock(c5, '2026-08'); const bl = CY.BILLS.find(i => i.k === 'b2본관501호' && i.ym === '2026-08');
  CY.addCut(bl.id, 10000, CY.TODAY_S, '시험'); const cutBlock = /감액부터/.test(CY.cancelBlock(c5, '2026-08'));
  const ok = unpaid0 && filled && bal < 0 && free && cutBlock; if (!ok) { fail = 1; console.log({unpaid0, filled, bal, b0, free, cutBlock}); }
  console.log('② 청구서 취소 — 돌아온 과납이 남은 미납(청구 추가 5만원)을 바로 채움 · 감액이 있으면 취소 불가  ' + (ok ? 'OK' : '✗')); }
/* 관리비 정산 건물 전환 — 뉴진스하우스는 자기 유닛 · 검침 · 배율로 계산한다. 옥상 중계기 3대(801~803호)는 전기 · 수도 모두 배율 기본값 1.0으로 다른 유닛과 똑같이 나눠 받는다 */
{ const NJ = new Function(stub + bare + '; return {calc,M,withB,PAY10,ISSUE,f1,BUILDINGS,ROOF,set f10b(v){f10b=v;}};')();
  NJ.f10b = 'b2'; const h2 = NJ.PAY10(); NJ.f10b = 'b1'; const h1 = NJ.PAY10();
  const E = NJ.withB('b2', () => NJ.calc(NJ.M('elec'))), Wt = NJ.withB('b2', () => NJ.calc(NJ.M('water')));
  const rp = ['본관801호', '본관802호', '본관803호'], ru = no => E.rows.find(r => r.no === no);
  const roof = NJ.BUILDINGS.find(b => b.id === 'b2').units.filter(u => u.fl === NJ.ROOF).map(u => u.no).join();
  NJ.f1.b = 'b2'; const kt = NJ.ISSUE().find(c => c.no === '본관801호');
  const ok = /본관803호/.test(h2) && !/카리나/.test(h2.replace(/<select[\s\S]*?<\/select>/g, '')) && /본관801호/.test(h1) && !/803호/.test(h1)
    && rp.every(n => ru(n).mul === 1 && ru(n).use > 0 && ru(n).common > 0) && E.diff === 0
    && rp.every(n => { const w = Wt.rows.find(r => r.no === n); return w.mul === 1 && w.amt > 0; }) && Wt.diff === 0 && roof === '본관801호,본관802호,본관803호'
    && kt && kt.lines.some(l => l.n === '전기요금' && l.amt > 0) && kt.lines.some(l => l.n === '수도요금' && l.amt > 0);
  if (!ok) fail = 1;
  console.log('② 관리비 정산 건물 전환 · 뉴진스하우스 옥상 중계기 3대(전기 · 수도 배율 1.0)  ' + (ok ? 'OK' : '✗')); }
/* 계산 오류 2건 고침 — ① 사용량이 없는 항목(정화조청소비)은 임대면적으로 나눈다(한 유닛에 몰리지 않음) ② 6월 주차비 부가세는 6월 금액의 10%(17,100), 6월 입금도 그 청구에 맞춤 */
{ const FX = new Function(stub + bare + '; seedJuly(); return {BILL,BILL_M,calc,M,ctrPay};')();
  FX.BILL.septic.on = true; FX.BILL.septic.supply = 550000; FX.BILL.septic.vat = 0; const R = FX.calc(FX.M('septic'));
  const area = R.diff === 0 && R.rows.filter(r => r.amt > 0).length === 14 && Math.max(...R.rows.map(r => r.amt)) < 60000;
  const vat = FX.BILL_M['2026-06'].parking.vat === 17100 && FX.BILL_M['2026-07'].parking.vat === 22100
    && ['b1본관801호', 'b1본관401호', 'b1본관701호'].every(k => ['2026-06', '2026-07'].every(m => { const p = FX.ctrPay(k, m); return p.st === '완납' && p.paid === p.bill; }))
    && FX.ctrPay('b1본관801호', '2026-06').bill === 13702266 && FX.ctrPay('b1본관401호', '2026-06').bill === 16519322;
  const ok = area && vat; if (!ok) fail = 1;
  console.log('② 계산 오류 고침 — 정화조청소비 550,000원을 14개 유닛에 임대면적으로(차액 0) · 6월 주차비 부가세 17,100 · 6월 아이씨비 · 케이큐 청구와 입금이 맞음(완납)  ' + (ok ? 'OK' : '✗ ' + JSON.stringify({area, vat}))); }
/* 월 마감 보고서(REP-1) — 건물 상세 › 보고서 탭: 달 목록 → 줄을 누르면 패널(보고서 · 메모 · PDF · 메일 보내기) · 건물 × 한 달 · 마감한 달만 보냄 → 명세변경_261126 42 */
{ const RP = new Function(stub + bare + '; seedJuly(); const tabH=b=>{tab3=\'보고서\';return PRO3(b);}; f12=\'2026-07\'; MORE.length=0; PAY12(); const sc=MORE.flat().filter(i=>i.t===\'월 마감 보고서\'); return {MORE,tabH,rpOpen,rpMemo,repPanels,repData,repSend,mailRows,mcChecks,REPS,MENU,sc,set frb(v){frb=v;}};')();
  const list = RP.tabH('b1'); const lst = /<th>청구년월<\/th>/.test(list) && /<th>마감<\/th>/.test(list) && />발송 일자<\/th>/.test(list) && !/<th>(이달의 메모|임대인에게)<\/th>|보내기 전/.test(list) && /<th class="c">더보기<\/th>/.test(list) && /rpOpen\('2026-07'\)/.test(list) && /rpOpen\('2026-08'\)/.test(list) && !/월 마감 보고서<\/div>/.test(list) && !/마감<\/span> <span/.test(list) && /08-06/.test(list);
  RP.rpOpen('2026-07'); const h7 = RP.repPanels(), D7 = RP.repData('b1', '2026-07');
  const doc = /카리나빌딩 월 마감 보고서<\/div>/.test(h7) && /이달의 메모/.test(h7) && /기준일 2026-08-05 \(월 마감일\)/.test(h7) && ['1. 임대 현황','2. 수입 현황','3. 미납 · 연체','4. 보증금','5. 계약 현황','6. 임차인 명세','7. 관리비 정산 요약'].every(t => h7.includes(t))
    && D7.DUE.length === 1 && /비씨에이전시/.test(D7.DUE[0].c.ten) && D7.IN.find(x => x.n === '임대료').bill > 0 && !/엑셀/.test(h7) && /다시 보내기/.test(h7) && />내려받기</.test(h7);
  RP.tabH('b2'); RP.rpOpen('2026-07'); const h2 = RP.repPanels(); const lock = /마감 전입니다/.test(h2) && /disabled title="마감한 달만[^>]*>메일 보내기</.test(h2) && !/다시 보내기/.test(h2) && !RP.repData('b2','2026-07').DUE.some(x => /쿠키랩/.test(x.c.ten));
  RP.rpMemo('9월 소방점검 예정'); const memo = /9월 소방점검 예정/.test(RP.repPanels());
  const n0 = RP.mailRows().length; RP.tabH('b1'); RP.rpOpen('2026-07'); RP.repSend(); const m = RP.mailRows().at(-1);
  const send = RP.mailRows().length === n0 + 1 && m.kind === '월 마감 보고서' && m.to.length === 2 && RP.REPS.b1['2026-07'] === '08-10';
  const noChk = !RP.mcChecks('b1', '2026-07').some(x => /월 마감 보고서/.test(x.t));
  RP.MORE.length = 0; RP.tabH('b1'); const dl = RP.MORE.flat().filter(i => i.t === '내려받기').length === 3;
  const tab = dl && !JSON.stringify(RP.MENU).includes('rep-1') && RP.sc.length === 2 && RP.sc.filter(i => !i.off).length === 1 && /rpOpen\('2026-07'\)/.test(RP.sc[0].go);
  const ok = lst && doc && lock && memo && send && noChk && tab; if (!ok) fail = 1;
  console.log('② 월 마감 보고서 — 건물 상세 › 보고서 탭은 달 목록(청구년월 · 마감 · 청구 · 수납 · 미납 · 발송 일자 · 더보기) · 줄을 누르면 패널(카리나 7월: 마감일 기준 · 7개 항목 · 메모 · PDF만) · 마감 전(뉴진스 7월)은 보내기 막힘 · 납부 전은 미납 아님 · 메모 쓰기 · 보내면 임대인 2명에게 한 통 · 메뉴 없음 · 청구 현황 ⋮는 그 달 패널로  ' + (ok ? 'OK' : '✗ ' + JSON.stringify({lst, doc, lock, memo, send, noChk, tab}))); }
/* 연락처 — 임차인 · 임대인 · 중개사 한 목록 · 줄을 누르면 오른쪽 패널(셋 모두 같은 틀) · 임차인 · 임대인은 패널에서 고침 · 중개사는 고치지 않음 */
{ const TN = new Function(stub + bare + '; seedJuly(); return {CONTACTS,cnOpen,cnEdit,cnSave,cnHTML,OWN_MAIL,tenAliases,ttaxOf,RC,fct,MENU,CTRS,CLOG,get cv(){return cv;}};')();
  const cnt = k => { TN.fct.kind = k; const n = (TN.CONTACTS().match(/class="mrow"/g) || []).length; TN.fct.kind = ''; return n; };
  const nT = cnt('임차인'), nO = cnt('임대인'), nA = cnt('중개사'), nAll = cnt('');
  const h = TN.CONTACTS(); TN.fct.kind = '임대인'; const hO = TN.CONTACTS(); TN.fct.kind = '임차인'; const hT = TN.CONTACTS(); TN.fct.kind = ''; const list = nT === 22 && nO === 4 && nA >= 6 && nAll === Math.min(25, nT + nO + nA) && (nT + nO + nA <= 25 || /class="pgr"/.test(TN.CONTACTS())) && /본관801호 · 본관701호/.test(h) && /카리나빌딩 60%/.test(hO) && /\(종료\) 뉴진스 본관601호/.test(hT)
    && TN.MENU.some(m => m.id === 'contacts') && !JSON.stringify(TN.MENU).includes('user-8') && /cnOpen\('임대인'/.test(hO) && (TN.fct.kind = '중개사', /cnOpen\('중개사'/.test(TN.CONTACTS())) && (TN.fct.kind = '', true);
  TN.fct.q = 'ICB'; const byAlias = (TN.CONTACTS().match(/class="mrow"/g) || []).length === 1; TN.fct.q = ''; TN.fct.b = 'b2'; const byB = !/카리나\|/.test(TN.CONTACTS()) && /뉴진스하우스/.test(TN.CONTACTS()); TN.fct.b = '';
  TN.cnOpen('임차인', encodeURIComponent('(주)아이씨비')); const p1 = TN.cnHTML();
  const ten = /width:520px/.test(p1) && /대표 담당자/.test(p1) && /ICB/.test(p1) && /tax@icb\.co\.kr/.test(p1) && /178,000,000원/.test(p1) && /계약 내역/.test(p1) && />수정</.test(p1);
  TN.cnEdit(); TN.cv.f.al.push('아이씨비 주식회사'); TN.cv.f.sub = '12'; const bad = /종사업장번호는 숫자 4자리/.test(TN.cnHTML()); TN.cnSave(); const blocked = TN.cv.edit;
  TN.cv.f.sub = '0001'; TN.cnSave(); const ted = bad && blocked && !TN.cv.edit && !!TN.RC.alias['아이씨비 주식회사'] && TN.ttaxOf('(주)아이씨비').sub === '0001';
  TN.cnOpen('임대인', '105-81-42117'); const p2 = TN.cnHTML(); const own = /karina@owner-sample\.kr/.test(p2) && /월 마감 보고서 받는 곳/.test(p2) && /60%/.test(p2) && /위탁운영계약/.test(p2) && !/수수료율/.test(p2);
  TN.cnEdit(); TN.cv.f.mail = 'karina2@owner-sample.kr'; TN.cnSave(); const oed = TN.OWN_MAIL['카리나'] === 'karina2@owner-sample.kr';
  TN.cnOpen('중개사', '11440-2019-00123'); const p3 = TN.cnHTML(); const ag = /마포센트럴공인중개사사무소/.test(p3) && /중개 내역/.test(p3) && !/>수정</.test(p3);
  TN.cnOpen('임차인', encodeURIComponent('(주)비씨에이전시')); TN.cnEdit(); TN.cv.f.name = '(유)유니버셜대부'; TN.cnSave(); const dupBlk = TN.cv.edit;
  TN.cv.f.name = '(주)비씨에이전시코리아'; TN.cnSave(); const rn = dupBlk && TN.CTRS.some(c => c.ten === '(주)비씨에이전시코리아') && !TN.CTRS.some(c => c.ten === '(주)비씨에이전시') && TN.tenAliases('(주)비씨에이전시코리아').includes('(주)비씨에이전시') && TN.ttaxOf('(주)비씨에이전시코리아').mail[0] === 'account@bcagency.kr' && /상호 변경/.test(((TN.CLOG['b1별관301호'] || [])[0] || {}).sum || '');
  const ok = list && byAlias && byB && ten && ted && own && oed && ag && rn; if (!ok) fail = 1;
  console.log('② 연락처 — 한 목록(임차인 22 · 임대인 4 · 중개사) · 구분 · 건물 필터 · 별칭 검색 · 줄을 누르면 오른쪽 패널(같은 틀) · 임차인(담당자 · 돈 · 별칭 · 세금계산서 · 계약) · 임대인(이메일 = 보고서 받는 곳 · 보유 건물) 패널에서 수정 · 상호 바꾸기(같은 상호 막힘 · 계약 모두 · 옛 상호는 별칭 · 이력) · 중개사는 수정 없음  ' + (ok ? 'OK' : '✗ ' + JSON.stringify({list, byAlias, byB, ten, ted, own, oed, ag, rn}))); }
/* 변경 이력(REC-1) — 모든 건물 · 연락처 수정(대상 종류 임차인 · 임대인)도 남음 · 필터(건물 · 대상 종류 · 변경 유형 · 처리자 · 기간 달력) · 검색 · 줄을 누르면 상세 패널 */
{ const RC1 = new Function(stub + bare + '; seedJuly(); return {REC1,HROWS,frc,cnOpen,cnEdit,cnSave,hdOpen,hdHTML,p3Open,p3Set,histAll,get cv(){return cv;}};')();
  const h0 = RC1.REC1(), n0 = RC1.HROWS.rec.length;
  const base = /변경 이력/.test(h0) && n0 > 50 && /전체 담당자/.test(h0) && /전체 대상 종류/.test(h0) && /전체 기간/.test(h0) && RC1.HROWS.rec.some(r => r.kind === '월 마감');
  RC1.cnOpen('임차인', encodeURIComponent('(주)아이씨비')); RC1.cnEdit(); RC1.cv.f.ceo = '정하늘2'; RC1.cnSave();
  RC1.cnOpen('임대인', '105-81-42117'); RC1.cnEdit(); RC1.cv.f.tel = '010-1111-2222'; RC1.cnSave();
  RC1.frc.kind = '임차인'; RC1.REC1(); const t = RC1.HROWS.rec[0]; RC1.frc.kind = '임대인'; RC1.REC1(); const o = RC1.HROWS.rec[0]; RC1.frc.kind = '';
  const log = t && t.name === '(주)아이씨비' && t.chg[0][0] === '대표자명' && t.chg[0][2] === '정하늘2' && o && o.name === '카리나' && o.chg[0][0] === '연락처';
  RC1.frc.b = 'b2'; RC1.REC1(); const onlyB2 = RC1.HROWS.rec.length > 0 && RC1.HROWS.rec.every(r => !/카리나빌딩/.test(r.name) && r.name !== '(주)아이씨비'); RC1.frc.b = '';
  RC1.p3Open('frc'); RC1.p3Set('2026-08-01', '2026-08-10'); RC1.REC1(); const per = RC1.HROWS.rec.length > 0 && RC1.HROWS.rec.every(r => r.at >= '2026-08-01') && /2026-08-01 ~ 2026-08-10/.test(RC1.REC1());
  RC1.hdOpen('rec', 0); const pnl = /이력 상세/.test(RC1.hdHTML());
  const ok = base && log && onlyB2 && per && pnl; if (!ok) fail = 1;
  console.log('② 변경 이력 — 모든 건물 이력 · 연락처 수정이 임차인 · 임대인 이력으로(바뀐 칸 전 · 후) · 건물 필터 · 기간 달력(원장과 같은 것) · 줄을 누르면 상세  ' + (ok ? 'OK' : '✗ ' + JSON.stringify({base, log, onlyB2, per, pnl}))); }
/* 자료 보관함(DOC-1) — 모든 건물 · 계약 문서 · 귀속 대상 칸 · 필터(기간 달력 · 카테고리 · 귀속 대상 · 건물 · 업로드한 사람 · 파일 형식) · 체크해서 ZIP · 함께 삭제(사유) · 업로드는 건물을 고름 */
{ const DG = new Function(stub + bare + '; return {DOC1,fdg,docDelOpenG,docDel,docHTML,upOpen,upHTML,upMissing,BUILDINGS,get dc(){return dc;},get up(){return up;},set selG(v){selG=v;}};')();
  const h = DG.DOC1(), n = (h.match(/class="mrow/g) || []).length, tot = DG.BUILDINGS.reduce((a, b) => a + b.docs.length, 0);
  const list = n === Math.min(25, tot) && /계약 · /.test(h) && /건물 · 카리나빌딩/.test(h) && /전체 귀속 대상/.test(h) && h.indexOf('전체 기간') < h.indexOf('전체 카테고리') && /선택 내려받기/.test(h);
  DG.fdg.tk = '계약'; const nk = (DG.DOC1().match(/class="mrow/g) || []).length; DG.fdg.tk = ''; const byT = nk > 0 && nk < n;
  const b0 = DG.BUILDINGS[0].docs.length; DG.docDelOpenG([['b1', [0, 1]], ['b2', []]]); const ph = DG.docHTML(); DG.dc.why = '중복'; DG.docDel(); const del = /2건/.test(ph) && DG.BUILDINGS[0].docs.length === b0 - 2;
  DG.upOpen('b1'); DG.up.g = true; const uh = DG.upHTML(); const upl = /<option value="b2"/.test(uh);
  const ff = DG.up.files[0]; Object.assign(ff, {t:'자료.zip', sz:'1.0 MB', bytes:1e6, ttl:'자료', c:'건물서류'}); const zipBad = /올릴 수 없는 형식/.test(DG.upHTML()) && DG.upMissing().length > 0;
  Object.assign(ff, {t:'스캔.pdf', sz:'25.0 MB', bytes:25 * 1024 * 1024}); const bigBad = /20MB가 넘습니다/.test(DG.upHTML()) && DG.upMissing().length > 0;
  Object.assign(ff, {t:'스캔.hwp', sz:'2.0 MB', bytes:2e6}); const okUp = DG.upMissing().length === 0;
  const lim = zipBad && bigBad && okUp;
  const ok = list && byT && del && upl && lim; if (!ok) fail = 1;
  console.log('② 자료 보관함 — 모든 문서 한 목록(귀속 대상 · 크기) · 기간 먼저 · 귀속 대상 필터 · 체크 → ZIP · 함께 삭제(사유) · 업로드에서 건물 고름 · ZIP · 20MB 넘는 파일 막힘 · HWP 됨  ' + (ok ? 'OK' : '✗ ' + JSON.stringify({list, byT, del, upl, lim}))); }
/* 매칭 무효 — 입금 매칭 확정 카드의 버튼 · 마감한 달은 막힘 · 사유 없음 · 대기열로 돌아오고 미납액이 살아남 · 원장은 수납 취소 · 이력 · 배분 다시 하기 · 직접 입력 없음 → 명세변경_261126 45 */
{ const stub9 = stub.replace("const location={hash:''}", "const location={hash:'#/pay-13'}");
  const UM = new Function(stub9 + bare + '; seedJuly(); return {RC,useRC,PAY13,rcUnWhy,rcUnmatch,ledgerOf,ctrPay,rcIsOpen,CLOG,DASH1};')();
  UM.useRC('b1'); UM.RC.f.ym = '2026-07'; const d1 = UM.RC.P.dep.find(d => (UM.RC.dec[d.no] || {}).done); UM.RC.cur = d1.no; const h1 = UM.PAY13();
  const blk = /마감한 달/.test(UM.rcUnWhy(d1.no)) && /disabled title="입금일이 마감한 달/.test(h1) && !/거래내역 직접 입력|수정 · 취소/.test(h1);
  UM.RC.f.b = 'b2'; UM.useRC('b2'); UM.RC.f.ym = '2026-07';
  const d = UM.RC.P.dep.find(x => ((UM.RC.dec[x.no] || {}).done || {lines: []}).lines.length > 1), k = UM.RC.dec[d.no].done.lines[0].k, ym = UM.RC.dec[d.no].done.lines[0].ym;
  UM.RC.cur = d.no; const h2 = UM.PAY13(); const btn = new RegExp(`onclick="rcUnmatch\\(${d.no}\\)">매칭 무효`).test(h2) && UM.rcUnWhy(d.no) === '';
  UM.rcUnmatch(d.no); const un = UM.rcIsOpen(d) && UM.ctrPay(k, ym).due === d.amt && UM.ledgerOf(k).rows.some(x => x.type === '수납 취소') && /매칭 무효/.test((UM.CLOG[k] || [])[0].sum) && (UM.CLOG[k] || [])[0].why === '';
  const noManual = !/은행에서 확인되지 않은 직접 입력/.test(UM.DASH1());
  const ok = blk && btn && un && noManual; if (!ok) fail = 1;
  console.log('② 매칭 무효 — 입금 매칭 확정 카드 버튼 · 카리나 7월(마감)은 막힘 · 뉴진스 7월은 사유 없이 바로 대기열로 · 미납액 돌아옴 · 원장 수납 취소 · 이력(사유 없음) · 직접 입력 · 수정·취소 · 대시보드 직접 입력 항목 없음  ' + (ok ? 'OK' : '✗ ' + JSON.stringify({blk, btn, un, noManual}))); }
/* 대시보드 최근 변경 이력 = 변경 이력(REC-1)과 같은 칸 · 같은 순서 · 최근 10건 · 더보기(상세 · 삭제) */
{ const DR = new Function(stub + bare + '; seedJuly(); return {DASH1,REC1};')();
  const th = h => ((h.match(/<thead><tr><th>일시<\/th>[\s\S]*?<\/tr><\/thead>/) || [])[0] || ''), hd = DR.DASH1(), hr = DR.REC1();
  const sec = hd.slice(hd.indexOf('최근 변경 이력')), n = (sec.match(/onclick="hdOpen\('dash',\d+\)"/g) || []).length;
  const ok = th(sec) !== '' && th(sec) === th(hr) && n === 10 && (sec.match(/title="더보기"/g) || []).length === 10 && !/작업 이력/.test(hd); if (!ok) fail = 1;
  console.log('② 대시보드 최근 변경 이력 — 변경 이력과 같은 칸 · 순서 · 더보기 · 최근 10건  ' + (ok ? 'OK' : '✗ ' + JSON.stringify({same: th(sec) === th(hr), n}))); }
/* 보고서 탭 필터 — 기간(청구년월) · 발송 여부 · 건물 필터 없음 */
{ const RF2 = new Function(stub + bare + '; seedJuly(); return {PRO3,REPS,setFrf,MORE,MAIL_LOG,mailRows,set tab3(v){tab3=v;}};')();
  RF2.tab3 = '보고서'; const nr = h => (h.match(/<tr class="mrow" onclick="rpOpen/g) || []).length, h0 = RF2.PRO3('b1'), all = nr(h0);
  const sentN = Object.keys(RF2.REPS.b1 || {}).length; RF2.setFrf('sent', '보냄'); const hs = RF2.PRO3('b1'); RF2.setFrf('sent', '안 보냄'); const hn = RF2.PRO3('b1'); RF2.setFrf('sent', '');
  RF2.setFrf('from', '2026-07-01'); RF2.setFrf('to', '2026-07-31'); const h7 = RF2.PRO3('b1'); RF2.setFrf('from', ''); RF2.setFrf('to', '');
  const ok = /class="rcal"/.test(h0) && /전체 발송 여부/.test(h0) && !/전체 건물/.test(h0.split('<table')[0]) && nr(hs) === sentN && nr(hs) + nr(hn) === all && nr(h7) === 1 && /rpOpen\('2026-07'\)/.test(h7);
  RF2.MORE.length = 0; RF2.PRO3('b1'); const M = RF2.MORE.map(x => x.map(i => i.t + (i.off ? '×' : '')).join());
  const menu = M.includes('상세,다시 보내기,내려받기') && M.some(x => /^상세,메일 보내기(×)?,내려받기$/.test(x));
  const send = RF2.MORE.find(x => x[1].t === '메일 보내기' && !x[1].off), n0 = RF2.mailRows().length; if (send) new Function(send[1].go)(); 
  const ok2 = ok && menu;
  if (!ok2) fail = 1;
  console.log('② 보고서 탭 ⋮ — 상세 · 메일 보내기(보냈으면 다시 보내기 · 마감 전은 잠김) · 내려받기  ' + (menu ? 'OK' : '✗ ' + JSON.stringify(M)));
  if (!ok) fail = 1;
  console.log('② 보고서 탭 필터 — 기간 · 발송 여부(보냄 ' + sentN + ' · 안 보냄 ' + (all - sentN) + ') · 건물 필터 없음  ' + (ok ? 'OK' : '✗')); }
/* 발송 내역(NTF-6) — 보낸 그대로 남김 · 실패는 자동으로 다시 보내지 않음 · 다시 보내면 새 줄(원래 줄 그대로) · 보내는 화면(청구서 발행 · 미납 안내 · 명세서 · 웰컴)이 남김 → 명세변경_261126 38 */
{ const M = new Function(stub + bare + '; seedJuly(); return {mailRows,NTF6,mvOpen,mvHTML,mailResend,dashItems,issueAsk,issueGo,dueMail,stOpen,stSend,CTRS,ckey,setFm,set f1b(v){f1.b=v;}};')();
  const R0 = M.mailRows(), n0 = R0.length, fl = R0.filter(m => m.st === '실패'), f = fl[0];
  const seed = n0 === 57 && fl.length === 1 && /토끼어패럴/.test(f.rel) && /sampel/.test(f.to[0].mail) && R0.filter(m => m.kind === '청구서').length === 46
    && !R0.some(m => /인증 코드|비밀번호 찾기/.test(m.kind)) && R0.some(m => m.kind === '계정 초대' && m.how === '자동') && R0.some(m => m.kind === '비밀번호 변경 알림');
  const h = M.NTF6(); const list = /발송 내역/.test(h) && !/다시 보내지 않은 실패/.test(h) && /<th>계약고유이름<\/th>/.test(h) && h.indexOf('전체 발송종류') < h.indexOf('전체 채널') && h.indexOf('전체 채널') < h.indexOf('전체 상태') && !/전체 발송방식/.test(h) && /전체 기간/.test(h) && h.indexOf('전체 기간') < h.indexOf('전체 발송종류') && !/class="fq"/.test(h);
  M.mvOpen(f.id, 1); const ph = M.mvHTML(); M.mailResend(); const R1 = M.mailRows(), nw = R1[R1.length - 1];
  const re = /보낸 때와 주소가 다릅니다/.test(ph) && /📎 청구서_2026-07_본관601호\.pdf/.test(ph) && R1.length === n0 + 1 && f.st === '실패' && f.re === nw.id && nw.of === f.id
    && nw.st === '성공' && /sample\.kr/.test(nw.to[0].mail) && !M.dashItems().find(x => x.k === 'mail').rows.length;
  M.f1b = 'b1'; const k = 'b1별관301호'; M.issueAsk([k]); M.issueGo(true); const n2 = M.mailRows().length, bm = M.mailRows().at(-1);
  M.issueAsk(['b1본관801호', 'b1본관701호']); M.issueGo(true); const n3 = M.mailRows().length, mg = M.mailRows().at(-1);
  M.dueMail([k]); const dm = M.mailRows().at(-1); M.stOpen(k); M.stSend(); const sm = M.mailRows().at(-1);
  const hooks = bm.kind === '청구서' && bm.ym === '2026-08' && bm.ks[0] === k && n3 === n2 + 1 && mg.ks.length === 2
    && dm.kind === '미납 안내' && sm.kind === '원장 명세서';
  const ok = seed && list && re && hooks; if (!ok) fail = 1;
  console.log('② 발송 내역 — 6 · 7월 청구서 46통(한 장으로 받기 한 통, 토끼어패럴 7월분 실패 1건) · 다시 보내면 새 줄(지금 담당자 주소) · 원래 줄 그대로 · 대시보드에서 빠짐 · 발행 · 미납 안내 · 명세서가 남김  ' + (ok ? 'OK' : '✗ ' + JSON.stringify({seed, list, re, hooks}))); }
/* 대시보드(DASH-1) — 확인이 필요한 일: 건수가 0이면 숨김 · 건물을 고르면 그 건물만 · 처리하면 사라짐. 직원 알림은 이 화면 하나(종 모양 알림 없음) → 명세변경_261126 38 · 41 */
{ const D = new Function(stub + bare + '; seedJuly(); return {dashItems,DASH1,PROG,HROWS,akOpen,akOK,akHTML,ciOpen,ciHTML,CTRS,CTR3,setB:v=>{fdb=v},set tab3c(v){tab3c=v;}};')();
  const on = () => Object.fromEntries(D.dashItems().filter(x => x.rows.length).map(x => [x.k, x.rows]));
  const a = on(), h = D.DASH1();
  const all = ['settle', 'wait', 'term', 'adj', 'mail'].every(k => a[k]) && !a.mgmt && !a.issue && !a.fetch && !a.manual && !a.dep && !a.close

    && /쿠키랩/.test(a.term[0].n) && /아마데우스/.test(a.adj[0].n) && /김하늘/.test(a.wait.map(r => r.d).join()) && a.wait[0].n === '카리나빌딩';
  const view = !/확인이 필요한 일/.test(h) && ['청구', '입금', '계약', '메일'].every(t => h.includes('<div class="ct">' + t + '<')) && /카리나빌딩 <span class="dact">정산 확정/.test(h) && /최근 변경 이력/.test(h) && /공실률/.test(h) && /숨긴 항목: 발행하지 않은 청구서 · 은행 거래내역 수집 중단/.test(h) && D.HROWS.dash.length === 10;
  const slots = (h.match(/class="drow none"/g) || []).length === 12 - 6 && !/위탁운영계약/.test(h);
  D.setB('b2'); const b = on(); const hb = D.DASH1(); const one = !b.settle && !b.issue && !b.adj && b.wait.length === 1 && b.term && b.mail && /할 일이 없습니다/.test(hb) && (hb.match(/class="card dcard"/g) || []).length === 4;
  D.setB(''); const k6 = 'b1본관601호'; D.tab3c = '요약'; const c3 = D.CTR3(k6); D.ciOpen(k6, 'adjl'); const pl = D.ciHTML(); D.akOpen(k6, 0); const ph = D.akHTML(); D.akOK();
  const conf = /akOpen\('b1본관601호',0\)/.test(h) && /임대료 인상 예약/.test(c3) && /akOpen\('b1본관601호',0\)/.test(pl) && /\+ 인상 예약 추가/.test(pl) && /10,741,500원/.test(ph) && !on().adj && !!D.CTRS.find(c => c.no === '본관601호' && c.b === 'b1').adj[0].ok && /확인함/.test(D.CTR3(k6));
  D.setB(''); D.PROG.b1.settle = '확정'; const c = on(); const gone = !c.settle && !c.issue;
  const bell = !/toggleNoti|id="noti"/.test(html) && /location\.hash\|\|'#\/dash-1'/.test(html);
  const ok = all && view && slots && one && conf && gone && bell;
  if (!ok) fail = 1;
  console.log('② 대시보드 — 확인이 필요한 일 5개 항목(정산 미확정 · 처리하지 않은 입금 · 해지 처리 · 인상 예약 · 메일 실패) · 카드 4개(청구 · 입금 · 계약 · 메일) 늘 보임 · 카드마다 3칸 · 인상 예약은 확인하면 빠짐 · 위탁운영계약 없음 · 건물 필터 · 처리하면 사라짐 · 종 모양 알림 없음  ' + (ok ? 'OK' : '✗ ' + JSON.stringify({all, view, slots, one, conf, gone, bell}))); }
run('PRO-3 관리비 설정 패널 — 임대료 · 전기요금 같은 구성', "loadCS('rent');DRAWER='chargeset';const a=csHTML();loadCS('elec');const b=csHTML();if(!/근거 문서/.test(a)||!/배분 방식/.test(a)||!/disabled/.test(a))throw new Error('구성 다름')");
run('PAY-12', 'PAY12()');
run('PAY-14 수납 현황', "seedJuly();PAY14()");
run('PAY-1', 'PAY1()');
for (const f of ["f1.b='b2'", "f1.st='발행 대기'", "f1.st='발행 완료'"])
  run('PAY-1 필터 ' + f, "f1={b:'b1',st:''};" + f + ';PAY1()');
run('PAY-1 전체 펼침', "f1={b:'b1',st:''};g1All=true;PAY1()");
run('PAY-1 선택 발행', "f1={b:'b1',st:''};sel1['b1101호']=true;PAY1()");
run('미구현 화면', "TODO('pay-2')");
run('PAY-6', 'PAY6()');
run('PAY-6 전체 펼침', 'g6All=true;PAY6()');
run('PAY-13', 'PAY13()');
run('PAY-12 7월', "f12='2026-07';PAY12()");
run('PAY-2 펼침', "seedJuly();g2All=true;PAY2()");
run('PAY-12 월 마감 7월 (테온하우스 마감 대기)', "seedJuly();f12='2026-07';PAY12()");
run('보증금 상계 패널 청구 전 연체료 안내', "seedJuly();openOffset('b1별관301호');payHTML()");
for (const ym of ['2026-06','2026-07','2026-08'])
  run('PAY-12 월 마감 ' + ym, "seedJuly();f12='" + ym + "';PAY12()");
run('PAY-12 테온하우스 7월 마감 → 목록', "seedJuly();f12='2026-07';mc12('b2','close');mcApply();PAY12()");
run('PAY-12 마감 패널', "s11={b:'b2',ym:'2026-07'};mcOpen('close');mcHTML()");
run('PAY-12 마감 취소 패널', "mcOpen('undo');mcHTML()");
run('PAY-6 8월 (발행 전)', "RC.f.ym='2026-08';PAY6()");
run('PAY-13 7월 처리 완료', "seedJuly();PAY13()");
run('보증금 상계 패널', "openOffset('b1별관301호');payHTML()");
run('보증금 상계 패널 초과', "openOffset('b1별관301호');setPm('amt','99999999');payHTML()");
run('PAY-13 임차인 거르기 (입금 확인)', "seedJuly();RC.f.ten=normName('(주)비씨에이전시');PAY13()");
run('보증금 상계 패널 (진행중 · 미납 없음)', "openOffset('b1본관B201호');payHTML()");
run('PAY-2', 'PAY2()');
run('CTR-1', 'CTR1()');
for (const f of ["f1c.st=''", "f1c.b='b2'", "f1c.dd='90'", "f1c.dd='0'"]) run('CTR-1 필터 ' + f, "f1c={b:'',st:'진행중',dd:''};" + f + ';CTR1()');
run('CTR-3 요약', "tab3c='요약';CTR3('b1별관301호')");
run('CTR-3 청구·수납', "seedJuly();tab3c='청구·수납';g7={'2026-07':true,'2026-06':true};CTR3('b1별관301호')+CTR3('b1본관101호')+CTR3('b1본관B201호')+CTR3('b2본관501호')");
run('CTR-3 빈 탭', "tab3c='자료';CTR3('b1별관301호')");
run('CTR-3 요약 임대정보 · 인상 예약', "tab3c='요약';CTR3('b1별관301호')+CTR3('b1본관301호')");
run('CTR-3 계약 전환 메뉴', "CSW=true;tab3c='원장';CTR3('b1별관301호')");
run('CTR-3 청구항목 패널', "ciOpen('b1별관301호','rent');ci.its.임대료.amt='1';ciHTML();ciOpen('b1별관301호','adj');ciHTML();ciOpen('b1별관301호','rent');ciHTML();cx3Open('b1본관801호','ppl');cx3HTML();cx3Open('b1본관301호','ctr');cx3HTML()");
run('CTR-3 원장 비씨에이전시', "tab3c='원장';CTR3('b1별관301호')");
run('CTR-3 원장 전체 펼침', "tab3c='원장';g3All=true;CTR3('b1본관101호')");
run('CTR-3 원장 필터', "tab3c='원장';f3={from:'2026-06-01',to:'2026-07-31',tp:''};CTR3('b1본관302호');P3={from:'2026-06-01',to:'',ym:'2026-06'};CTR3('b1본관302호');p3Day('2026-07-15');p3HTML()");
run('CTR-3 없는 계약', "CTR3('b9없음')");
run('PAY-2 펼침 · 달별 미납 상세 패널', "seedJuly();g2All=true;PAY2();openDue('b1별관301호','2026-06');dueHTML();openDue('b1별관301호','2026-07');dueHTML();openDue('b1본관B201호','2026-06');dueHTML()");
run('PAY-2 종료 계약', "f2.cs='종료';PAY2()");
run('PAY-2 다른 건물', "f2.b='b2';PAY2()");
run('PAY-2 연체일수 필터', "seedJuly();f2.dd='30';PAY2();f2.dd='90';PAY2()");
run('PAY-6 7월', "RC.f.ym='2026-07';g6All=true;PAY6()");
run('PAY-13 임차인 선택', "RC.pre[8]='아마데우스';RC.cur=8;PAY13()");
run('PAY-13 미매칭', "RC.cur=5;PAY13()");
run('PAY-13 무시', "RC.dec[17]={ex:true};RC.cur=17;PAY13()");
run('PAY-13 전체 처리', "Object.assign(RC.alias,{'루비뮤직':'루비뮤직'});RC.cur=1;rcConfirm(1);RC.cur=1;PAY13();g6All=true;PAY6()");
run('PAY-13 다른 건물', "RC.f.b='b2';PAY13()");
for (const f of ["RC.f.st='완납'", "RC.f.st='부분납'", "RC.f.st='납부전'", "RC.f.b='b2'", "RC.f.ym='2026-07'"])
  run('PAY-6 필터 ' + f, "RC.f={b:'b1',ym:'2026-08',st:''};" + f + ';PAY6()');
if (!fail) console.log('② 전 화면 렌더                  OK');

/* ③ 계산 검산 — 4.1.2 */
const X = new Function(stub + bare + '; return {selItems,calc,billTotal,BILL,MASTER};')();
for (const it of X.selItems()) {
  const R = X.calc(it);
  const tot = R.rows.reduce((a, r) => a + r.tot, 0);
  /* 참조 항목(전력기금·TV수신료)은 자기 사용량이 없고 참조 대상의 검침값을 쓴다 */
  const own = X.BILL[it.code].use;
  const use = own == null ? R.totUse : own;
  const ratio = R.rows.reduce((a, r) => a + r.ratio, 0);
  const sumOK = Math.abs(tot - use) < 0.01;
  const ratOK = Math.abs(ratio - 1) < 0.0001;
  const amtOK = R.diff === 0;   /* 잔차를 최대 몫 유닛에 더하므로 언제나 0 — 4.1.8 */
  const nNeg = R.rows.filter(r => r.neg).length;
  const negOK = nNeg ? true : R.rows.every(r => r.use >= 0 && r.common >= -0.001 && r.amt >= 0);
  if (!sumOK || !ratOK || !amtOK || !negOK) fail = 1;
  console.log('③ ' + it.name.padEnd(7) +
    ' 총사용량 ' + tot.toFixed(1) + '/' + use + (own == null ? ' 참조' : sumOK ? ' ✓' : ' ✗') +
    '  배분비율 ' + ratio.toFixed(4) + (ratOK ? ' ✓' : ' ✗') +
    '  차액 ' + R.diff + (amtOK ? ' ✓' : ' ✗') +
    '  절사잔차 ' + (R.rem || 0) + '원' + (negOK ? '' : '   ✗ 음수 발생') +
    (nNeg ? '   ⚠ 검침 역전 ' + nNeg + '곳 — 확정 불가(경고 정상)' : ''));
}
/* ④ 조정 배율이 실제로 결과를 바꾸는가 — 변수 가림으로 무력화된 적이 있다 */
const Y = new Function(stub + bare + '; return {calc,ratios,BILL,M,isDirect,METER};')();
/* 검침 역전 유닛은 미입력으로 돌려 깨끗한 상태에서 본다 */
for (const [no, v] of Object.entries(Y.BILL.elec.read || {})) if (v[1] != null && v[1] < v[0]) v[1] = null;
const tgt = (Y.METER.elec || []).find(no => !Y.BILL.elec.adj[no]);   /* 배율을 지정하지 않은(1.0) 유닛 */
if (tgt) {
  /* 기준은 「전 유닛 배율 1.0일 때의 몫(기준 공용)」이다. 옥상 중계기처럼 배율 0인 유닛이 있으면 지금 몫은 기준 공용보다 크다 */
  const before = Y.calc(Y.M('elec'), true).rows.find(r => r.no === tgt);
  Y.BILL.elec.adj[tgt] = { mul: 2 };
  const after = Y.calc(Y.M('elec')).rows.find(r => r.no === tgt);
  /* 배율 N이면 그 유닛의 공용 사용량이 기준 공용의 정확히 N배여야 한다 — 4.1.2 */
  const exact = Math.abs(after.common - before.common * 2) < 0.05;
  const totalOK = Math.abs(Y.calc(Y.M('elec')).common -
    Y.calc(Y.M('elec'), true).common) < 0.01;
  const ok = after.mul === 2 && exact && totalOK;
  if (!ok) fail = 1;
  console.log('④ 조정 배율 ×2  ' + tgt + '  공용 ' + before.common.toFixed(1) +
    ' → ' + after.common.toFixed(1) + '  (기대 ' + (before.common * 2).toFixed(1) + ')' +
    (ok ? '  ✓ 총량 불변' : '  ✗'));
  delete Y.BILL.elec.adj[tgt];
}
/* ⑤ 검침값·계량기·계기배율의 유닛 번호가 실제 유닛과 맞는가 */
const Z = new Function(stub + bare + '; return {BILL,METER,CTMUL,UNITS,MASTER};')();
const names = new Set(Z.UNITS.map(u => u.no));
let orphan = [];
for (const m of Z.MASTER) {
  const b = Z.BILL[m.code] || {};
  for (const k of Object.keys(b.read || {})) if (!names.has(k)) orphan.push(m.name + '.검침:' + k);
  for (const k of (Z.METER[m.code] || [])) if (!names.has(k)) orphan.push(m.name + '.계량기:' + k);
  for (const k of Object.keys(Z.CTMUL[m.code] || {})) if (!names.has(k)) orphan.push(m.name + '.배율:' + k);
  for (const k of Object.keys(b.direct || {})) if (!names.has(k)) orphan.push(m.name + '.직접입력:' + k);
}
if (orphan.length) fail = 1;
console.log('⑤ 유닛 번호 정합성 ' + (orphan.length ? '✗ ' + orphan.join(', ') : 'OK'));
/* ⑤-2 예시 자료 정합성 — 유닛 임대면적 합계 = 건물 임대면적(명세변경 59) · 유닛 층은 그 동의 층수 안(58) · 유닛 동은 건물의 동 */
{ const D = new Function(stub + bare + '; return {BUILDINGS,unitDong,ROOF};')();
  const bad = [];
  for (const b of D.BUILDINGS) {
    const sum = Math.round(b.units.reduce((a, u) => a + (+u.area || 0), 0) * 100) / 100;
    if (Math.abs(sum - (+b.area || 0)) > 0.001) bad.push(`${b.name} 임대면적 ${b.area} ≠ 유닛 합계 ${sum}`);
    const ds = b.dong || [{n: '', up: b.up, down: b.down}];
    for (const u of b.units) {
      const dn = u.dong || D.unitDong(u) || '', g = ds.find(x => x.n === dn) || (ds.length === 1 ? ds[0] : null);
      if (!g) { bad.push(`${b.name} ${u.no} 동 「${dn}」 없음`); continue; }
      if (u.fl !== D.ROOF && (u.fl > 0 ? u.fl > g.up : -u.fl > g.down)) bad.push(`${b.name} ${u.no} ${u.fl}층은 ${g.n || '건물'} 층수 밖`);
    }
  }
  if (bad.length) fail = 1;
  console.log('⑤-2 예시 자료 정합성(면적 합계 · 층 · 동) ' + (bad.length ? '✗ ' + bad.join(', ') : 'OK'));
}
/* ⑥ 수납 기록 — 6월 처리 후 7월 거래내역(8월 실제 거래내역을 옮긴 예시)으로 매칭·배분·미납을 검산한다 → 4.3 · 4.6 */
const W = new Function(stub + bare + '; return {RC,ledgerOf,lateCalc,rcPreview,ctrPay,ctrDeps,rcRun,rcQueue,rcGuess,rcBiz,rcConfirm,rcIgnore,rcNext,rcOpenN,dueOf,normName,PAID,BILLS,openOffset,setPm,payPlan,payConfirm,feeUntil,FEE_CUT,TERMS,payHTML,get pm(){return pm;}};')();
const P6 = W.RC.P;
const r6 = [];
r6.push(['거래 56 · 입금 14 · 출금 42', P6.rows.length === 56 && P6.dep.length === 14 && P6.wd.length === 42]);
r6.push(['머리말 2행 건너뜀', P6.skip === 2]);
const first = W.rcRun();
const auto = P6.dep.filter(d => first[d.no].st === '자동').length;
r6.push(['6월에 등록한 입금자명으로 7월 입금 10건 자동 매칭 · 입금자명이 바뀐 아마데우스는 미매칭', auto === 10 && first[8].st === '미매칭']);
r6.push(['처음 입금한 이름이 상호와 같으면 미매칭이되 임차인을 미리 채움', first[12].st === '후보' && first[12].cand === '비씨에이전시']);
/* 배분 미리보기는 채우지 못하는 청구까지 보여야 한다 */
const pvB = W.rcPreview(P6.dep.find(d => d.no === 12), '비씨에이전시', W.rcBiz());
r6.push(['미리보기 — 비씨에이전시 6월은 마감(07-03)이라 미납액 한 줄 5,054,474 + 7월 7개 항목(연체료 29,911 포함) · 미납액부터 채우고 배분 후 미납 5,176,383',
  pvB.all.length === 8 && pvB.lines[0].n === '이월 미납액' && pvB.lines[0].due === 5054474 && pvB.all.reduce((a, l) => a + l.due - l.pay, 0) === 5176383]);
/* 입금 매칭 — 대기열 순서(입금일시 오름차순)대로 한 건씩 임차인을 고르고 확정한다 */
const PICK = {1:'루비뮤직', 2:'케이큐엔터테이먼트', 3:'케이더블유인터내셔널', 5:'아이씨비', 7:'에스씨케이컴퍼니',
  8:'아마데우스', 9:'고우컴퍼니', 10:'유니버셜대부', 12:'비씨에이전시', 24:'좋은생각사람들'};
const got = {};
for (const d of W.rcQueue()) {
  if ([17, 55].includes(d.no)) { W.rcIgnore(d.no); continue; }
  const g = W.rcGuess(d, W.rcBiz());
  if (g.st !== '자동') W.RC.pre[d.no] = PICK[d.no];
  W.rcConfirm(d.no);
  got[d.no] = W.RC.dec[d.no].done;
}
r6.push(['분리 입금 — 13,200,000은 임대료에(전월 과납액은 작은 항목부터 채웠다)', got[7].lines.length === 1 && got[7].lines[0].n === '임대료' && got[7].lines[0].pay === 13200000]);
r6.push(['분리 입금 — 나머지는 같은 계약에', got[6].was === '자동' && got[6].rest === 0 && got[6].lines.every(l => l.no === '본관101호')]);
r6.push(['입금자명 등록 후 같은 이름 입금 자동', got[4].was === '자동' || got[3].was === '자동']);
r6.push(['입금 1건 → 계약 2개 (ICB)', new Set(got[5].lines.map(l => l.no)).size === 2 && got[5].rest === 0]);
r6.push(['입금 1건 → 계약 2개 (좋은생각사람들)', new Set(got[24].lines.map(l => l.no)).size === 2 && got[24].rest === 0]);
r6.push(['임차인 입금 12건 전부 전액 배분', [1,2,3,4,5,6,7,8,9,10,12,24].every(n => got[n] && got[n].rest === 0)]);
r6.push(['대기 0건 — 모두 처리', W.rcNext() === null && W.rcOpenN() === 0]);
/* 계약별 납부상태 — 비씨에이전시 6월 부분납 · 7월 미납(마감 경과, 수납 0), 루비뮤직 6월 미납분 해소 → PAY-6 · 3.2 */
const st6 = (n, ym) => W.ctrPay('b1' + n, ym || '2026-07').st;
const c7B = W.ctrPay('b1본관B201호', '2026-07').carry;
r6.push(['수납 내역 — 비씨에이전시 6월 미납(마감 때 굳음) · 7월 미납',
  st6('별관301호', '2026-06') === '미납' && st6('별관301호') === '미납']);
r6.push(['수납 내역 — 나머지 12계약 7월 완납 · 루비뮤직 6월은 385,000 덜 내고 마감해 미납으로 굳고, 7월의 미납액 385,000은 7/31 입금으로 다 받음',
  ['본관801호','본관701호','본관601호','본관501호','본관401호','본관301호','본관302호','본관201호','본관101호','본관B201호','별관401호','별관201호'].every(n => st6(n) === '완납')
  && st6('본관B201호', '2026-06') === '미납' && c7B && c7B.amt === 385000 && c7B.due === 0]);
r6.push(['케이더블유인터 두 입금이 각 계약에 자기 몫만', W.ctrDeps('b1본관501호').length >= 1 && W.ctrDeps('b1별관201호').length >= 1]);
/* 연체료 구간 계산 — 비씨에이전시(연 12%) 6월분: 7/19(7월 청구서에 연체료를 넣어 정리) ~ 7/31 5,054,474원 → 7/31 입금 후 54,474원, 오늘 8/10까지 → 4.4 */
const L6 = W.lateCalc('b1별관301호', '2026-06'), LR = W.lateCalc('b1본관B201호', '2026-06');
r6.push(['연체료 구간 — 비씨에이전시 6월분 7/18 정리 뒤 21,602 + 179 = 21,781 · 7월 청구서에 7/1~7/18(18일) 연체료 29,911',
  L6.periods.length === 2 && L6.periods[0].from === '2026-07-18' && L6.periods[0].fee === 21602 && L6.periods[1].fee === 179 && L6.fee === 21781
  && W.BILLS.some(i => i.id === '2026-07|별관301호|연체료' && i.amt === 29911 && i.reg)]);
r6.push(['연체료 합계 — 비씨에이전시 6월분 21,781 + 7월분 16,740 = 38,521',
  W.lateCalc('b1별관301호', '2026-07').fee === 16740 && W.feeUntil('b1별관301호', '2026-08-10') === 38521]);
r6.push(['면제 없음 — 루비뮤직 6월분 385,000 × 8% · 7월 청구서에 18일(7/18까지) 1,518 · 6월 미납을 7/31에 다 냄 → 7/19~7/31 13일 1,096이 청구 전 연체료로 남음', LR.fee === 1096 && LR.periods.length === 1 && LR.periods[0].from === '2026-07-18' && LR.periods[0].to === '2026-07-31'
  && W.feeUntil('b1본관B201호', '2026-08-10') === 1096 && W.BILLS.some(i => i.id === '2026-07|본관B201호|연체료' && i.amt === 1518) && W.PAID['2026-07|본관B201호|연체료'] === 1518]);
/* 계약 원장 — 비씨에이전시: 매출채권 잔액 = 미납 5,176,383, 수납 줄은 7/31 입금에서 */
const LB = W.ledgerOf('b1별관301호');
r6.push(['원장 — 비씨에이전시 매출채권 잔액 5,176,383 · 청구 13줄(7월 청구서의 연체료 포함) · 수납은 7/31 입금',
  LB.bal.매출채권 === 5176383 && LB.rows.filter(r => r.type === '청구').length === 13 && LB.rows.some(r => r.type === '청구' && r.g === 'bill2026-07' && r.item === '26.07월분 연체료' && r.vat === 0) &&
  LB.rows.filter(r => r.type === '수납').every(r => r.date === '2026-07-31')]);
/* 원장 잔액 — 청구 전부 − 수납 전부 */
const left = k => W.ledgerOf(k).bal.매출채권;   /* 원장의 받을 돈 — 미납액에 들어간 돈까지 반영된다 */
const all12 = ['본관801호','본관701호','본관601호','본관501호','본관401호','본관301호','본관302호','본관201호','본관101호','본관B201호','별관401호','별관201호'];
r6.push(['미납 관리 — 비씨에이전시 5,176,383원만 남음 (루비뮤직 6월분 해소)', all12.every(n => left('b1' + n) === 0) && left('b1별관301호') === 5176383]);
r6.push(['PAY-1 8월 발행 화면의 미납 잔액 — 7월까지의 미납', W.dueOf('b1별관301호').amt === 5176383 && W.dueOf('b1별관301호').from === '2026-06']);
/* 보증금 상계 300만 — 입금 매칭을 다 끝낸 뒤 비씨에이전시 미납 일부를 보증금에서 뺀다(현금 · 카드 수납 처리는 없다 → 명세변경_261108 25) */
W.openOffset('b1별관301호'); W.setPm('amt', 3000000);
const pc = W.payPlan();
W.payConfirm();
const LC = W.ledgerOf('b1별관301호');
r6.push(['보증금 상계 300만 — 오래된 달부터 · 미납 2,176,383 · 원장 매출채권 잔액 일치 · 「보증금상계」 수납 기록',
  pc.lines[0].ym <= pc.lines[pc.lines.length - 1].ym && pc.rest === 0 && left('b1별관301호') === 2176383
  && LC.bal.매출채권 === 2176383 && LC.rows.some(r => r.type === '수납' && r.hand && r.src === '보증금상계')]);
const dep0 = LC.bal.임대보증금;
/* 보증금 상계 — 계약 중 언제든(슈퍼관리자). 보증금 ▾ 메뉴의 자기 패널에서 한다 */
W.openOffset('b1별관301호'); const offHtml = W.payHTML(), offPm = {...W.pm};
r6.push(['보증금 상계 패널 — 기본은 미납만 · 미납액 합계(청구서에 들어간 연체료 포함) → 청구 전 연체료는 안내(연체료 포함 안 고름) · 함께 정리 · 연체료 처리 없음 · 미납 내역 · 배분 미리보기 없음',
  offPm.amt === 2176383 && !/함께 정리/.test(offHtml) && !/전액 받기/.test(offHtml) && !/연체료 처리/.test(offHtml)
  && /미납액 합계/.test(offHtml) && /<span class="fk">연체료<i/.test(offHtml) && /오늘 기준/.test(offHtml) && !/청구 전/.test(offHtml) && /미납 내역/.test(offHtml)
  && !/배분 미리보기/.test(offHtml) && offHtml.indexOf('미납액 합계') < offHtml.indexOf('오늘 기준') && /26\.07월분/.test(offHtml)
  && /<div>청구년월<\/div><div class="n">미납액<\/div><div class="n">연체일수<\/div><div class="n">연체료<\/div>/.test(offHtml)
  && /<div>합계<\/div><div class="n"><b>2,176,383원<\/b><\/div><div><\/div><div class="n"><b>38,521원<\/b>/.test(offHtml)
  && !/상계 후 남는 보증금/.test(offHtml) && !/배분 우선순위대로/.test(offHtml) && !/언제 생겼는지/.test(offHtml)]);
r6.push(['보증금 상계 — 진행중 계약에서도 열림 · 경고 없음 · 제목 「보증금 상계」 · 상계 확정 · 결제수단 고르기 없음',
  !/setPm\('how'/.test(offHtml) && /<div class="t">보증금 상계<\/div>/.test(offHtml) && /상계 확정/.test(offHtml) && !/할 수 없습니다/.test(offHtml)]);
W.setPm('amt', 1000000); W.payConfirm();
/* 미정산 — 끝난 계약인데 원장 잔액이 남음. 종료된 리틀브릿지(보증금 남음)에 붙고, 필터로 모인다 */
{ const LT = new Function(stub + bare + '; seedJuly(); return {leftOf,leftTag,ctrRowsOf,CTRS};')();
  const ended = LT.CTRS.find(c => c.b === 'b2' && c.ten === '리틀브릿지'), on = LT.CTRS.find(c => c.st === '진행중');
  const rows = LT.ctrRowsOf({st: '미정산', dd: ''}, '');
  r6.push(['미정산 — 종료된 계약에 보증금이 남으면 표시 · 진행중 계약엔 없음 · 필터 「종료 · 미정산」은 끝난 계약만',
    !!LT.leftOf(ended) && /미정산/.test(LT.leftTag(ended)) && /보증금/.test(LT.leftTag(ended)) && !LT.leftOf(on)
    && rows.length > 0 && rows.every(x => x.c.st === '종료됨' || x.c.st === '파기됨')]); }
const LD = W.ledgerOf('b1별관301호');
r6.push(['보증금상계 100만 — 미납 1,176,383 · 보증금 잔액 100만 감소 · 보증금 상계 행',
  left('b1별관301호') === 1176383 && LD.bal.매출채권 === 1176383 && LD.bal.임대보증금 === dep0 - 1000000
  && LD.rows.some(r => r.type === '보증금 상계' && r.dec === 1000000)]);
/* 보증금 반환 — 계약 중에도 쓴다. 잔액보다 많이 · 사유 없이는 확정되지 않는다 */
{ const B = new Function(stub + bare + '; seedJuly(); return {ledgerOf,openDepRet,drSet,drConfirm,drHTML,TERMS,openDepIn,diSet,diConfirm,ledBtns,get dr(){return dr;},get di(){return di;}};')();
  const k = 'b1본관801호', bal0 = B.ledgerOf(k).bal.임대보증금;
  B.openDepRet(k); const amt0 = B.dr.amt; B.drSet('amt', bal0 + 1); B.dr.why = '보증금 더 받음'; B.drConfirm();
  const over = B.ledgerOf(k).bal.임대보증금 === bal0;
  B.openDepRet(k); B.drSet('amt', 9000000); B.drConfirm();
  const noWhy = B.ledgerOf(k).bal.임대보증금 === bal0;
  B.dr.why = '보증금 더 받음'; const html = B.drHTML(); B.drConfirm();
  const L = B.ledgerOf(k);
  B.TERMS[k] = {type: '만기 종료', out: '2026-08-10', why: '검증'}; B.openDepRet(k); const full = B.dr.amt === L.bal.임대보증금;
  B.openDepIn(k); const left0 = B.di.amt; B.diSet('amt', 2000000); B.diConfirm();
  const L2 = B.ledgerOf(k), btn = B.ledBtns('b1별관301호', B.ledgerOf('b1별관301호'));
  r6.push(['보증금 예치 — 원장 탭에서 200만 더 받음 · 원장 「보증금 예치」 · 버튼은 「청구 ▾」「수납 ▾」「보증금 ▾」 세 묶음',
    left0 === 9000000 && L2.bal.임대보증금 === L.bal.임대보증금 + 2000000 && L2.rows.some(r => r.type === '보증금 예치' && r.inc === 2000000)
    && /청구 ▾/.test(btn) && /수납 ▾/.test(btn) && /보증금 ▾/.test(btn) && !/청구 · 수납 ▾/.test(btn)]);
  r6.push(['보증금 반환 — 진행중 계약에서 900만 · 잔액 초과 · 사유 없음은 막힘 · 원장 「보증금 반환」 · 퇴거 계약은 잔액 전부가 기본값',
    amt0 === 0 && over && noWhy && L.bal.임대보증금 === bal0 - 9000000
    && L.rows.some(r => r.type === '보증금 반환' && r.dec === 9000000 && /보증금 더 받음/.test(r.why) && !/보증금 더 받음/.test(r.item)) && /반환할 금액/.test(html) && full]); }
W.openOffset('b1별관301호'); W.setPm('amt', 99999999); W.payConfirm();
r6.push(['미납보다 많이 상계하면 확정되지 않음', left('b1별관301호') === 1176383]);
/* 연체료 — 연체료 포함을 고르지 않은 수납 · 상계는 청구 전 연체료를 건드리지 않는다. 그대로 다음 청구서로 → 18-3 */
const fee0 = W.feeUntil('b1별관301호', '2026-08-10');
W.openOffset('b1별관301호'); const amtF = W.pm.amt; W.payConfirm();
const LF = W.ledgerOf('b1별관301호');
r6.push(['보증금 상계로 미납 전부 — 받을 금액 = 미납 1,176,383(연체료 포함 안 고름) · 받을 돈 0 · 연체료 청구 안 생김 · 청구 전 연체료 38,521는 그대로',
  amtF === 1176383 && left('b1별관301호') === 0 && LF.bal.매출채권 === 0 && !W.BILLS.some(i => i.fee && !i.reg)
  && fee0 === 38521 && W.feeUntil('b1별관301호', '2026-08-10') === 38521]);
/* 미납액 먼저 — 6월 미납이 있으면 7월 청구서와 같은 금액이 와도 6월부터 채운다 → 4.3.3 */
const V = new Function(stub + bare + '; return {rcPlan,BILLS};')();
{ const keep = V.BILLS.filter(i => !(i.k === 'b1본관302호' && i.ym !== '2026-07')); V.BILLS.length = 0; V.BILLS.push(...keep); }
V.BILLS.push({id:'2026-06|본관302호|고정관리비',ym:'2026-06',k:'b1본관302호',no:'본관302호',n:'고정관리비',pr:2,amt:1815000});
V.BILLS.push({id:'2026-06|본관302호|전기요금',ym:'2026-06',k:'b1본관302호',no:'본관302호',n:'전기요금',pr:4,amt:1865000});
const pv = V.rcPlan(13651511, ['b1본관302호'], {});
const jun = pv.lines.filter(l => l.ym === '2026-06').reduce((a, l) => a + l.pay, 0);
const jl = pv.lines.filter(l => l.ym === '2026-07');
r6.push(['미납액 먼저 — 6월 3,680,000 완납 · 7월 임대료 9,971,511 부분납',
  jun === 3680000 && jl.length === 1 && jl[0].n === '임대료' && jl[0].pay === 9971511 && jl[0].after === '부분납']);
/* 나눠 보낸 입금 — 백만 원 적게 보낸 뒤 나머지를 다음 날 같은 이름으로 보낸 경우 */
const S = new Function(stub + bare + '; return {RC,rcGuess,rcBiz,rcConfirm,ctrPay};')();
const s1 = {no:901,dt:'2026-07-31 12:34:01',kind:'PC뱅킹',name:'AMADEUS KO',amt:12694892,out:0};
const s2 = {no:902,dt:'2026-08-01 10:02:44',kind:'PC뱅킹',name:'AMADEUS KO',amt:1000000,out:0};
S.RC.P.dep = [s1, s2]; S.RC.pre[901] = '아마데우스'; S.rcConfirm(901);
const mid = S.ctrPay('b1본관601호', '2026-07');
const auto2 = S.rcGuess(s2, S.rcBiz()).st === '자동';
S.rcConfirm(902);
const end = S.ctrPay('b1본관601호', '2026-07');
r6.push(['나눠 보낸 입금 — 1차 후 100만 남음(7월 마감 뒤라 미납) → 2차(08-01, 마감 전) 자동 매칭 → 완납',
  mid.st === '미납' && mid.due === 1000000 && auto2 && end.st === '완납' && end.due === 0]);
/* 화면을 열 때의 상태 — 7월 입금은 월 마감(8/5) 전에 모두 처리됐다 */
const O = new Function(stub + bare + '; seedJuly(); return {rcOpenN,dueOf,ctrPay,BILLS};')();
r6.push(['첫 화면 — 7월 입금 대기 0건 · 비씨에이전시 미납 5,176,383 · 8월 청구 없음',
  O.rcOpenN() === 0 && O.dueOf('b1별관301호').amt === 5176383 && !O.BILLS.some(i => i.ym === '2026-08')]);
/* 월 마감 — 7월 카리나빌딩: 확인 항목 모두 통과 · 취소는 사유가 있어야 · 다시 마감 */
const M = new Function(stub + bare + '; seedJuly(); return {MC,MC_LOG,mcChecks,mcOpen,mcApply,get mcx(){return mcx;},s11};')();
const okAll = M.mcChecks('b1', '2026-07').every(x => x.ok);
M.mcOpen('undo'); M.mcApply(); const kept = !!M.MC.b1['2026-07'];
M.mcx.why = '수납 배분 재조정'; M.mcApply(); const undone = !M.MC.b1['2026-07'];
M.mcOpen('close'); M.mcApply();
r6.push(['월 마감 — 카리나빌딩 7월 확인 6항목 통과 · 사유 없으면 취소 안 됨 · 취소 후 다시 마감 · 이력 2줄',
  okAll && kept && undone && !!M.MC.b1['2026-07'] && M.MC_LOG['b1|2026-07'].length === 2]);
/* 보증금 상계 — 기본은 미납만. 연체료 포함을 고르지 않으면 청구 전 연체료는 안내만 하고 다음 청구서로 → 18-3 */
const H = new Function(stub + bare + '; seedJuly(); return {openOffset,setPm,payConfirm,payHTML,ledgerOf,feeUntil,BILLS,get pm(){return pm;},PAY2};')();
H.openOffset('b1본관B201호'); const ruby = H.pm.amt === 0 && /<span>1,096원<\/span>/.test(H.payHTML());
H.openOffset('b1별관301호'); const hh = H.payHTML();
const panel = H.pm.amt === 5176383 && !/함께 정리/.test(hh) && !/전액 받기/.test(hh) && !/연체료 처리/.test(hh) && /미납액 합계/.test(hh)
  && /<span>38,521원<\/span>/.test(hh) && /오늘 기준/.test(hh) && !/청구 전/.test(hh) && !/미납을 다 내면 면제/.test(hh)
  && /미납 내역/.test(hh) && /26\.06월분/.test(hh);
H.setPm('amt', 3000000); H.payConfirm();
const LH = H.ledgerOf('b1별관301호');
r6.push(['보증금 상계 — 기본은 미납만 · 함께 정리 · 연체료 처리 없음 · 미납액 합계 5,176,383 · 청구 전 연체료 38,521은 연체료 포함을 고르지 않으면 안내만 · 상계 300만 → 연체료 청구 안 생김 · 남은 받을 돈 2,176,383 · 루비뮤직은 받을 돈 0 · 청구 전 연체료 1,096만 안내',
  ruby && panel && !H.BILLS.some(i => i.fee && !i.reg) && LH.bal.매출채권 === 2176383 && H.feeUntil('b1별관301호', '2026-08-10') === 38521]);
r6.push(['면제가 없다 — 루비뮤직은 미납은 없지만 청구 전 연체료 1,096이 있어 미납 관리에 오름', /본관B201호/.test(H.PAY2())]);
/* 계약 등록 — 진행중 계약과 기간이 겹치면 막고, 끝난 다음 날부터는 등록된다 → CTR-2 */
const K = new Function(stub + bare + '; seedJuly(); return {CTR2,ncSet,ncSave,ncLookup,ncClash,CTRS,get nc(){return nc;},ctrEnd,ledgerOf};')();
K.CTR2(); K.ncSet('no', '본관302호'); K.ncSet('start', '2026-09-01');
const blk = K.ncClash() && K.ncClash().block;
K.nc.biz = '211-86-40519'; K.ncLookup(); K.nc.ceo = K.nc.ceo || '김비씨'; K.nc.addr = K.nc.addr || '서울 강남구'; K.nc.tm1 = K.nc.tm1 || 't@b.kr'; K.ncSet('dep', '0'); K.nc.pn = '담당'; K.ncSet('pmail', 'a@b.kr'); K.ncSet('rbank', '국민은행'); K.ncSet('racct', '123-45'); K.ncSet('rname', '비씨'); K.ncSet('rent', '3300000'); K.ncSet('mgmt', '550000');
const n0 = K.CTRS.length; K.ncSave(false); const kept2 = K.CTRS.length === n0;
K.ncSet('start', '2026-11-01'); const endAuto = K.nc.end === '2028-10-31';
const needRf = K.nc.rf === '있음' && !/전기·수도 등 청구항목|체크한 항목은/.test((K.ncSet('rf', '있음'), K.CTR2()));
K.ncSet('rf', '있음'); K.ncSet('rfD', '15'); const r15 = K.nc.rfEnd === '2026-11-15' && K.ncSet('rfD', '30') === undefined && K.nc.rfEnd === '2026-11-30' && /placeholder="예: 30"/.test(K.CTR2()) && !/개월/.test(K.CTR2());
K.ncSet('rfEnd', '2026-12-05'); const d35 = K.nc.rfEnd === '2026-12-05' && K.nc.rfD === '35';
K.ncSave(false); const nw = K.CTRS[K.CTRS.length - 1];
r6.push(['계약 등록 — 겹침 차단 · 렌트프리 기본 있음 · 환불계좌 필수 · 대상은 임대료 · 고정관리비만 · 렌트프리 일수로(15일 → 11/15 · 30일 → 11/30) · 끝나는 날 12/5 직접 → 35일 · 기산일 2026-12-06 · 부가세 포함 330만 → 공급가액 300만',
  blk && kept2 && endAuto && needRf && r15 && d35 && nw.from === '2026-12-06' && nw.rf.end === '2026-12-05' && nw.it[0][1] === 3000000 && nw.it[1][1] === 500000 && K.CTRS.length === n0 + 1 && nw.st === '준비중' && nw.ten === '(주)비씨에이전시'
  && K.ctrEnd(nw) === '2028-10-31' && nw.key === 'b1본관302호@2026-11-01' && !K.ledgerOf(nw.key).rows.some(r => r.type === '보증금 예치')
  && K.ledgerOf('b1본관302호').rows.some(r => r.type === '보증금 예치')]);
run('CTR-3 새로 등록한 계약', "seedJuly();CTRS.push({b:'b1',no:'본관302호',key:'b1본관302호@2026-11-01',ten:'(주)새임차',st:'준비중',base:'2026-11-01',end:'2028-10-31',rate:8,fresh:true,it:[['임대료',3000000],['고정관리비',500000]]});tab3c='원장';CTR3('b1본관302호@2026-11-01')+CTR1()");
const KW = new Function(stub + bare + '; return korWon;')();
r6.push(['금액 읽기 — 500만원 · 1억원 · 1억 2,345만 6,789원 · 55만원',
  KW(5000000) === '500만원' && KW(100000000) === '1억원' && KW(123456789) === '1억 2,345만 6,789원' && KW(550000) === '55만원']);
/* 비정기 청구 — 넣는 순간 비정기 청구서 한 장 · 원장에 오늘 날짜 청구 · 정기 청구서에는 안 실림 · 바로 미납에 올라옴 → CTR-3 · PAY-1 */
{ const Q = new Function(stub + bare + '; seedJuly(); return {extraOpen,extraSet,extraSave,ISSUE,ledgerOf,BILLS,openOffset,setPm,payConfirm,payPlan};')();
  Q.extraOpen('b1본관B201호'); Q.extraSet('n', '엘리베이터 사용료'); Q.extraSet('amt', '100000');   /* 세금계산서 — 공급가액을 넣는다 */ Q.extraSet('memo', '이사'); Q.extraSave();
  const qb = Q.ISSUE().find(c => c.no === '본관B201호'), inReg = qb && qb.lines.some(l => l.n === '엘리베이터 사용료');
  const QL = Q.ledgerOf('b1본관B201호'), row = QL.rows.find(r => r.type === '청구' && r.item === '엘리베이터 사용료');
  const bill = Q.BILLS.find(i => i.adhoc && i.n === '엘리베이터 사용료');
  Q.openOffset('b1본관B201호'); const pl = Q.payPlan(), hit = pl.all.find(l => l.id === bill.id);
  r6.push(['비정기 청구 11만 → 비정기 청구서 바로 발행 · 원장 08-10 청구(공급가액 100,000 · 부가세 10,000) · 8월 정기 청구서엔 없음 · 보증금 상계 미납에 바로 올라옴(우선순위 98)',
    !inReg && row && row.date === '2026-08-10' && row.sup === 100000 && row.vat === 10000 && row.ttl === '엘리베이터 사용료' && hit && hit.pr === 98]); }
/* 항목별 저장 — 저장해야 ✓. 주차비는 저장 전이라 정산 확정 불가. 저장 후 고치면 다시 저장 전 → PAY-10 */
const SV = new Function(stub + bare + '; return {PAY10,saveItem,setDirect,SAVED,set pCode(v){pCode=v;}};')();
const lockRe = /disabled onclick="say\('정산 확정/; const h0 = SV.PAY10(); const block0 = lockRe.test(h0) && !/저장 전/.test(h0);
SV.saveItem('parking'); const ok1 = !!SV.SAVED.parking && !lockRe.test(SV.PAY10());
SV.setDirect('parking', '본관801호', '80000'); const back = SV.SAVED.parking === null;
r6.push(['관리비 정산 항목 저장 — 주차비 저장 전이면 정산 확정 불가 · 저장하면 풀림 · 고치면 다시 저장 전', block0 && ok1 && back]);
/* 데이터셋이 맞물리는지 — 6·7월 청구서 화면의 합계 = 원장의 청구 합계 · 6월 거래내역 처리 결과 */
const D = new Function(stub + bare + '; return {withMonth,ISSUE,BILLS,f1,ctrPay,RC,BANKS,BILL_M};')();
const same = ['2026-06','2026-07'].every(ym => {
  D.f1.ym = ym; const scr = D.withMonth(ym, () => D.ISSUE().reduce((a, c) => a + c.sum, 0));
  return scr > 0 && scr === D.BILLS.filter(i => i.ym === ym && i.k.startsWith('b1')).reduce((a, i) => a + i.amt, 0);});
const j6 = n => D.ctrPay('b1' + n, '2026-06');
const others6 = ['본관801호','본관701호','본관601호','본관501호','본관401호','본관301호','본관302호','본관201호','별관401호','별관201호'].every(n => j6(n).st === '완납')
  && j6('본관101호').st === '과납' && j6('본관101호').over === 18000;   /* 에스씨케이컴퍼니는 6월에 18,000 더 냈다 */
const P6j = D.BANKS['2026-06'];
r6.push(['6·7월 청구서 화면 합계 = 원장 청구 · 6월 거래 18건(입금 11) · 6월 처리 후 비씨에이전시 미납 · 루비뮤직 385,000 부족 · 에스씨케이컴퍼니 과납 18,000 · 나머지 완납',
  same && P6j.rows.length === 18 && P6j.dep.length === 11 && P6j.dep.every(d => d.no > 100)
  && j6('별관301호').st === '미납' && j6('본관B201호').due === 385000 && others6
  && D.BILL_M['2026-07'].elec.read['본관801호'][1] === D.BILL_M['2026-08'].elec.read['본관801호'][0]]);
/* 청구 약정 — 분기 고정액 추가 · 중지 · 조정 일정이 청구서 발행에 반영된다 → PAY-3 · PAY-1 */
const G = new Function(stub + bare + '; return {ciOpen,ciSet,ciSave,ISSUE,CTRS,CTR3sum,get ci(){return ci;}};')();
const iss = no => G.ISSUE().find(c => c.no === no), ln = (no, n) => (iss(no).lines.find(l => l.n === n) || null);
/* 반복주기 — 고정관리비를 분기로: 기산일이 8월이면 8월 청구, 9월이면 8월 제외 */
G.ciOpen('b1별관301호', 'rent'); Object.assign(G.ci.its.고정관리비, {cycle:'분기', from:'2026-08-01'}); G.ciSave();
const q8 = !!ln('별관301호', '고정관리비');
G.ciOpen('b1별관201호', 'rent'); Object.assign(G.ci.its.고정관리비, {cycle:'분기', from:'2026-09-01'}); G.ciSave();
const q9 = !ln('별관201호', '고정관리비');
/* 정산 항목은 건물 관리비 설정을 그대로 받는다 */
const noElec = G.ISSUE().filter(c => c.b === 'b1' && !c.lines.some(l => /전기요금/.test(l.n))).map(c => c.no).join();
const elecAll = noElec === '본관301호' && G.ISSUE().find(c => c.no === '본관302호').lines.filter(l => /수도요금/.test(l.n)).length === 1 && G.ISSUE().find(c => c.no === '본관301호').lines.some(l => l.n === '수도요금'); /* 301호 전기는 302호 계량기에 들어 있어 0원. 수도는 301호 청구서에 직접(대납 없음) */
/* 301호 고정관리비 0원 = 청구 안 함 · 수정에서 금액을 넣으면 청구 */
const t301 = G.CTR3sum(G.CTRS.find(c => c.no === '본관301호'), 'b1본관301호');
const zero301 = !ln('본관301호', '고정관리비') && /<dt>고정관리비<\/dt><dd>0원<\/dd>/.test(t301) && !/전기요금/.test(t301) && !/class="tgl/.test(t301) && /<dt>연체료 부과<\/dt><dd>부과</.test(t301) && !/정산액 대납/.test(t301);
G.ciOpen('b1본관301호', 'rent'); G.ci.its.고정관리비.amt = '110000'; G.ciSave(); const m301 = ln('본관301호', '고정관리비');
const act301 = zero301 && m301 && m301.amt === 110000;
G.ciOpen('b1별관301호', 'adj'); G.ciSet('d', '2026-08-01'); G.ciSet('rent', '3630000'); G.ciSave();
const rent = ln('별관301호', '임대료'), closed = G.ci === null && /3,630,000/.test(G.CTR3sum(G.CTRS.find(c => c.no === '별관301호'), 'b1별관301호'));
G.ciOpen('b1별관301호', 'rent'); G.ci.its.고정관리비.amt = '1400000'; G.ciSave(); const noWhy = G.ci !== null;
G.ciSet('why', '재협의'); G.ciSave(); const fixed2 = G.ci === null && ln('별관301호', '고정관리비') && ln('별관301호', '고정관리비').amt === 1400000;
r6.push(['임대정보 · 임대료 인상 예약(요약 탭) — 분기 · 기산일 8월 청구 · 9월 기산은 8월 제외 · 정산 항목은 건물 설정 그대로 · 301호 고정관리비 0원은 청구 안 함, 금액을 넣으면 청구 · 8/1 인상 예약 → 3,630,000 · 금액을 바꾸면 사유 필수 → 1,400,000 반영 · 정산액 대납 칸 없음',
  q8 && q9 && elecAll && act301 && rent && rent.amt === 3630000 && closed && noWhy && fixed2 && zero301]);
/* 매월 항목 자동 · 계약에는 고정액 2개만 → PAY-10 · CTR-2 */
{ const A = new Function(stub + bare + '; return {monthlyItems,BILL,MASTER,CTR2,ncSet,ncLookup,ncSave,CTRS,ISSUE,get nc(){return nc;}};')();
  const on = A.MASTER.filter(m => !m.fixed && A.BILL[m.code].on).map(m => m.code).sort().join();
  A.CTR2(); A.ncSet('no', '본관B101호'); A.ncSet('start', '2026-09-01'); A.nc.biz = '999-99-99997'; A.ncLookup(); A.nc.kind = '법인사업자';
  A.nc.ceo = '대표'; A.nc.addr = '서울'; A.nc.tm1 = 't@b.kr'; A.ncSet('dep', '0'); A.nc.pn = '담당'; A.ncSet('ten', '(주)새임차'); A.ncSet('pmail', 'a@b.kr'); A.ncSet('rbank', '국민은행'); A.ncSet('racct', '1-2'); A.ncSet('rname', '새임차'); A.ncSet('rent', '1100000'); A.ncSet('mgmt', '220000'); A.ncSet('rf', '없음'); A.ncSet('mgmtCy', '분기'); A.ncSave(false);
  const nw1 = A.CTRS[A.CTRS.length - 1];
  A.CTR2(); A.ncSet('b', 'b1'); A.ncSet('no', '별관401호'); A.ncSet('start', '2027-10-01'); A.nc.biz = '888-88-88888'; A.ncLookup(); A.nc.kind = '법인사업자';
  A.nc.ceo = '대표'; A.nc.addr = '서울'; A.nc.tm1 = 't@b.kr'; A.ncSet('dep', '0'); A.nc.pn = '담당'; A.ncSet('ten', '(주)작은회사'); A.ncSet('pmail', 'b@c.kr'); A.ncSet('rbank', '국민은행'); A.ncSet('racct', '1-2'); A.ncSet('rname', '작은회사'); A.ncSet('rent', '550000'); A.ncSet('rf', '없음');
  const n0 = A.CTRS.length; A.ncSave(false); const blank = A.CTRS.length === n0;
  A.ncSet('mgmt', '0'); A.ncSave(false);
  const nw2 = A.CTRS[A.CTRS.length - 1], noMgmt = blank && nw2.ten === '(주)작은회사' && nw2.it.find(x => x[0] === '고정관리비')[1] === 0;
  const names = nw1.it.map(x => x[0]).join();
  r6.push(['8월 항목 = 건물의 매월 항목 · 새 계약에는 임대료·고정관리비만 · 고정관리비 반복주기 분기로 등록 · 고정관리비 빈칸은 막힘 · 0으로 등록 가능(청구 안 함)',
    on === A.monthlyItems('b1').sort().join() && nw1.ten === '(주)새임차' && names === '임대료,고정관리비' && nw1.meta['고정관리비'].cycle === '분기' && !(nw1.meta['임대료'] || {}).cycle && noMgmt]); }
/* 공용분에서 한 유닛 빼기 = 배율 0 — 공용분만 0, 개별 사용량은 그대로 청구. 나머지가 나눠 내고 합계는 고지서와 같다 → 4.1.2 · 4.1.7 */
{ const X = new Function(stub + bare + '; return {calc,M,BILL};')();
  const before = X.calc(X.M('elec')).rows.find(r => r.no === '본관101호').amt;
  X.BILL.elec.adj['본관201호'] = { mul: 0 };
  const R = X.calc(X.M('elec')), r2 = R.rows.find(r => r.no === '본관201호'), after = R.rows.find(r => r.no === '본관101호').amt;
  const ratioSum = R.rows.reduce((a, r) => a + r.ratio, 0);
  r6.push(['공용분 빼기 = 배율 0 — 2층 공용분 0 · 개별분은 청구 · 비율 합 1 · 1층 몫 증가 · 합계 = 고지서',
    r2.common === 0 && r2.amt > 0 && Math.abs(ratioSum - 1) < 1e-9 && after > before && R.diff === 0]); }
/* 감액 · 과납 — 8/7 본관101호 7월 수도요금 18,000 감액. 7월분은 07-31에 완납이라 과납 18,000이 된다 → CTR-3 · 4.3.4 */
{ const OV = new Function(stub + bare + '; const pre=ctrPay("b1본관101호","2026-07"); seedJuly(); addCut("2026-07|본관101호|수도요금",18000,"2026-08-07","7월 수도 검침값 입력 오류"); return {pre,ctrPay,overOf,ledgerOf,CTRS,PAY1,CTR3,ISSUE,mcChecks,openRefund,ovSet,ovConfirm,cutItems,fixOpen,fxSet,fxConfirm,fixHTML,MORE,set tab3c(v){tab3c=v;}};')();
  const k = 'b1본관101호', L = OV.ledgerOf(k), cut = L.rows.find(r => r.type === '감액');
  const post = OV.ctrPay(k, '2026-07'), item = post.it.find(i => i.n === '수도요금');
  const mv = L.rows.filter(r => r.g === cut.g);
  const shown = OV.ISSUE().find(c => c.no === '본관101호').over === 18000 && /−18,000원/.test(OV.PAY1());
  r6.push(['감액 — 본관101호 7월 수도 18,000 · 원장엔 08-07 감액 한 줄 · 원장 잔액 −18,000 = 과납 · 7월은 08-05 마감 모습 그대로(수도 1,337,087 받음 · 완납 · 과납액 없음) · 8월 청구서에 −18,000 · 7월 마감 확인 통과',
    cut && cut.dec === 18000 && cut.date === '2026-08-07' && mv.length === 1 && !L.rows.some(r => r.type === '수납 취소')
    && L.bal.매출채권 === -18000 && OV.overOf(k) === 18000
    && post.bill === OV.pre.bill && post.paid === post.bill && item.paid === 1337087 && item.st === '완납' && post.over === 0 && post.st === '완납'
    && shown && OV.mcChecks('b1', '2026-07').every(x => x.ok)]);
  /* 환불은 원장 탭 「청구 · 수납 ▾」 메뉴 안에 있다. 과납이 없으면 흐리게 잠긴다 */
  const rfOff = () => { OV.CTR3(k); const m = OV.MORE.filter(a => a.some(i => i.t === '과납 환불')).pop(); return !!m.find(i => i.t === '과납 환불').off; };
  OV.tab3c = '원장'; const btnOn = !rfOff();
  OV.openRefund(k); OV.ovSet('amt', '20000'); OV.ovConfirm(); const over1 = OV.overOf(k) === 18000;
  OV.ovSet('amt', '10000'); OV.ovSet('acct', '기업 123-45'); OV.ovConfirm(); const part = OV.overOf(k) === 8000;
  OV.openRefund(k); OV.ovConfirm();
  const L2 = OV.ledgerOf(k), rfs = L2.rows.filter(r => r.type === '환불');
  r6.push(['원장 환불 — 과납보다 많으면 막힘 · 10,000 일부 환불 → 과납 8,000 · 나머지 8,000 환불 → 잔액 0 · 환불 거래 2건 · 그 뒤 환불 버튼 잠김',
    btnOn && over1 && part && rfs.length === 2 && rfs.reduce((a, r) => a + r.inc, 0) === 18000 && L2.bal.매출채권 === 0
    && rfOff()]);
  /* 청구 감액 패널 — 사유가 없으면 막는다. 미납보다 많으면 과납이 된다고 미리 알린다 */
  OV.fixOpen(k, 'cut'); const hEmpty = OV.fixHTML(); OV.fxSet('item', OV.cutItems(k)[0]); OV.fxSet('amt', '5000'); OV.fxConfirm(); const noWhy = OV.ledgerOf(k).rows.filter(r => r.type === '감액').length === 1;
  const warn = /과납/.test(OV.fixHTML());
  r6.push(['청구 감액 패널 — 「청구년월을 고르세요」로 시작(항목 칸 없음) · 수도요금 감액한 적 있으니 항목 맨 앞 · 마감한 달 청구도 줄일 수 있음 · 사유 없으면 막힘 · 미납보다 많으면 「과납이 됩니다」',
  /<option value="" selected>청구년월을 고르세요/.test(hEmpty) && !/청구항목/.test(hEmpty) && OV.cutItems(k)[0] === '수도요금' && /마감한 달의 청구도 줄일 수 있고/.test(hEmpty) && noWhy && warn]); }
/* 오납 — 7월 SK렌터카(주) 1,938,620 입금을 오납으로 → 7월 마감 확인에 걸림 · 입금 매칭에서 환불 기록하면 풀림. 원장에는 없다 → 4.3.5 */
{ const MS = new Function(stub + bare + '; seedJuly(); return {RC,rcUnignore,rcMis,rcOpenN,PAY13,mcChecks,openMis,ovSet,ovConfirm,ledgerOf};')();
  MS.RC.f.ym = '2026-07'; MS.rcUnignore(55); MS.rcMis(55); MS.RC.cur = 55;
  const listed = /환불 기록/.test(MS.PAY13()) && MS.rcOpenN() === 0;
  const blockedJul = !MS.mcChecks('b1', '2026-07').find(x => x.t === '돌려주지 않은 오납').ok;
  MS.openMis(55); MS.ovSet('acct', '신한 110-1'); MS.ovConfirm(); MS.RC.cur = 55;
  const refunded = MS.RC.dec[55].mis.refund && MS.mcChecks('b1', '2026-07').every(x => x.ok) && /환불함/.test(MS.PAY13());
  r6.push(['오납 — 입금 매칭에서 오납 표시 · 대기 0건 · 7월 마감 확인에 걸림 · 같은 화면에서 환불 기록하면 풀림', listed && blockedJul && refunded]); }
/* 입금이 미납보다 많으면 — 남는 돈은 마지막으로 배분된 계약의 과납 */
{ const S2 = new Function(stub + bare + '; return {RC,rcConfirm,ctrPay,overOf,ledgerOf};')();
  const due = S2.ctrPay('b1본관601호', '2026-07').due;
  S2.RC.P.dep = [{no:903, dt:'2026-07-31 12:34:01', kind:'PC뱅킹', name:'AMADEUS KO', amt:due + 50000, out:0}];
  S2.RC.pre[903] = '아마데우스'; S2.rcConfirm(903);
  const L3 = S2.ledgerOf('b1본관601호');
  const p7 = S2.ctrPay('b1본관601호', '2026-07');
  r6.push(['입금 남음 — 아마데우스 7월 미납 + 50,000 입금 → 항목은 모두 완납 · 7월 과납액 50,000 · 납부상태 과납 · 원장에 청구 없는 수납 50,000',
    p7.st === '과납' && p7.over === 50000 && p7.it.every(i => i.st === '완납') && S2.overOf('b1본관601호') === 50000 && L3.bal.매출채권 === -50000
    && L3.rows.some(r => r.type === '수납' && r.dec === 50000 && /과납/.test(r.item))]); }
run('환불 패널 · 오납 환불 패널', "seedJuly();openRefund('b1본관101호');overHTML();ovSet('amt','99999');overHTML();RC.f.ym='2026-07';rcUnignore(55);rcMis(55);RC.cur=55;PAY13();openMis(55);overHTML()");
run('PAY-6 과납 필터', "seedJuly();RC.f={b:'b1',ym:'2026-07',st:'과납'};g6All=true;PAY6()");
run('PAY-13 감액으로 과납이 생긴 입금 · 남는 입금 미리보기', "seedJuly();RC.f.ym='2026-07';RC.cur=6;PAY13();RC.f.ym='2026-07';delete RC.dec[8];RC.cur=8;PAY13()");
run('CTR-3 원장 감액 · 요약 과납', "seedJuly();tab3c='원장';g3All=true;CTR3('b1본관101호');tab3c='요약';CTR3('b1본관101호')");
run('감액 패널', "seedJuly();fixOpen('b1별관301호','cut');cutSet('amt','10000');fixHTML();cutSet('amt','99999999');fixHTML()");
run('PAY-1 과납', "seedJuly();g1All=true;PAY1()");
run('PAY-12 8월 과납 확인', "seedJuly();f12='2026-08';PAY12();mc12('b1','close');mcHTML()");
/* 미납 이월 — 6월 마감(07-03) 때 비씨에이전시 5,054,474가 미납액으로 · 7/31 입금은 미납액에 · 7월 마감(08-05) 때 54,474 + 5,091,998 → 4.3.6 */
{ const CF = new Function(stub + bare + '; seedJuly(); return {ledgerOf,carryAmt,carryParts,ctrPay,MC,mcCarryUsed,mcOpen,mcApply,lateCalc,get mcx(){return mcx;},set s11(v){s11=v;}};')();
  const k = 'b1별관301호', L = CF.ledgerOf(k);
  const noCf = !L.rows.some(r => r.type === '미납 이월'), cp = L.rows.filter(r => r.item === '이월 미납액');
  const p7 = CF.carryParts(k, '2026-07');
  const jun = CF.ctrPay(k, '2026-06'), jul = CF.ctrPay(k, '2026-07');
  r6.push(['미납 이월 — 6월 마감 때 5,054,474 · 7월 마감 때 54,474(6월분) + 5,121,909(7월분 · 연체료 29,911 포함) = 5,176,383 · 원장엔 이월 줄 없이 7/31 「이월 미납액」 수납 5,000,000만 · 6월은 수납 0·미납으로 굳음 · 연체료 그대로',
    CF.carryAmt(k, '2026-06') === 5054474 && CF.carryAmt(k, '2026-07') === 5176383
    && p7.length === 2 && p7[0].ym === '2026-06' && p7[0].amt === 54474 && p7[1].amt === 5121909
    && noCf && cp.length === 1 && cp[0].dec === 5000000 && L.bal.매출채권 === 5176383
    && jun.paid === 0 && jun.st === '미납' && jul.carry.amt === 5054474 && jul.carry.paid === 5000000 && jul.st === '미납'
    && CF.lateCalc(k, '2026-06').fee === 21781]);
  const used6 = CF.mcCarryUsed('b1', '2026-06'), used7 = CF.mcCarryUsed('b1', '2026-07');
  CF.s11 = {b:'b1', ym:'2026-06'}; CF.mcOpen('undo'); CF.mcx.why = '시험'; CF.mcApply(); const kept6 = !!CF.MC.b1['2026-06'];
  r6.push(['마감 취소 — 6월은 미납액에 7/31 입금이 들어가 취소 불가 · 7월은 가능', used6 && !used7 && kept6]); }
run('PAY-11 6월 마감 취소 패널(막힘)', "seedJuly();s11={b:'b1',ym:'2026-06'};mcOpen('undo');mcHTML()");
run('CTR-3 원장 미납 이월', "seedJuly();tab3c='원장';g3All=true;CTR3('b1별관301호')+CTR3('b1본관B201호')");
/* 전월 과납액 — 에스씨케이컴퍼니 6월 과납 18,000 → 7/19 7월 청구에 먼저 배분 · 7월 입금은 그만큼 적고 완납 · 잔액 0 · 6월 입금 화면에 7월 청구가 섞이지 않음 */
{ const CR = new Function(stub + bare + '; seedJuly(); return {ctrPay,ledgerOf,CREDITS,RC,overOf};')();
  const k = 'b1본관101호', j7 = CR.ctrPay(k, '2026-07'), L = CR.ledgerOf(k), g = L.rows.filter(r => r.g === 'paycr2026-07' || /전월 과납액/.test(r.item || ''));
  const jun = ['105','106','108','109'].every(no => (CR.RC.dec[no].done.all || []).every(l => l.ym === '2026-06'));
  r6.push(['전월 과납액 — 6월 과납 18,000이 7/19 7월 청구에 배분(원장엔 적지 않음) · 7월 완납 · 청구 19,202,814 − 18,000 = 받을 돈 19,184,814 · 잔액 0 · 6월 입금 화면엔 6월 청구만',
    CR.CREDITS.filter(x => x.k.startsWith('b1')).length === 1 && CR.CREDITS.find(x => x.k.startsWith('b1')).amt === 18000 && j7.credit === 18000 && j7.st === '완납'
    && g.length === 0 && L.bal.매출채권 === 0 && CR.overOf(k) === 0 && jun]); }
/* 청구서 취소 — 발행한 뒤 입금이 없고 마감 전이면 취소하고 다시 발행(사유 없이) · 마감한 달·입금 있는 청구는 막힘 → PAY-1 */
{ const IS = new Function(stub + bare + '; seedJuly(); return {issue1,cancelOpen,cancelOK,cancelBlock,ISS,ISS_LOG,ISSUE,CTRS,set f1b(v){f1.b=v;},get cx1(){return cx1;}};')();
  IS.f1b = 'b2'; IS.issue1(['b2본관501호']);
  const issued = IS.ISSUE().find(c => c.no === '본관501호').st === '발행 완료';
  IS.cancelOpen('b2본관501호'); IS.cancelOK(); const noWhy = true;   /* 사유 없이 취소한다 → 확인요청_261127 답변 질문 7 */
  const back = IS.ISSUE().find(c => c.no === '본관501호').st === '발행 대기' && IS.ISS_LOG.length === 1;
  const c1 = IS.CTRS.find(c => c.no === '본관101호'), c3 = IS.CTRS.find(c => c.no === '별관301호');
  r6.push(['청구서 취소 — 발행 → 사유 없이 취소하면 발행 대기 · 7월(마감)·입금 있는 청구는 취소 불가',
    issued && noWhy && back && /마감/.test(IS.cancelBlock(c3, '2026-07')) && !!IS.cancelBlock(c1, '2026-07')]); }
/* 전월 과납액은 우선순위가 낮은 항목부터 — 에스씨케이컴퍼니 13,200,000 입금이 임대료에 그대로 들어간다 */
{ const PR = new Function(stub + bare + '; seedJuly(); return {RC};')();
  const d7 = PR.RC.dec[7].done;
  r6.push(['전월 과납액은 우선순위가 가장 낮은 수도요금(6)에 18,000을 채움 → 13,200,000 입금은 임대료 한 줄',
    d7.lines.length === 1 && d7.lines[0].n === '임대료' && d7.lines[0].pay === 13200000]); }
/* 청구 추가 · 청구 감액 — 청구 추가는 새 항목만(항목명 · 발행 문서). 청구 감액은 청구항목을 고르면 그 항목의 청구만 보인다 · 사유 필수 */
{ const FX = new Function(stub + bare + '; seedJuly(); return {fixOpen,fixOpenRow,fxSet,fxConfirm,fixHTML,BILLS,ISSUE,ledgerOf,CTR3,ledMore,LEDG,get fz(){return fz;},set tab3c(v){tab3c=v;}};')();
  FX.fixOpen('b1별관301호', 'cut'); const h0 = FX.fixHTML(); FX.fxSet('ym', '2026-07'); FX.fxSet('item', '수도요금'); const hc = FX.fixHTML(), pick = FX.fz.id;
  const yms = (h0.match(/fxSet\('ym'[^]*?<\/select>/) || [''])[0], opts = (hc.match(/fxSet\('id'[^]*?<\/select>/) || [''])[0];
  /* 원장 26.07월분 청구서 줄의 ⋮ › 감액 — 그 청구서를 고른 채로 */
  FX.tab3c = '원장'; FX.CTR3('b1별관301호');
  const x = Object.values(FX.LEDG).find(g => g.type === '청구' && /26\.07월분 청구서/.test(g.title) && g.items.some(r => r.bill && /별관301호/.test(r.bill)));
  const mm = x ? FX.ledMore(x).map(m => m.t).join() : ''; if (x) FX.fixOpenRow(x.key); const hr = FX.fixHTML();
  FX.fixOpen('b1본관101호', 'add'); const ha = FX.fixHTML();
  const look = /<div class="t">청구 감액<\/div>/.test(hc) && yms.indexOf('26.07월분') < yms.indexOf('26.06월분') && /<option[^>]*>임대료<\/option>/.test(opts) && pick === '2026-07|별관301호|수도요금' && /감액 확정/.test(hc)
    && mm === '상세,감액' && /<span class="fk">청구서<\/span><span class="fv">26-07-19 · 26\.07월분 청구서/.test(hr) && !/청구년월을 고르세요/.test(hr) && /<option[^>]*>수도요금<\/option>/.test(hr)
    && /<div class="t">청구 추가<\/div>/.test(ha) && /항목명/.test(ha) && /발행 문서/.test(ha) && /메일 없이 발행/.test(ha) && /메일 보내고 발행/.test(ha) && !/내역<\/div>/.test(ha + hc);
  FX.fxSet('name', '파손 수리비'); FX.fxSet('amt', '50000'); FX.fxConfirm(); const noWhy = !FX.BILLS.some(i => i.adhoc);
  FX.fxSet('why', '출입문 파손'); FX.fxConfirm();
  const r = FX.BILLS.find(i => i.adhoc), ln = FX.ISSUE().find(c => c.no === '본관101호').lines.find(l => l.n === '파손 수리비');
  r6.push(['청구 추가 · 청구 감액 — 추가는 새 항목만 · 감액은 청구년월(26.07이 26.06 위) → 그 달 항목 · 원장 7월분 청구서 줄 ⋮ 상세 · 감액 → 그 청구서를 고른 채로 · 내역 목록 없음 · 추가는 메일 없이 / 메일 보내고 발행 · 사유 없으면 막힘 · 수리비 공급가액 50,000 → 비정기 청구서 55,000 · 정기 청구서엔 없음',
    look && noWhy && r && r.n === '파손 수리비' && r.doc === '세금계산서' && r.amt === 55000 && !ln]); }
/* 실수 바로잡기 — 잘못 낸 비정기 청구는 청구 감액으로. 감액은 고른 그 청구를 줄인다 → 청구·수납 탭에서 그 줄이 「감액」 */
{ const MX = new Function(stub + bare + '; seedJuly(); return {issueAdhoc,adhocOf,ledgerOf,fixOpen,fxSet,fxConfirm,fixHTML,ctrPay,CTR3,ledOpen,ledHTML,LEDG,set tab3c(v){tab3c=v;}};')();
  const k = 'b1별관301호', bal0 = MX.ledgerOf(k).bal.매출채권;
  MX.issueAdhoc(k, '엘베 사용료', 220000, '세금계산서', '이사', null, 200000, 20000); const ad = MX.adhocOf(k)[0];
  const before = MX.ctrPay(k, '2026-08').it.find(i => i.id === ad.id).st;
  MX.fixOpen(k, 'cut'); MX.fxSet('item', '엘베 사용료'); MX.fxSet('amt', '200000'); MX.fxSet('why', '잘못 발행'); MX.fxConfirm();
  const L = MX.ledgerOf(k), cut = L.rows.find(r => r.type === '감액' && r.dec === 220000);
  const P8 = MX.ctrPay(k, '2026-08'), e8 = P8.it.find(i => i.id === ad.id);
  MX.tab3c = '원장'; const lh = MX.CTR3(k); const ck = Object.keys(MX.LEDG).find(x => x.startsWith('cut')); MX.ledOpen(ck); const det = MX.ledHTML();
  const adhKey = Object.keys(MX.LEDG).find(x => x.startsWith('adh'));
  r6.push(['실수 바로잡기 — 엘베 사용료 220,000(납부전) → 청구 감액에서 그 청구를 골라 공급가액 200,000 → 원장 감액 220,000 · 청구·수납 탭 그 줄 「감액」 · 미납 0 · 잔액 원래대로 · 원장 제목에 「비정기 청구서」 없음 · 목록에 사유 없고 상세에 있음',
    before === '납부전' && cut && cut.sup === 200000 && e8 && e8.cut === 220000 && e8.due === 0 && e8.st === '감액'
    && L.bal.매출채권 === bal0 && MX.LEDG[adhKey].title === '엘베 사용료' && !/비정기 청구서 ·/.test(lh) && !/잘못 발행/.test(lh) && /잘못 발행/.test(det)]); }
/* 취소 — 원장은 지우지 않는다. 비정기 청구 · 감액은 원장 더보기 › 취소로 취소 줄을 더한다 · 사유 없이 · 입금 배분 · 마감한 달은 막힘 */
{ const CX = new Function(stub + bare + '; seedJuly(); return {issueAdhoc,adhocOf,addCut,addPay,ledgerOf,ctrPay,CTR3,MORE,LEDG,lcxOpen,lcxConfirm,lcxHTML,cutOf,CUTS,get lcx(){return lcx;},set tab3c(v){tab3c=v;}};')();
  const k = 'b1별관301호', bal0 = CX.ledgerOf(k).bal.매출채권;
  CX.issueAdhoc(k, '엘베 사용료', 220000, '세금계산서', '이사', null, 200000, 20000); const ad = CX.adhocOf(k)[0];
  CX.tab3c = '원장'; CX.MORE.length = 0; CX.CTR3(k);
  const key = Object.keys(CX.LEDG).find(x => x.startsWith('adh')), menu = CX.MORE.find(m => m.some(i => i.go === `lcxOpen('${key}')`));
  CX.lcxOpen(key); const h = CX.lcxHTML(); CX.lcxConfirm(); const noWhy = true;   /* 사유 없이 취소한다 → 확인요청_261127 답변 질문 7 */
  const L = CX.ledgerOf(k), rows = L.rows.filter(r => /엘베/.test(r.item)), gone = !CX.ctrPay(k, '2026-08').it.some(i => i.id === ad.id);
  CX.MORE.length = 0; const lh = CX.CTR3(k), menu2 = CX.MORE.find(m => m.some(i => i.go === `lcxOpen('${key}')`));
  CX.issueAdhoc(k, '수리비', 55000, '세금계산서', '파손', null, 50000, 5000); const ad2 = CX.adhocOf(k)[0]; CX.addPay(ad2.id, 55000, '2026-08-10', '현금', 'm98');
  CX.MORE.length = 0; CX.CTR3(k); const k2 = Object.keys(CX.LEDG).find(x => x.startsWith('adh') && x.includes(ad2.id.split('|').pop() + '|')), m2 = CX.MORE.find(m => m.some(i => i.go === `lcxOpen('${k2}')`));
  const bid = '2026-07|별관301호|수도요금'; CX.addCut(bid, 10000, '2026-07-20', '7월'); CX.MORE.length = 0; CX.CTR3(k);
  const k3 = Object.keys(CX.LEDG).find(x => x.startsWith('cut')), m3 = CX.MORE.find(m => m.some(i => i.go === `lcxOpen('${k3}')`));
  r6.push(['취소 — 원장 더보기 › 취소(사유 없이) · 원래 줄 「취소됨」 + 청구 취소 줄 · 잔액 원래대로 · 청구·수납 탭에서 빠짐 · 취소한 줄엔 취소 없음 · 입금 배분된 청구 · 마감한 달 감액은 취소 잠김',
    menu && !menu.find(i => i.t === '취소').off && !/취소 사유/.test(h) && noWhy && rows.length === 2 && rows.some(r => r.type === '청구 취소' && r.dec === 220000)
    && L.bal.매출채권 === bal0 && gone && /취소됨/.test(lh) && !menu2
    && m2 && !!m2.find(i => i.t === '취소').off && m3 && /마감/.test(m3.find(i => i.t === '취소').off)]); }
/* 수납 취소 — 보증금 상계는 원장 ⋮ › 취소. 은행 입금 줄에는 취소 메뉴가 없다(입금 무효). 취소하면 채웠던 청구는 다시 미납 */
{ const PX = new Function(stub + bare + '; seedJuly(); return {openOffset,setPm,payConfirm,ledgerOf,arrears,BILLS,CTRS,CTR3,MORE,LEDG,lcxOpen,lcxConfirm,lcxHTML,get lcx(){return lcx;},set tab3c(v){tab3c=v;}};')();
  const k = 'b1별관301호', c = PX.CTRS.find(x => x.b === 'b1' && x.no === '별관301호'), due0 = PX.arrears(c).due, dep0 = PX.ledgerOf(k).bal.임대보증금;
  PX.openOffset(k); PX.setPm('amt', 1000000); PX.payConfirm();
  PX.openOffset(k); PX.setPm('feeMode', 'waive'); PX.setPm('amt', 500000); PX.payConfirm();
  PX.tab3c = '원장'; PX.MORE.length = 0; PX.CTR3(k);
  const keys = Object.keys(PX.LEDG).filter(x => x.startsWith('pay'));
  const menuOf = key => PX.MORE.find(m => m.some(i => i.go === `lcxOpen('${key}')`));
  const bankKey = keys.find(x => !x.startsWith('paym')), bankNo = !PX.MORE.some(m => m.some(i => i.go === `lcxOpen('${bankKey}')`));
  const manual = keys.filter(x => x.startsWith('paym'));
  manual.forEach(key => { PX.lcxOpen(key); PX.lcx.why = '잘못 등록'; PX.lcxConfirm(); PX.MORE.length = 0; PX.CTR3(k); });
  const L = PX.ledgerOf(k);
  r6.push(['수납 취소 — 보증금 상계 100만 · 50만을 원장 ⋮ › 취소 → 미납 원래대로 · 보증금 잔액 원래대로 · 원장에 수납 취소 · 보증금 상계 취소 줄 · 은행 입금 줄은 ⋮에 상세만',
    bankKey && bankNo && manual.length === 2 && PX.arrears(c).due === due0 && L.bal.임대보증금 === dep0 && !PX.BILLS.some(i => i.fee && !i.reg && i.k === k)
    && L.rows.some(r => r.type === '수납 취소' && r.inc === 1000000) && L.rows.some(r => r.type === '보증금 상계 취소' && r.inc === 500000)]); }
/* 보증금 상계 줄에서도 취소 — 예치 뒤 상계한 보증금은 상계를 먼저 취소해야 예치를 취소할 수 있다 → 명세변경 10-1 */
{ const PD = new Function(stub + bare + '; seedJuly(); return {openDepIn,diSet,diConfirm,openOffset,payConfirm,ledgerOf,arrears,CTRS,CTR3,MORE,LEDG,lcxOpen,lcxConfirm,lcxHTML,cancelWhyNot,ledRec,get lcx(){return lcx;},set tab3c(v){tab3c=v;}};')();
  const k = 'b1별관301호', c = PD.CTRS.find(x => x.b === 'b1' && x.no === '별관301호'), due0 = PD.arrears(c).due;
  PD.openDepIn(k); PD.diSet('amt', 2000000); PD.diConfirm(); const dep1 = PD.ledgerOf(k).bal.임대보증금;
  PD.openOffset(k); PD.payConfirm();
  const view = () => { PD.tab3c = '원장'; PD.MORE.length = 0; PD.CTR3(k); };
  view(); const ddKey = Object.keys(PD.LEDG).find(x => x.startsWith('ddm')), on = PD.MORE.some(m => m.some(i => i.go === `lcxOpen('${ddKey}')` && !i.off));
  PD.lcxOpen(ddKey); const html = PD.lcxHTML(); PD.lcx.why = '다른 임차인 돈'; PD.lcxConfirm(); view();
  const L = PD.ledgerOf(k), diKey = Object.keys(PD.LEDG).find(x => x.startsWith('di')), diR = PD.ledRec(PD.LEDG[diKey]);
  r6.push(['보증금 상계 줄에서도 취소 — 200만 예치 뒤 미납 전부 상계 · 「보증금 상계」 줄 ⋮ › 취소 → 패널 「보증금 상계 취소」 · 수납 취소 · 보증금 상계 취소 두 줄 · 미납 · 보증금 잔액 원래대로 · 그 뒤 예치 취소 가능',
    !!ddKey && on && /보증금 상계 취소/.test(html) && PD.arrears(c).due === due0 && L.bal.임대보증금 === dep1
    && L.rows.some(r => r.type === '수납 취소') && L.rows.some(r => r.type === '보증금 상계 취소') && diR && !PD.cancelWhyNot(diR.kind, diR.rec)]); }
/* 정기 청구서의 연체료 — 기본으로 한 줄 들어간다 · 지난 회차엔 없다 → 4.4.3
   항목 체크박스 — 기본 모두 넣기 · 약정은 잠김 · 뺀 항목은 합계에서 빠지고 「N개 항목 미선택」 · 발행하면 연체료 정리(뺐어도 감면) · 취소하면 되돌림 */
{ const FI = new Function(stub + bare + '; seedJuly(); return {ISSUE,PAY1,withMonth,gAll,lineTog,issue1,cancelOpen,cancelOK,feeUntil,FEE_CUT,OFF1,TODAY_S,MORE,get cx1(){return cx1;},set f1b(v){f1.b=v;}};')();
  FI.f1b = 'b1'; const k = 'b1별관301호';
  const row = () => FI.ISSUE().find(c => c.k === k), ln = () => row().lines.find(l => l.n === '연체료') || null;
  const l0 = ln(), ruby = FI.ISSUE().find(c => c.no === '본관B201호').lines.find(l => l.n === '연체료');
  const r0 = row(), rent = r0.lines.find(l => l.n === '임대료'), v = r0.lines.find(l => !l.lock && !l.fee && l.amt > 0);
  const allOn = r0.nOff === 0 && r0.inc.length === r0.lines.length;
  FI.gAll(true); const h0 = FI.PAY1(), rentLocked = rent && rent.lock && !h0.includes(`lineTog('${k}','${rent.id}'`) && h0.includes(`lineTog('${k}','${v.id}'`);
  const noMenu = (FI.MORE.length = 0, FI.PAY1(), !FI.MORE.some(m => m.some(i => i.t === '연체료 조정')));
  FI.lineTog(k, v.id); FI.lineTog(k, '연체료'); const r1 = row(), cap = /2개 항목 미선택/.test(FI.PAY1());
  const cut = r1.sum === r0.sum - v.amt - 36829 && r1.nOff === 2 && r1.inc.length === r0.lines.length - 2 && r1.lines.length === r0.lines.length;
  FI.issue1([k]); const r2 = row(), iss = r2.st === '발행 완료' && FI.FEE_CUT[k] === '2026-08-09' && FI.feeUntil(k, '2026-08-09') === 0 && FI.feeUntil(k, FI.TODAY_S) > 0 && ln() && ln().amt === 36829 && ln().off && r2.sum === r1.sum
    && !FI.PAY1().includes(`lineTog('${k}','${v.id}'`);
  FI.cancelOpen(k); FI.cx1.why = '테스트'; FI.cancelOK(); const back = FI.FEE_CUT[k] === '2026-07-18' && FI.feeUntil(k, FI.TODAY_S) === 38521;
  FI.lineTog(k, v.id); FI.lineTog(k, '연체료'); const reset = row().nOff === 0 && !FI.OFF1[k] && row().sum === r0.sum;
  const fl = ym => FI.withMonth(ym, () => FI.ISSUE()).filter(c => c.lines.some(l => l.n === '연체료')).map(c => c.no + ' ' + c.lines.find(l => l.n === '연체료').amt).join(' / ');
  const past = fl('2026-06') === '' && fl('2026-07') === '본관B201호 1518 / 별관301호 29911';
  r6.push([`청구서 항목 체크박스 — 8월 연체료 기본 한 줄(발행일 전날 08-09까지 · 별관301호 36,829 · 일반내역서(비과세) · 공급가액 36,829 · 부가세 0 · 면제가 없어 루비뮤직도 1,096) · 기본 모두 넣기 · 임대료 잠김 · ${v.n} · 연체료 빼면 합계에서 빠지고 「2개 항목 미선택」 · 발행하면 정리일 = 발행일 전날(뺀 연체료는 감면) · 체크 잠김 · 취소하면 되돌림(7/18) · 연체료 조정 메뉴 없음 · 6월분엔 연체료 없음 · 7월분엔 루비뮤직 1,518 · 비씨에이전시 29,911`,
    l0 && l0.amt === 36829 && l0.bill === '일반내역서' && l0.supply === 36829 && l0.vat === 0 && ruby && ruby.amt === 1096 && allOn && rentLocked && noMenu && cut && cap && iss && back && reset && past]); }
/* 같은 날 원장은 한 일 순서대로 — 보증금 상계 500만 → 취소 → 다시 상계 500만 → 취소. 잔액이 매 줄 맞게 따라간다 */
{ const PO = new Function(stub + bare + '; seedJuly(); return {openOffset,setPm,payConfirm,ledgerOf,CTR3,MORE,LEDG,lcxOpen,lcxConfirm,get lcx(){return lcx;},set tab3c(v){tab3c=v;}};')();
  const k = 'b1별관301호';
  PO.openOffset(k); PO.setPm('amt', 5000000); PO.payConfirm();
  PO.tab3c = '원장'; PO.MORE.length = 0; PO.CTR3(k);
  PO.lcxOpen(Object.keys(PO.LEDG).filter(x => x.startsWith('paym')).pop()); PO.lcx.why = '잘못 받음'; PO.lcxConfirm();
  PO.openOffset(k); PO.setPm('amt', 5000000); PO.payConfirm();
  const seq = PO.ledgerOf(k).rows.filter(r => r.date === '2026-08-10' && r.acc === '매출채권').map(r => r.type + ' ' + r.bal).join(' / ');
  PO.MORE.length = 0; PO.CTR3(k);
  PO.lcxOpen(Object.keys(PO.LEDG).filter(x => x.startsWith('paym')).pop()); PO.lcx.why = '잘못 상계'; PO.lcxConfirm();
  const seq2 = PO.ledgerOf(k).rows.filter(r => r.date === '2026-08-10' && r.acc === '매출채권').map(r => r.type + ' ' + r.bal).join(' / ');
  const once = '수납 176383 / 수납 취소 5176383';
  r6.push(['같은 날 원장은 한 일 순서대로 — 보증금 상계 500만 → 취소 → 상계 500만 → 취소 · 잔액이 줄마다 맞음',
    seq === once + ' / 수납 176383' && seq2 === once + ' / ' + once]); }
/* 계약 상세 주차 탭 — 건물 주차 탭과 같은 표를 그 계약 하나로(계약 필터 없음 · 처음부터 펼침 · 차량 추가는 그 계약으로) · 원장 내려받기는 명세서 보내기 패널 */
{ const PK = new Function(stub + bare + '; seedJuly(); return {CTR3,VEH,set tab3c(v){tab3c=v;}};')();
  PK.tab3c = '주차'; const k = 'b1본관801호', h = PK.CTR3(k), mine = PK.VEH.filter(v => v.k === k);
  const others = PK.VEH.filter(v => v.k !== k && v.plate && !mine.some(m => m.plate === v.plate));
  PK.tab3c = '원장'; const hl = PK.CTR3(k);
  r6.push(['계약 상세 주차 탭 — 탭 6개(요약 · 청구·수납 · 원장 · 주차 · 자료 탭 · 이력) · 그 계약 차량만 한 단(묶음 줄 · 펼치기 · 계약고유이름 없음 · 대수는 필터 줄) · 계약 필터 없음 · 주차구분 필터 · 차량 추가는 그 계약 · 원장 탭에 원장 출력 버튼 없음(내려받기는 명세서 보내기 패널)',
    />주차<\/button>/.test(h) && mine.length > 0 && mine.every(v => h.includes(v.plate)) && others.every(v => !h.includes(v.plate))
    && !/전체 계약/.test(h) && /전체 주차구분/.test(h) && /<th>차량 소유자<\/th>/.test(h) && !/계약고유이름/.test(h) && !/전체 펼치기|전체 접기/.test(h) && !/class="grp"/.test(h) && /\d+대 · 무료 \d+대 · 월정액/.test(h) && h.includes(`vehOpen('b1',0,'${k}')`)
    && !/원장 출력/.test(hl) && /명세서 보내기/.test(hl)]); }
/* 요약 탭 주차정보 카드 — 무료 주차 대수 · 차량 대수 · 경고 · 주차 탭 링크만(차량 목록 · 차량 추가 없음) */
{ const PC = new Function(stub + bare + '; seedJuly(); return {CTR3,MORE,set tab3c(v){tab3c=v;}};')();
  PC.tab3c = '요약'; PC.MORE.length = 0; const h = PC.CTR3('b1본관801호'), card = h.slice(h.indexOf('<div class="ct">주차'), h.indexOf('<div class="ct">냉난방기'));
  r6.push(['요약 탭 주차정보 카드 — 무료 주차 대수 · 「총 4대 · 무료 3대 + 월정액 1대」 · 주차 탭에서 보기 · 차량번호 목록 없음 · 더보기에 차량 추가 없음',
    /<dt>무료 주차<\/dt>/.test(card) && /4대 · 무료 3대 · 월정액 1대/.test(card) && !/탭에서 보기/.test(card) && !/10버3291/.test(card)
    && !PC.MORE.some(m => m.some(i => i.t === '차량 추가'))]); }
/* 전체 펼치기는 머리글 왼쪽 화살표 · 청구서 발행의 전체 선택은 머리글 체크박스 */
{ const TG = new Function(stub + bare + '; seedJuly(); return {PAY1,PAY2,PAY6,PRO3,CTR3,sel1,set tab3(v){tab3=v;},set tab3c(v){tab3c=v;},set f1b(v){f1.b=v;}};')();
  TG.tab3 = '주차'; TG.tab3c = '원장'; TG.f1b = 'b1';
  const p1 = TG.PAY1(), hdr = (p1.match(/<div class="schr iss hd">[\s\S]*?<\/div>/) || [''])[0];
  const pick = /class="cb[^"]*" title="발행 대기 전체 선택" onclick="pickAll\(true\)"/.test(hdr) && !/>전체 선택<\/button>/.test(p1) && !/선택 해제/.test(p1);
  const before = Object.keys(TG.sel1).filter(k => TG.sel1[k]).length;
  /* 전체 펼치기 · 접기는 버튼이 아니라 머리글 왼쪽 화살표 */
  const head = h => !/전체 (펼치기|접기)<\/button>/.test(h) && /<span class="tg [a-z]*" title="전체 펼치기"/.test(h);
  TG.tab3c = '청구·수납'; const cm = TG.CTR3('b1별관301호'); TG.tab3c = '원장';
  r6.push(['전체 펼치기 — 청구서 발행 · 미납 관리 · 수납 내역 · 계약 청구·수납 · 원장 모두 머리글 왼쪽 화살표(버튼 없음) · 청구서 발행 전체 선택은 머리글 체크박스(버튼 없음)',
    [p1, TG.PAY2(), TG.PAY6(), cm, TG.CTR3('b1본관801호')].every(head) && pick && before === 0]); }
/* 원장은 전체 펼치기 버튼 대신 머리글 왼쪽 화살표(줄 화살표와 같은 자리) */
{ const TL = new Function(stub + bare + '; seedJuly(); return {CTR3,set tab3c(v){tab3c=v;},set g3All(v){g3All=v;}};')();
  TL.tab3c = '원장'; const h0 = TL.CTR3('b1별관301호'); TL.g3All = true; const h1 = TL.CTR3('b1별관301호');
  const hd = h => (h.match(/<div class="schr led hd">[\s\S]*?<\/div>/) || [''])[0];
  r6.push(['원장 전체 펼치기 — 버튼 없음 · 머리글 날짜 칸 왼쪽 화살표(전체 펼치기) · 펼치면 돌아간 화살표(전체 접기)',
    !/전체 (펼치기|접기)<\/button>/.test(h0) && /<span class="tg " title="전체 펼치기"/.test(hd(h0)) && /<span class="tg op" title="전체 접기"/.test(hd(h1))]); }
/* 퇴거 ① 해지일이 청구일(8/19) 앞 — 저장하면 8월분 마지막 청구서를 바로 발행(고정액 1~17일 일할 + 08-17까지 연체료 · 정산 항목 없음)
   · 청구서 발행 화면엔 「해지 처리로 발행」 · 그 뒤로 연체료를 세지 않음 · 보증금 상계 한 번으로 받을 돈 0 → 4.2.3 · 18-5 · 확인요청 답변 질문 2 */
{ const PF = new Function(stub + bare + '; seedJuly(); return {termOpen,termSet,termSave,termHTML,openOffset,payConfirm,ledgerOf,feeUntil,BILLS,FEE_END,ISS,ISSUE,PAY1,get pm(){return pm;},set f1b(v){f1.b=v;}};')();
  const k = 'b1별관301호', f17 = PF.feeUntil(k, '2026-08-17');
  PF.termOpen(k); PF.termSet('out', '2026-08-17'); PF.termSet('why', '퇴거'); const th = PF.termHTML(); PF.termSave(true);
  const B8 = PF.BILLS.filter(i => i.k === k && i.ym === '2026-08' && !i.adhoc), get = n => (B8.find(i => i.n === n) || {}).amt;
  PF.f1b = 'b1'; const row = PF.ISSUE().find(c => c.k === k), p1 = PF.PAY1();
  const L = PF.ledgerOf(k), due0 = L.bal.매출채권;
  PF.openOffset(k); const amt = PF.pm.amt; PF.payConfirm();
  r6.push([`퇴거 ① 해지일 08-17(청구일 앞) — 저장하면 8월분 마지막 청구서 바로 발행: 임대료 1,900,161 · 고정관리비 735,935(17/31일 일할) · 연체료 ${f17.toLocaleString()}(08-17까지) · 정산 항목 없음 · 패널 「메일 보내고 해지 처리」 · 청구서 발행 화면 「해지 처리로 발행」 · 정리일 08-17 뒤로 안 셈 · 보증금 상계 한 번으로 받을 돈 0`,
    f17 > 38521 && /마지막 청구서/.test(th) && /메일 보내고 해지 처리/.test(th) && /메일 없이 해지 처리/.test(th) && /<b>17일<\/b> \/ 31일 일할/.test(th) && /연체 내역 보기/.test(th)
    && get('임대료') === 1900161 && get('고정관리비') === 735935 && get('연체료') === f17 && B8.length === 3 && PF.ISS[k].term && PF.ISS[k].mail
    && row.st === '발행 완료' && row.lines.every(l => l.st === '약정' || l.fee) && /해지 처리로 발행/.test(p1)
    && PF.FEE_END[k] === '2026-08-17' && PF.feeUntil(k, '2026-08-31') === 0
    && due0 === 5176383 + 1900161 + 735935 + f17 && amt === due0 && PF.ledgerOf(k).bal.매출채권 === 0]); }
/* 해지 처리 없이 끝난 계약 — 해지 메뉴가 열리고 만기 종료 · 해지일 = 종료일(잠김) · 마감한 달이라 청구는 그대로 · 연체료는 종료일 뒤로 안 셈 → 확인요청 답변 질문 3 */
{ const EN = new Function(stub + bare + '; seedJuly(); return {ctrMore,termOpen,termHTML,lateCalc,CTRS,ckey,MORE,get tm(){return tm;}};')();
  const c = EN.CTRS.find(x => x.b === 'b2' && x.ten === '리틀브릿지'), k = EN.ckey(c); EN.MORE.length = 0; EN.ctrMore(c, k);
  const it = EN.MORE.flat().find(i => i.t === '해지'); EN.termOpen(k); const h = EN.termHTML();
  r6.push(['해지 처리 없이 끝난 계약(리틀브릿지) — 해지 메뉴 열림 · 만기 종료 · 해지일 = 종료일 2025-01-31(잠김) · 「해지일이 마감한 달」 · 버튼 하나',
    c.st === '종료됨' && it && !it.off && EN.tm.type === '만기 종료' && EN.tm.out === '2025-01-31' && /disabled>/.test(h) && /해지일이 마감한 달/.test(h) && !/메일 보내고 해지 처리/.test(h)]); }
/* 해지 달 임대료 · 고정관리비는 일할 기본값을 담당자가 고칠 수 있다 · 연체료 옆 「연체 내역 보기」 → 4.2.3 · 질문 1 */
{ const PE = new Function(stub + bare + '; seedJuly(); return {termOpen,termSet,termSave,termHTML,BILLS,feeUntil,get tm(){return tm;}};')();
  const k = 'b1별관301호'; PE.termOpen(k); PE.termSet('out', '2026-08-17'); PE.termSet('why', '퇴거');
  const h0 = PE.termHTML(); PE.tm.feeOpen = true; const h1 = PE.termHTML(); PE.tm.fix['임대료'] = '1,700,000'; const h2 = PE.termHTML(); PE.termSave(false);
  const r = PE.BILLS.find(i => i.id === '2026-08|별관301호|임대료');
  r6.push(['해지 달 금액 고치기 — 임대료(공급가액) 칸에 일할 기본값 1,727,419 · 1,700,000으로 고치면 「일할 기본값에서 고침」 · 마지막 청구서 임대료 1,870,000(부가세 170,000) · 연체 내역 보기를 누르면 달마다 구간 표 · 원상복구비 등 부가세 합계 문구 없음',
    /value="1,727,419"/.test(h0) && /연체 내역 보기/.test(h0) && /청구년월 · 기간/.test(h1) && /26\.06월분 · /.test(h1) && /일할 기본값 1,727,419원에서 고침/.test(h2)
    && r && r.sup === 1700000 && r.vat === 170000 && r.amt === 1870000 && !/\+ 부가세/.test(h0)]); }
/* 해지 패널 카드 — 정기 청구서처럼 건물 청구항목 탭에서 쓰는 항목을 모두 올린다(주차비 · 기간 모르는 항목 포함) · 체크를 풀면 뺀다 · 연체료를 빼면 감면 */
{ const TC = new Function(stub + bare + '; seedJuly(); return {termOpen,termSet,termSave,termHTML,unbilled,BILLS,CTRS,FEE_CUT,get tm(){return tm;}};')();
  const k = 'b1별관301호', c = TC.CTRS.find(x => x.b === 'b1' && x.no === '별관301호'), U = TC.unbilled(c, '2026-08-17', 'now');
  TC.termOpen(k); TC.termSet('out', '2026-08-17'); TC.termSet('why', '퇴거'); TC.tm.est.parking = '50000'; TC.tm.est.elec = '300000'; TC.tm.off.elec = true; TC.tm.off['연체료'] = true;
  const h = TC.termHTML(); TC.termSave(false);
  const B = TC.BILLS.filter(i => i.k === k && (i.ym === '2026-08' || i.adhoc));
  r6.push(['해지 패널 카드 — 청구항목 탭 항목 전부(전기 · 수도 · 전력기금 · TV수신료 · 주차비 08-01~08-17 · 교통유발부담금 · 정화조청소비는 기간 없음) · 임대료 체크 잠김 · 체크 푼 전기요금은 발행 안 됨 · 주차비 퇴거 예상분 발행 · 연체료 빼면 청구 안 하고 정리일만 08-17(감면)',
    U.map(u => u.n).join() === '전기요금,수도요금,전력기금,TV수신료,주차비,교통유발부담금,정화조청소비' && U.find(u => u.n === '주차비').from === '2026-08-01' && !U.find(u => u.n === '정화조청소비').from
    && /계약 약정액이라 뺄 수 없습니다/.test(h) && /이번 회차 고지서 없음/.test(h)
    && !B.some(i => /전기요금 퇴거 예상분/.test(i.n)) && B.some(i => i.n === '주차비 퇴거 예상분' && i.sup === 50000)
    && !B.some(i => i.fee) && TC.FEE_CUT[k] === '2026-08-17']); }
/* 퇴거 ③ 8월 청구서를 이미 발행한 뒤 해지 — 청구서는 그대로, 임대료 · 고정관리비 일할 차이를 청구 감액 + 정리일 다음날 ~ 해지일 연체료 청구 한 건 → 확인요청 답변 질문 1 */
{ const PA = new Function(stub + bare + '; seedJuly(); return {issue1,termOpen,termSet,termSave,termHTML,BILLS,CUTS,FEE_CUT,feeUntil,ledgerOf,set f1b(v){f1.b=v;}};')();
  const k = 'b1별관301호'; PA.f1b = 'b1'; PA.issue1([k]);
  const rent = PA.BILLS.find(i => i.k === k && i.ym === '2026-08' && i.n === '임대료'), fAdd = PA.feeUntil(k, '2026-08-25');
  PA.termOpen(k); PA.termSet('out', '2026-08-25'); PA.termSet('why', '퇴거'); const th = PA.termHTML(); PA.termSave(false);
  const cr = PA.CUTS.find(x => x.id === rent.id), fb = PA.BILLS.find(i => i.id === `fee|${k}|term`);
  /* 해지일이 발행일보다 앞이면 이미 넣은 해지일 뒤 연체료를 감액 */
  const PB = new Function(stub + bare + '; seedJuly(); return {issue1,termOpen,termSet,termSave,BILLS,CUTS,FEE_CUT,set f1b(v){f1.b=v;}};')();
  PB.f1b = 'b1'; PB.issue1([k]); PB.termOpen(k); PB.termSet('out', '2026-08-05'); PB.termSet('why', '퇴거'); PB.termSave(false);
  const lf = PB.CUTS.find(x => /해지일 뒤 연체료 \(08-06~08-09\)/.test(x.why));
  r6.push(['퇴거 ③ 발행 뒤 해지(08-25) — 임대료 3,465,000 → 25/31일 2,794,354 · 감액 670,646(공급가액 609,679 · 부가세 60,967 — 원래와 일할의 차이 그대로) · 연체료 청구 한 건(08-10~08-25 · 「해지 처리」) · 정리일 08-25 · 버튼은 「해지 처리」 하나 · 해지일 08-05면 이미 넣은 08-06~08-09 연체료를 감액',
    rent.amt === 3465000 && cr && cr.amt === 670646 && cr.sup === 609679 && cr.vat === 60967 && /해지 일할 \(08-26~31\)/.test(cr.why)
    && fb && fb.amt === fAdd && fAdd > 0 && /해지 처리/.test(fb.memo) && PA.FEE_CUT[k] === '2026-08-25' && /이미 발행/.test(th) && !/메일 보내고 해지 처리/.test(th)
    && lf && lf.amt > 0 && PB.FEE_CUT[k] === '2026-08-05']); }
/* 해지 때 청구서는 한 장 — now · reg: 퇴거 예상분을 그 달 정기 청구서에(now는 바로 · reg는 청구일에) · after: 퇴거 예상분 + 해지 연체료 청구를 해지 청구서 한 장으로 · 해지 청구서는 취소 안 됨 → 28 */
{ const G = (pre) => new Function(stub + bare + '; seedJuly(); return {issue1,termOpen,termSet,termSave,ISSUE,BILLS,ledgerOf,cancelWhyNot,set f1b(v){f1.b=v;},get tm(){return tm;}};')();
  const k = 'b1별관301호', grp = (X, k) => { const L = X.ledgerOf(k).rows.filter(r => r.type === '청구' && r.date === '2026-08-10'); return [...new Set(L.map(r => r.g))]; };
  const N = G(); N.termOpen(k); N.termSet('out', '2026-08-17'); N.termSet('why', '퇴거'); N.tm.est.elec = '300000'; N.tm.est.parking = '50000'; N.termSave(false);
  const gN = grp(N, k), lN = N.ISSUE().find(c => c.k === k).lines.filter(l => l.est);
  const R = G(); const k2 = 'b1본관501호'; R.termOpen(k2); R.termSet('out', '2026-08-20'); R.termSet('why', '이전'); R.tm.est.elec = '180000'; R.tm.est.water = '20000'; R.termSave(false);
  const aR = R.BILLS.filter(i => i.k === k2 && i.adhoc), gR = grp(R, k2), xR = R.ledgerOf(k2).rows.find(r => r.g === 'term|' + k2);
  const A = G(); A.f1b = 'b1'; A.issue1([k]); A.termOpen(k); A.termSet('out', '2026-08-25'); A.termSet('why', '퇴거'); A.tm.est.elec = '100000'; A.termSave(false);
  const gA = A.BILLS.filter(i => i.k === k && i.inv === 'term|' + k), xA = A.ledgerOf(k).rows.find(r => r.g === 'term|' + k), lR = R.ISSUE().find(c => c.k === k2).lines.filter(l => l.est);
  r6.push(['해지 때 청구서 한 장 — 8/17(바로 발행): 전기 · 주차비 퇴거 예상분이 마지막 청구서(08월분 청구서)에 실림 · 비정기 청구서 없음 · 8/20(청구일 뒤): 전기 · 수도 퇴거 예상분이 8/19 정기 청구서에 실림 · 저장 때 나가는 청구서 없음 · 발행 뒤 8/25: 연체료 청구 + 전기 퇴거 예상분이 해지 청구서 한 장 · 해지 청구서는 취소 안 됨',
    lN.length === 2 && !N.BILLS.some(i => i.k === k && i.adhoc) && gN.length === 1 && gN[0] === 'bill2026-08'
    && aR.length === 0 && gR.length === 0 && !xR && lR.length === 2 && xA && xA.ttl === '해지 청구서' && /해지 처리로 발행한 청구서/.test(A.cancelWhyNot('term', {k, date: '2026-08-10'}))
    && gA.length === 2 && gA.some(i => i.fee) && gA.some(i => /전기요금 퇴거 예상분/.test(i.n))]); }
/* 원장 — 청구서 안 항목은 배분 우선순위 순(임대료가 위 · 연체료가 맨 아래) · 항목명에 기간 없음 · 상계 패널은 남는 보증금을 보인다 */
{ const LO = new Function(stub + bare + '; seedJuly(); return {issue1,termOpen,termSet,termSave,ledgerOf,openOffset,setPm,payHTML,get pm(){return pm;},set f1b(v){f1.b=v;},get tm(){return tm;}};')();
  const k = 'b1별관301호'; LO.termOpen(k); LO.termSet('out', '2026-08-17'); LO.termSet('why', '퇴거'); LO.tm.est.parking = '50000'; LO.termSave(false);
  const g = LO.ledgerOf(k).rows.filter(r => r.g === 'bill2026-08' && r.type === '청구').reverse();   /* 화면 순서(최근이 위) */
  const k2 = 'b1본관501호'; LO.f1b = 'b1'; LO.issue1([k2]); const g2 = LO.ledgerOf(k2).rows.filter(r => r.g === 'bill2026-08').reverse();
  LO.openOffset(k); const dep = LO.ledgerOf(k).bal.임대보증금; LO.setPm('amt', '100000'); const h = LO.payHTML();
  r6.push(['원장 청구서 안 순서 — 해지 마지막 청구서 · 8월 정기 청구서 모두 임대료가 맨 위 · 연체료 맨 아래 · 「주차비 퇴거 예상분」 이름에 기간 없음 · 상계 100,000원이면 남는 보증금 = 잔액 − 100,000',
    g[0].item.endsWith('임대료') && g.at(-1).item.endsWith('연체료') && g.some(r => r.item.endsWith('주차비 퇴거 예상분')) && !g.some(r => /\(08\./.test(r.item))
    && g2[0].item.endsWith('임대료') && g2.every((r, i) => !i || (g2[i - 1].pr || 0) <= (r.pr || 0))
    && h.includes(`상계 후 보증금</span><b>${(dep - 100000).toLocaleString('ko-KR')}원</b>`) && /상계 후 미납/.test(h) && !/을 상계하면/.test(h)]); }
/* 해지 연체료는 줄일 수 있다(계산값보다 많게는 안 됨) — now: 마지막 청구서 연체료 · after: 연체료 청구 · 정리일은 해지일 · 보증금 반환은 마감한 달 날짜 막힘 */
{ const T = () => new Function(stub + bare + '; seedJuly(); return {issue1,termOpen,termSet,termSave,termHTML,ISSUE,BILLS,FEE_CUT,feeUntil,openDepRet,drSet,drHTML,drConfirm,DEP_RET,set f1b(v){f1.b=v;},get tm(){return tm;}};')();
  const k = 'b1별관301호';
  const N = T(); const full = N.feeUntil(k, '2026-08-17'); N.termOpen(k); N.termSet('out', '2026-08-17'); N.termSet('why', '퇴거'); N.tm.fee = '10000'; const h = N.termHTML(); N.termSave(false);
  const fN = N.BILLS.find(i => i.k === k && i.ym === '2026-08' && i.fee);
  const B = T(); B.termOpen(k); B.termSet('out', '2026-08-17'); B.termSet('why', '퇴거'); B.tm.fee = String(full + 50000); B.termSave(false);
  const fB = B.BILLS.find(i => i.k === k && i.ym === '2026-08' && i.fee);
  const A = T(); A.f1b = 'b1'; A.issue1([k]); A.termOpen(k); A.termSet('out', '2026-08-25'); A.termSet('why', '퇴거'); A.tm.fee = '5000'; A.termSave(false);
  const fA = A.BILLS.find(i => i.id === `fee|${k}|term`);
  const D = T(); D.openDepRet(k); D.drSet('amt', '1000'); D.drSet('date', '2026-07-31'); const dh = D.drHTML(); D.drConfirm();
  r6.push(['해지 연체료 줄이기 — 8/17 계산값 대신 10,000원(「감면」 표시) · 정리일 08-17 · 계산값보다 많이 넣으면 계산값 · 발행 뒤 8/25 연체료 청구 5,000원 · 보증금 반환 「보낸 날」 7/31(마감한 달)은 막힘',
    full > 10000 && /에서 [0-9,]+원 감면/.test(h) && fN && fN.amt === 10000 && N.FEE_CUT[k] === '2026-08-17' && fB && fB.amt === full
    && fA && fA.amt === 5000 && /7월은 마감했습니다/.test(dh) && !D.DEP_RET.length]); }
/* 원장 — 상계 수납 한 건 안의 항목은 배분 순서대로 위에서 아래(오래된 달 → 임대료 · 고정관리비 → … ) · 미납이 안 남으면 「상계 후 미납」 줄 없음 */
{ const OS = new Function(stub + bare + '; seedJuly(); return {termOpen,termSet,termSave,issueAdhoc,openOffset,setPm,payHTML,payConfirm,ledgerOf,get pm(){return pm;},get tm(){return tm;}};')();
  const k = 'b1별관301호'; OS.termOpen(k); OS.termSet('out', '2026-08-17'); OS.termSet('why', '퇴거'); OS.tm.est.elec = '100000'; OS.termSave(false);
  OS.issueAdhoc(k, '원상복구비', 1100000, '세금계산서', '퇴거', null, 1000000, 100000); OS.openOffset(k); const full = OS.pm.amt; const h = OS.payHTML(); OS.payConfirm();
  const P = OS.ledgerOf(k).rows.filter(r => r.type === '수납' && r.hand).reverse();   /* 화면 순서 */
  const seq = P.map(r => r.item), iR = seq.findIndex(x => /08월분 임대료/.test(x)), iF = seq.findIndex(x => /08월분 고정관리비/.test(x)), iE = seq.findIndex(x => /08월분 전기요금/.test(x)), iO = seq.findIndex(x => x.endsWith('원상복구비'));
  r6.push(['원장 상계 수납 순서 — 배분 순서대로 위에서 아래(이월 미납액 → 8월분 임대료 → 고정관리비 → 전기요금 퇴거 예상분 → 원상복구비) · 전액 상계면 「상계 후 미납」 줄 없음',
    full > 0 && !/상계 후 미납/.test(h) && /상계 후 보증금/.test(h) && seq[0] === '이월 미납액' && iR > 0 && iR < iF && iF < iE && iE < iO]); }
/* 과납 환불 취소 — 원래 줄은 「취소됨」으로 남고 「환불 취소」 줄이 더해진다 · 과납이 돌아온다 · 사유 없이 */
{ const RF = new Function(stub + bare + '; seedJuly(); addCut("2026-07|본관101호|수도요금",18000,"2026-08-07","7월 수도 검침값 입력 오류"); return {overOf,ledgerOf,openRefund,ovSet,ovConfirm,CTR3,LEDG,ledMore,ledRec,cancelRec,set tab3c(v){tab3c=v;}};')();
  const k = 'b1본관101호', o0 = RF.overOf(k); RF.openRefund(k); RF.ovSet('amt', '10000'); RF.ovConfirm(); const o1 = RF.overOf(k);
  RF.tab3c = '원장'; RF.CTR3(k); const x = Object.values(RF.LEDG).find(g => g.type === '환불'), mm = x ? RF.ledMore(x).map(m => m.t + (m.off ? '×' : '')).join() : '';
  const R0 = RF.ledRec(x), noWhy = true, ok = RF.cancelRec(R0.kind, R0.rec, '');
  const L = RF.ledgerOf(k).rows, orig = L.find(r => r.type === '환불'), cx = L.find(r => r.type === '환불 취소');
  r6.push(['과납 환불 취소 — 원장 환불 줄 ⋮ 상세 · 취소(사유 없이) · 취소하면 원래 줄은 「취소됨」으로 남고 「환불 취소」 10,000 줄 추가 · 과납 18,000으로 돌아옴',
    o0 === 18000 && o1 === 8000 && mm === '상세,취소' && noWhy && ok && orig && orig.cxd && cx && cx.dec === 10000 && RF.overOf(k) === 18000]); }
/* 원장 기간 지정 · 명세서 보내기 — 기간 지정이면 그 기간 줄만 · 명세서는 기간의 시작 · 끝 잔액(받을 돈 · 보증금) · 담당자에게 메일 · 이력에 남음 */
{ const SM = new Function(stub + bare + '; seedJuly(); return {CTR3,ledgerOf,stOpen,stSet,stHTML,stSend,stSum,setF3,CLOG,billTo,CTRS,MAIL_LOG,mailTab,mailOfC,set tab3c(v){tab3c=v;}};')();
  const k = 'b1별관301호', L = SM.ledgerOf(k); SM.tab3c = '원장';
  SM.setF3('from', '2026-07-11'); const h = SM.CTR3(k); SM.stOpen(k); const h0 = SM.stHTML();
  SM.setF3('from', '2026-07-01'); SM.setF3('to', '2026-07-31'); SM.stOpen(k); const h1 = SM.stHTML(); SM.setF3('from', ''); SM.setF3('to', ''); const he = SM.CTR3(k); const S = SM.stSum(k, '2026-07-01', '2026-07-31'), A = SM.stSum(k, '2000-01-01', '2026-08-10');
  const pre = L.rows.filter(r => r.acc === '매출채권' && r.date < '2026-07-01').at(-1), last = L.rows.filter(r => r.acc === '매출채권' && r.date <= '2026-07-31').at(-1);
  const c0 = (SM.CLOG[k] || []).length; SM.stSend(); const lg = SM.MAIL_LOG.at(-1), noLog = (SM.CLOG[k] || []).length === c0, tab = SM.mailTab(SM.mailOfC(k), 'mc' + k);
  r6.push(['명세서 보내기 — 원장 탭 달력에서 고른 기간 그대로(07-11 ~ 오늘 · 7/1 ~ 7/31 · 비우면 「전체 기간」) · 패널에는 기간 칸 없음 · 시작 잔액 = 6월 끝 잔액 · 끝 잔액 = 7/31 잔액 · 전체 기간 끝 잔액 = 지금 잔액(받을 돈 · 보증금) · 보내면 발송 내역 · 계약 상세 발송 탭에 원장 명세서(변경 이력에는 안 남음)',
    /2026-07-11 ~ 2026-08-10<span class="rcv">/.test(h) && /전체 기간<span class="rcv">/.test(he) && /2026-07-11 ~ 2026-08-10 <span/.test(h0) && /2026-07-01 ~ 2026-07-31 <span/.test(h1) && !/type="date"/.test(h1)
    && S.매출채권.open === pre.bal && S.매출채권.close === last.bal && A.매출채권.close === L.bal.매출채권 && A.임대보증금.close === L.bal.임대보증금
    && SM.billTo(SM.CTRS.find(c => c.no === '별관301호' && c.b === 'b1')).length > 0 && lg && lg.kind === '원장 명세서' && (lg.ks || []).includes(k) && noLog && /<td>원장 명세서<\/td>/.test(tab) && /<th>발송일시<\/th>/.test(tab)]); }
/* 수납 현황 — 오늘 기준 건물마다 확인 필요 입금 · 미납(계약 수) · 연체료 · 과납 · 최근 30일 수납액 · 칸을 누르면 그 건물을 고른 채로 이동 */
{ const SU = new Function(stub + bare + '; seedJuly(); return {PAY14,suOf,suGo,CTRS,arrears,f2,RC,get CUR(){return typeof CUR!=="undefined"?CUR:null;}};')();
  const h = SU.PAY14(), b1 = SU.suOf('b1'), A = SU.CTRS.filter(c => c.b === 'b1').map(SU.arrears).filter(a => a.due > 0 || a.fee > 0);
  SU.suGo('b2', 'pay-2'); const toB2 = SU.f2.b === 'b2'; SU.suGo('b1', 'pay-13'); const toB1 = SU.RC.f.b === 'b1';
  r6.push(['수납 현황 PAY-14 — 카리나빌딩 미납 = 미납 관리 합계(5,176,383 · 2개 계약) · 연체료 · 최근 30일 수납액 > 0 · 미납 칸 → 미납 관리(그 건물) · 확인 필요 입금 칸 → 입금 매칭(그 건물)',
    /<h1>수납 현황<\/h1><span class="sid">PAY-14/.test(h) && b1.due === A.reduce((a, x) => a + x.due, 0) && b1.due === 5176383 && b1.dueN === 2 && b1.fee === A.reduce((a, x) => a + x.fee, 0)
    && b1.paid > 0 && /최근 30일 수납액/.test(h) && toB2 && toB1]); }
/* 메뉴 그룹 이름 — 하위 화면에 있다가 누르면 그 그룹의 첫 화면(청구 현황 · 수납 현황)으로 간다 · 첫 화면에서 누르면 접고 펼친다 */
{ const NV = new Function(stub + bare + '; return {toggleG,OPEN,loc:location};')();
  NV.loc.hash = '#/pay-1'; NV.toggleG('청구'); const a = NV.loc.hash;
  NV.loc.hash = '#/pay-13'; NV.toggleG('수납'); const b = NV.loc.hash;
  NV.loc.hash = '#/pay-12'; NV.OPEN['청구'] = true; NV.toggleG('청구'); const c = NV.loc.hash, folded = !NV.OPEN['청구'];
  r6.push(['메뉴 그룹 이름 — 청구서 발행에서 「청구 관리」 → 청구 현황 · 입금 매칭에서 「수납 관리」 → 수납 현황 · 청구 현황에서 「청구 관리」 → 그대로 두고 접힘',
    a === '#/pay-12' && b === '#/pay-14' && c === '#/pay-12' && folded]); }
/* 은행 자동 수집 — 7월 입금 중 등록된 입금자명은 시스템이 자동 확정 · 8월 미매칭 입금 1건은 청구서 발행 · 수납 현황에 보임 → 24 */
{ const AU = new Function(stub + bare + '; seedJuly(); return {RC,BANKS,PAY1,PAY13,PAY14,suOf,rcOpenB,ledgerOf,setRC,set f1b(v){f1.b=v;}};')();
  const D7 = AU.BANKS['2026-07'].dep.map(d => AU.RC.dec[d.no]).filter(x => x && x.done), nAuto = D7.filter(x => x.done.auto && x.done.by === '시스템').length, nHand = D7.filter(x => !x.done.auto).length;
  const autoNo = AU.BANKS['2026-07'].dep.find(d => (AU.RC.dec[d.no] || {}).done && AU.RC.dec[d.no].done.auto).no;
  AU.setRC('ym', '2026-07'); AU.RC.cur = autoNo; const h7 = AU.PAY13();
  AU.f1b = 'b1'; const h1 = AU.PAY1(), w = AU.suOf('b1').wait;
  AU.setRC('ym', '2026-08'); const h8 = AU.PAY13();
  const h9 = h8;
  r6.push(['은행 자동 수집 — 7월 입금 ' + nAuto + '건 자동 확정(시스템) · 나머지 ' + nHand + '건 담당자 · 확정 패널은 짧게 「07-25 10:16 · 자동 확정(등록된 입금자명)」(전체는 마우스를 올리면 · 계좌 하나인 건물은 계좌 생략) · 마지막 수집 시각 · 8월 미래상사 미매칭 1건 → 청구서 발행 안내 · 수납 현황 1건',
    nAuto > 0 && nHand > 0 && />07-\d\d \d\d:\d\d · 자동 확정\(등록된 입금자명\)<\/span>/.test(h7) && /title="[^"]*자동 수집/.test(h7) && !/계좌이체 · 입금 계좌/.test(h7.replace(/title="[^"]*"/g, '')) && /거래내역 <b[^>]*>08-10 09:00<\/b>까지/.test(h7)
    && /미매칭 입금 1건이 있습니다/.test(h1) && /발행은 막지 않습니다/.test(h1) && w === 1 && /미래상사/.test(h8)]); }
/* 연체료 일부 감면 — 청구서에 들어간 연체료 줄을 청구 감액으로 줄인다(일반내역서 · 부가세 없음) → 18-2 */
{ const CF = new Function(stub + bare + '; seedJuly(); return {fixOpen,fxSet,fxConfirm,fixHTML,ledgerOf,cutBills};')();
  const k = 'b1별관301호', can = CF.cutBills(k).some(i => i.reg && i.amt === 29911);
  CF.fixOpen(k, 'cut'); CF.fxSet('item', '연체료'); CF.fxSet('amt', '10000'); CF.fxSet('why', '감면 요청'); const h = CF.fixHTML(); CF.fxConfirm();
  const L = CF.ledgerOf(k);
  r6.push(['연체료 일부 감면 — 7월 청구서의 연체료 29,911을 청구 감액 10,000 · 원장 「감액」 · 부가세 없음 · 받을 돈 5,166,383',
    can && /일반내역서/.test(h) && L.rows.some(r => r.type === '감액' && r.dec === 10000 && /연체료/.test(r.item) && !r.vat) && L.bal.매출채권 === 5176383 - 10000]); }
/* 보증금 상계에서 연체료 포함 — 상계일까지가 연체료 청구 한 건(비과세)이 되고 상계일이 정리일 · 상계 취소하면 함께 취소 · 정리일 되돌림 → 18-3 */
{ const GW = new Function(stub + bare + '; seedJuly(); return {openOffset,setPm,payConfirm,payHTML,feeUntil,FEE_CUT,BILLS,ledgerOf,CTR3,MORE,LEDG,lcxOpen,lcxConfirm,lcxHTML,get lcx(){return lcx;},get pm(){return pm;},set tab3c(v){tab3c=v;}};')();
  const k = 'b1별관301호', f0 = GW.feeUntil(k, '2026-08-10');
  GW.openOffset(k); const h0 = GW.payHTML(), a0 = GW.pm.amt; GW.setPm('fee', true); const h1 = GW.payHTML(), a1 = GW.pm.amt; GW.payConfirm();
  const fb = GW.BILLS.find(i => i.fee && !i.reg && i.k === k), L = GW.ledgerOf(k);
  const got = fb && fb.amt === 38521 && GW.FEE_CUT[k] === '2026-08-10' && GW.feeUntil(k, '2026-08-31') === 0 && L.bal.매출채권 === 0
    && L.rows.some(r => r.type === '청구' && /연체료 \(08-10까지\) · 보증금 상계/.test(r.item) && r.vat === 0);
  GW.tab3c = '원장'; GW.MORE.length = 0; GW.CTR3(k);
  const key = Object.keys(GW.LEDG).filter(x => x.startsWith('paym')).pop(); GW.lcxOpen(key); const ch = GW.lcxHTML(); GW.lcx.why = '잘못 받음'; GW.lcxConfirm();
  const L2 = GW.ledgerOf(k), back = !GW.BILLS.some(i => i.fee && !i.reg) && GW.FEE_CUT[k] === '2026-07-18' && GW.feeUntil(k, '2026-08-10') === f0
    && L2.bal.매출채권 === 5176383 && L2.rows.some(r => r.type === '청구 취소' && /연체료 \(08-10까지\)/.test(r.item));
  r6.push(['연체료 포함 — 보증금 상계 기본은 미납만(5,176,383) · 연체료 포함 체크하면 받을 금액 5,214,904(+38,521) · 확정하면 연체료 청구 한 줄(08-10까지 · 부가세 0) · 정리일 08-10 · 받을 돈 0 · 상계 취소하면 연체료 청구도 취소 · 정리일 7/18로 되돌림',
    a0 === 5176383 && /<span class="fk">연체료 포함<i class="tip"/.test(h0) && /켜면 연체료 청구가 추가됩니다/.test(h0) && /확정하면 연체료 청구 38,521원이 원장에 추가됩니다/.test(h1) && /오늘 기준/.test(h0) && !/청구 전/.test(h0) && a1 === 5176383 + 38521 && /class="cb on"/.test(h1)
    && got && /함께 받은 연체료 청구도 취소/.test(ch) && back]); }
/* 비정기 청구에는 연체료를 붙이지 않는다 — 엘리베이터 사용료를 청구 추가해도 그 달 연체료는 그대로(정기 청구만 센다) */
{ const NF = new Function(stub + bare + '; seedJuly(); return {issueAdhoc,lateCalc,BILLS};')();
  const k = 'b1별관301호', f0 = NF.lateCalc(k, '2026-08', '2026-10-31').fee;
  NF.issueAdhoc(k, '엘리베이터 사용료', 220000, '세금계산서', '이사', null, 200000, 20000);
  const ad = NF.BILLS.find(i => i.adhoc && i.k === k), f1 = NF.lateCalc(k, ad.ym, '2026-10-31').fee;
  r6.push(['비정기 청구에는 연체료 없음 — 엘리베이터 사용료 220,000을 청구 추가해도 8월분은 정기 청구 발행 전이라 연체료 0 · 정기 청구가 있는 7월분은 연체료 있음', ad.ym === '2026-08' && f0 === 0 && f1 === 0 && NF.lateCalc(k, '2026-07', '2026-10-31').fee > 0]); }
/* 보증금 예치 · 반환 취소 — 원장 ⋮ › 취소 · 잔액이 0 아래로 내려가는 예치 취소는 잠김(먼저 반환 취소) · 계약 보증금(예시값)은 마감한 달이라 잠김 */
{ const DX = new Function(stub + bare + '; seedJuly(); return {openDepIn,diSet,diConfirm,openDepRet,drSet,drConfirm,ledgerOf,CTR3,MORE,LEDG,lcxOpen,lcxConfirm,get lcx(){return lcx;},get dr(){return dr;},set tab3c(v){tab3c=v;}};')();
  const k = 'b1별관301호', b0 = DX.ledgerOf(k).bal.임대보증금;
  DX.openDepIn(k); DX.diSet('amt', 5000000); DX.diConfirm();
  DX.openDepRet(k); DX.drSet('amt', b0 + 1000000); DX.drSet('why', '다른 계약 몫'); DX.drConfirm();
  const ui = () => { DX.tab3c = '원장'; DX.MORE.length = 0; DX.CTR3(k); const ks = Object.keys(DX.LEDG);
    const kd = ks.find(x => x.startsWith('di')), kr = ks.find(x => x.startsWith('dr')), k0 = ks.find(x => x.startsWith('dep|'));
    const off = key => (DX.MORE.flat().find(i => i.go === `lcxOpen('${key}')`) || {}).off; return {kd, kr, k0, off}; };
  let u = ui(); const lock = /0 아래/.test(u.off(u.kd) || '') && /마감한 달/.test(u.off(u.k0) || '') && u.off(u.kr) === '';
  DX.lcxOpen(u.kr); DX.lcx.why = '반환 잘못 기록'; DX.lcxConfirm();
  u = ui(); const open = u.off(u.kd) === ''; DX.lcxOpen(u.kd); DX.lcx.why = '다른 임차인 돈'; DX.lcxConfirm();
  const L = DX.ledgerOf(k);
  r6.push(['보증금 예치 · 반환 취소 — 원장 ⋮ › 취소 · 잔액이 0 아래로 가는 예치 취소는 잠김 · 반환을 먼저 취소하면 풀림 · 보증금 예치 취소 · 보증금 반환 취소 줄 · 잔액 원래대로 · 계약 보증금(예시값)은 마감한 달이라 잠김',
    lock && open && L.bal.임대보증금 === b0 && L.rows.some(r => r.type === '보증금 예치 취소' && r.dec === 5000000) && L.rows.some(r => r.type === '보증금 반환 취소' && r.inc === b0 + 1000000)]); }
/* 원장은 한 표 — 머리글 하나 · 위 받을 돈 · 빈 줄 · 아래 보증금 · 같은 칸(계정 칸 · 계정 필터 · 표 이름 없음) · 받을 돈은 10묶음씩 페이지 */
{ const LX = new Function(stub + bare + '; seedJuly(); return {CTR3,openOffset,payConfirm,issueAdhoc,hp,set tab3c(v){tab3c=v;}};')();
  LX.tab3c = '원장'; const k = 'b1별관301호'; LX.openOffset(k); LX.payConfirm(); const h = LX.CTR3(k).split('<div class="hint">')[0].replace(/<select[\s\S]*?<\/select>/g, '');   /* 필터 선택지 글자는 빼고 표만 본다 */
  const gap = h.indexOf('schr led gap'), A = h.slice(0, gap), B = h.slice(gap);
  const one = (h.match(/<div class="schr led hd">/g) || []).length === 1 && gap > 0 && !/<div>계정<\/div>/.test(h) && !/전체 계정/.test(h) && !/>받을 돈<|>보증금<span/.test(h);
  const split = /보증금상계 수납/.test(A) && !/>보증금 상계</.test(A) && />보증금 상계</.test(B) && />보증금 예치</.test(B) && !/>청구</.test(B);
  const few = !/hp\['l/.test(h);
  for (let i = 0; i < 8; i++) LX.issueAdhoc(k, '엘리베이터 사용료 ' + i, 11000, '세금계산서', '시험', null, 10000, 1000);
  const h2 = LX.CTR3(k).split('<div class="hint">')[0], A2 = h2.slice(0, h2.indexOf('schr led gap'));
  const pg = few && /hp\['lb1별관301호'\]=p/.test(h2) && (A2.match(/class="schr led grp"/g) || []).length === 10;
  r6.push(['원장 한 표 — 머리글 하나 · 위 받을 돈 · 빈 줄 · 아래 보증금 · 계정 칸 · 계정 필터 · 표 이름 없음 · 보증금 상계는 위엔 수납, 아래엔 상계 · 받을 돈 10줄 페이지', one && split && pg]); }
/* 청구서 발행 — 메일 체크박스·미납 조회 없음 · 발행을 누르면 메일 여부를 묻는다 · 더보기로 한 계약만 발행 */
{ const IA = new Function(stub + bare + '; seedJuly(); return {PAY1,issueAsk,issueGo,issueHTML,ISS,MORE,set f1b(v){f1.b=v;}};')();
  IA.f1b = 'b2'; IA.MORE.length = 0; const h = IA.PAY1();
  const m = IA.MORE.find(x => x[0].go === `issueAsk(['b2본관501호'])`);
  IA.issueAsk(['b2본관501호']); const ask = IA.issueHTML(); IA.issueGo(false);
  r6.push(['청구서 발행 — 메일 체크박스·미납 조회 없음 · 더보기 「청구서 발행」 · 「미리보기」 → 메일 여부 묻기 → 메일 없이 발행',
    !h.includes('메일 보내기') && !h.includes('미납 조회') && m && !m[0].off && m[1].t === '미리보기' && !m[1].off && !!m[2].off
    && /메일을 보내시겠습니까/.test(ask) && IA.ISS['b2본관501호'] && IA.ISS['b2본관501호'].mail === false]); }
/* 청구서 발행 전 달 — 마감한 달의 미납이 넘어간 다음 달 줄에 이월 미납액만, 마감 뒤 수납은 거기에 → 명세변경 20 */
{ const CY = new Function(stub + bare + '; seedJuly(); return {CTR3month,CTRS,ctrPay,openOffset,setPm,payConfirm};')();
  const k = 'b1별관301호', c = CY.CTRS.find(x => x.b === 'b1' && x.no === '별관301호');
  const h0 = CY.CTR3month(c, k), p8 = CY.ctrPay(k, '2026-08');
  CY.openOffset(k); CY.setPm('amt', 1000000); CY.payConfirm();
  const h1 = CY.CTR3month(c, k), q8 = CY.ctrPay(k, '2026-08');
  r6.push(['청구서 발행 전 달 — 비씨에이전시 6 · 7월분은 미납 그대로 · 8월분(청구서 발행 전) 줄에 이월 미납액 5,176,383 · 8/10 상계 100만이 8월분 줄에 붙어 미납 4,176,383',
    !/월분으로 이월/.test(h0) && CY.ctrPay(k, '2026-06').st === '미납' && /2026년 08월분/.test(h0) && /청구서 발행 전/.test(h0)
    && p8.st === '미납' && p8.carry.amt === 5176383 && q8.st === '부분납' && q8.carry.paid === 1000000 && q8.carry.due === 4176383 && /4,176,383/.test(h1)]); }
/* 연체료 중지 · 청구서 메일 받는 사람 → 명세변경 19 */
{ const CQ = new Function(stub + bare + '; seedJuly(); return {feeUntil,feeStop,feeToggle,CSET,CTR3month,CTR3sum,CTRS,CLOG,CPPL,pplOf,billTo,cx3Open,cx3Save,cx3HTML,openOffset,payHTML,issueAsk,issueHTML,issueGo,ISS,get cx3(){return cx3;},set f1b(v){f1.b=v;}};')();
  const k = 'b1별관301호', c = CQ.CTRS.find(x => x.b === 'b1' && x.no === '별관301호'), F = d => CQ.feeUntil(k, d);
  const f0 = F('2026-08-10'), f809 = F('2026-08-09'), sum0 = CQ.CTR3sum(c, k);
  CQ.feeToggle(k);
  const fa = F('2026-08-10'), fb = F('2026-08-31'), sum1 = CQ.CTR3sum(c, k), tab = CQ.CTR3month(c, k);
  CQ.openOffset(k); const pay = CQ.payHTML();
  r6.push(['연체료 중지 — 요약 › 임대정보 「연체료 부과」는 글자(부과 · 미부과), 바꾸기는 임대정보 수정 패널(K-33) · 오늘(08-10)부터 안 셈: 08-09까지만 · 08-31도 같음 · 꺼짐 · 「중지 2026-08-10부터」 · 청구·수납 탭 위 안내 · 상계 패널 안내 · 이력',
    /<dt>연체료 부과<\/dt><dd>부과</.test(sum0) && !/feeToggle|class="tgl/.test(sum0)
    && f0 === 38521 && CQ.feeStop(k) === '2026-08-10' && fa === f809 && fb === fa && fa < f0
    && /2026-08-10부터/.test(sum1) && /<dd>미부과/.test(sum1) && /연체료 중지 중 · 2026-08-10부터/.test(tab)
    && /연체료 중지 중\(08-10부터\)/.test(pay) && /연체료 부과 중지/.test(CQ.CLOG[k][0].sum)]);
  CQ.feeToggle(k); const same = !CQ.feeStop(k) && !CQ.CSET[k].off.length && F('2026-08-10') === f0 && /연체료 부과 재개/.test(CQ.CLOG[k][0].sum);
  CQ.CSET[k].off.push({from: '2026-08-01', to: '2026-08-20'});   /* 지난 중지 구간(8/1 중지 · 8/20 재개) */
  const g19 = F('2026-08-19'), g31 = F('2026-08-31');
  r6.push(['연체료 재개 — 같은 날 다시 켜면 중지가 없던 일 · 중지 구간(08-01~08-19)은 안 셈: 08-19까지 = 7/31까지 · 08-20부터 다시 셈',
    same && g19 === F('2026-07-31') && g31 > g19 && !/연체료 중지 중/.test(CQ.CTR3month(c, k))]);
  const def = CQ.billTo(c).length === 1 && CQ.billTo(c)[0] === CQ.pplOf(c)[0] && /<dt>청구 이메일<\/dt><dd>[^<]*@/.test(CQ.CTR3sum(c, k));
  CQ.cx3Open(k, 'ppl'); const ph = CQ.cx3HTML(); CQ.cx3.ppl[0].bill = false; CQ.cx3Save();
  const none = !CQ.billTo(c).length && /<dt>청구 이메일<\/dt><dd><span style="color:var\(--warn\)">미입력/.test(CQ.CTR3sum(c, k));
  CQ.f1b = 'b1'; CQ.issueAsk([k]); const ask = CQ.issueHTML(); CQ.issueGo(true);
  r6.push(['청구서 메일 — 기본은 대표 담당자 · 담당자 수정 패널에 「청구서 메일 받기」 체크 · 아무도 없으면 카드에 안내 · 발행 확인에 안내 · 「메일 보내고 발행」이어도 이 계약은 메일 안 보냄 · 발행은 됨',
    def && /청구서 메일/.test(ph) && /받기/.test(ph) && none && /받는 담당자가 없어/.test(ask) && CQ.ISS[k] && CQ.ISS[k].mail === false]); }
/* 건물 등록 — 빠진 필수 항목은 막힘 · 지분 합계 100% · 별칭 중복 막힘 · 저장하면 목록에 생기고 상세가 열림 */
{ const NB = new Function(stub + bare + '; return {PRO2,PRO3,nbSave,nbMissing,BUILDINGS,get nb(){return nb;},set tab3(v){tab3=v;}};')();
  NB.PRO2(); NB.nbSave(); const blocked = NB.BUILDINGS.length === 2 && NB.nbMissing().some(m => /건물명/.test(m)) && /class="ferr"/.test(NB.PRO2());
  Object.assign(NB.nb, {name:'윈터타워', alias:'카리나', kind:'오피스빌딩', addr:'서울특별시 마포구 독막로 1', bm:'전월', bd:'25일', dm:'당월', dd:'1일', rb:'하나은행', ra:'123-456', rn:'윈터'});
  Object.assign(NB.nb.owners[0], {biz:'214-07-63390', n:'윈터', kind:'개인사업자', email:'winter@example.com', tel:'010-0000-0000', share:'60'});
  const dup = NB.nbMissing().some(m => /이미 쓰는 건물별칭/.test(m)), share = NB.nbMissing().some(m => /100%/.test(m));
  NB.nb.alias = '윈터'; NB.nb.owners.push({biz:'105-81-42117', n:'카리나', kind:'개인사업자', email:'karina@example.com', tel:'010-0000-0001', share:'40'}); NB.nb.dong = [{n:'본관',up:'10',down:'2'},{n:'별관',up:'3',down:'0'}]; NB.nb.pkUp = '5'; NB.nb.pkDown = '20'; NB.nb.pkMech = '0'; NB.nb.gross = '12000'; NB.nb.area = '9000';
  NB.nbSave(); const b = NB.BUILDINGS.at(-1); NB.tab3 = '요약'; const h = NB.PRO3(b.id);
  r6.push(['건물 등록 — 필수 빠지면 막힘 · 별칭 중복 · 지분 100% · 저장 → 동 2개 · 주차 25면 · 관리비 계좌 = 임대료 계좌 · 상세 열림(위탁운영계약 없음)',
    blocked && dup && share && NB.BUILDINGS.length === 3 && b.alias === '윈터' && b.dong.length === 2 && b.park === 25
    && b.feeAcct === '하나은행 123-456' && b.owners.length === 2 && /위탁운영계약이 없습니다/.test(h)]); }
/* 계약 상세 주차정보 · 냉난방기 — 등록 차량은 건물 주차 탭과 같은 기록 · 계약 상세에서 차량 추가 · 냉난방기 구분 없으면 저장 안 됨 */
{ const CP = new Function(stub + bare + '; seedJuly(); return {CTR3,vehOpen,vehSave,vehOf,chvOpen,cx3Save,CHVAC,get vh(){return vh;},get cx3(){return cx3;}};')();
  const h = CP.CTR3('b1본관801호'), four = CP.vehOf('b1본관801호').length === 4;
  CP.vehOpen('b1', 0, 'b1본관801호'); Object.assign(CP.vh, {plate:'90하1111', own:'시험', tel:'010-0000-0000', loc:'지하', fee:'월정액'}); CP.vehSave();
  const added = CP.vehOf('b1본관801호').length === 5;
  CP.chvOpen('b1본관401호'); CP.cx3Save(); const noT = !CP.CHVAC['b1본관401호'];
  Object.assign(CP.cx3.hv[0], {n:'시스템에어컨', q:'3', t:'임차인 설치'}); CP.cx3.hv.push({n:'벽걸이', q:'1', t:'임대인 설치', m:''}); CP.cx3Save();
  const hv = CP.CHVAC['b1본관401호'] && CP.CHVAC['b1본관401호'].length === 2 && CP.CHVAC['b1본관401호'][0].q === 3;
  r6.push(['계약 상세 — 주차정보에 등록 차량 4대 · 계약 상세에서 차량 추가(계약 고정) → 5대 · 냉난방기 여러 줄(종류 · 대수 · 소유) · 소유 없으면 저장 안 됨',
    four && /<dt>등록 차량<\/dt>/.test(h) && h.indexOf('<dt>무료 주차 대수') < h.indexOf('<dt>등록 차량') && !/철거·원상복구를 누가/.test(h) && /냉난방기/.test(h) && /임차인 설치/.test(h) && added && noT && hv]); }
/* 청구일·납부마감일 규칙 — 청구년월 기준 전월·당월·익월 + N일·말일 */
{ const DR = new Function(stub + bare + '; return {dayRule};')().dayRule;
  r6.push(['청구일·납부마감일 — 7월분: 전월 25일 = 6/25 · 당월 1일 = 7/1 · 당월 19일 = 7/19 · 당월 말일 = 7/31 · 익월 10일 = 8/10 · 2월분 당월 말일 = 2/28',
    DR('전월 25일','2026-07') === '2026-06-25' && DR('당월 1일','2026-07') === '2026-07-01' && DR('당월 19일','2026-07') === '2026-07-19'
    && DR('당월 말일','2026-07') === '2026-07-31' && DR('익월 10일','2026-07') === '2026-08-10' && DR('당월 말일','2027-02') === '2027-02-28']); }
/* 건물 운영상태 — 진행중 계약이 있으면 비운영중 못 함 · 사유 필수 · 비운영중이면 청구서 발행 잠김 · 다시 운영중 */
{ const BO = new Function(stub + bare + '; CTRS.filter(c=>c.b===\'b2\').forEach(c=>c.st=\'종료됨\'); return {bopOpen,bopOK,bOp,PAY1,MORE,get bo(){return bo;},set f1b(v){f1.b=v;}};')();
  BO.bopOpen('b1'); BO.bo.why = '대수선'; BO.bopOK(); const kept = BO.bOp('b1') === '운영중';
  BO.bopOpen('b2'); BO.bopOK(); const noWhy = BO.bOp('b2') === '운영중';
  BO.bo.why = '대수선 공사'; BO.bopOK(); const off = BO.bOp('b2') === '비운영중';
  BO.f1b = 'b2'; BO.MORE.length = 0; const h = BO.PAY1();
  BO.bopOpen('b2'); BO.bo.why = '공사 완료'; BO.bopOK();
  r6.push(['건물 운영상태 — 카리나빌딩(진행중 계약 있음)은 비운영중 불가 · 사유 없으면 안 바뀜 · 진행중 계약 없는 건물(시험용으로 뉴진스하우스 계약을 모두 종료) 비운영중 → 청구서 발행 잠김 · 다시 운영중',
    kept && noWhy && off && /비운영중인 건물입니다/.test(h) && BO.bOp('b2') === '운영중']); }
/* 일할 계산기 — 양 끝 포함 일수 · 몫을 줄인 뒤 원 미만 버림 · 절사 잔차는 일할하지 않은 계약에 다시 · 줄인 몫은 공실분 · 검증 일치 · 청구서 반영 */
{ const PR = new Function(stub + bare + '; return {prcOpen,prcApply,prcCalc,calc,M,BILL,ISSUE,daysIn,get prc(){return prc;}};')();
  const m = PR.M('elec'), b = PR.BILL.elec, R0 = PR.calc(m), r0 = R0.rows.find(r => r.no === '본관801호');
  PR.prcOpen('elec', '본관801호'); const pd = PR.daysIn(PR.prc.from, PR.prc.to);
  PR.prc.af = '2026-08-01'; PR.prc.at = '2026-08-09'; const got = PR.prcCalc(); PR.prcApply();
  const R1 = PR.calc(m), r1 = R1.rows.find(r => r.no === '본관801호');
  const want = Math.floor(b.supply * r0.ratio * 9 / 31) + Math.floor(b.vat * r0.ratio * 9 / 31);
  const h10 = (() => { const W = new Function(stub + bare + '; BILL.elec.pr = {"본관801호":{af:"2026-08-01",at:"2026-08-09",amt:null}}; BILL.elec.from="2026-07-10"; BILL.elec.to="2026-08-09"; pCode="elec"; return PAY10();')(); return W; })();
  const rk = R1.rows.find(r => r.rnd), line = PR.ISSUE().find(c => c.no === '본관801호').lines.find(l => l.n === '전기요금');
  const ex = Math.floor(25914.55 * 9 / 31) + Math.floor(2591.45 * 9 / 31);
  r6.push(['일할 계산 — 7/10~8/9 = 31일 · 8/1~8/9 = 9일 · 본관801호 공급가액·부가세 몫 × 9 ÷ 31 각각 버림 · 남는 원 단위는 일할이 있어도 부담 비율이 가장 큰 계약에 · 검증 일치 · 청구서 반영 · 예시 28,506원 → 8,275원',
    pd === 31 && got === want && r1.amt === want && (!rk || rk.no === R1.rows.reduce((x, r) => r.ratio > x.ratio ? r : x).no) && R1.diff === 0 && /<td>임대인 부담<\/td>/.test(h10)
    && R1.bill + R1.rows.filter(r => r.st !== '사용중').reduce((x, r) => x + r.amt, 0) + R1.cut === R1.total
    && R1.bill + R1.vac === R1.total && line.amt === want && ex === 8275]);
  PR.prcOpen('elec', '본관701호'); PR.prc.amt = '0'; PR.prc.why = '퇴거 때 추정액으로 받음'; PR.prcApply();
  const R2 = PR.calc(m), r2 = R2.rows.find(r => r.no === '본관701호');
  r6.push(['일할 계산 — 금액을 직접 0원으로 고치면 그대로 · 사유 남음 · 검증 일치', r2.amt === 0 && r2.pro.why === '퇴거 때 추정액으로 받음' && R2.diff === 0]); }
/* 퇴거 ② 해지일 8/20이면 8/19 정기 청구서가 일할 · 전기요금 08-10~08-20(11일)이 청구 전 기간 · 예상 금액은 비정기 청구서로 · 사유 없으면 안 됨 */
{ const TM = new Function(stub + bare + '; seedJuly(); return {termOpen,termSave,unbilled,TERMS,BILLS,CTRS,termHTML,ISSUE,get tm(){return tm;},set f1b(v){f1.b=v;}};')();
  const c = TM.CTRS.find(x => x.no === '본관501호');
  TM.termOpen('b1본관501호'); TM.tm.out = '2026-08-20'; TM.termSave(); const noWhy = !TM.TERMS['b1본관501호'];
  const U = TM.unbilled(c, '2026-08-20', 'reg'), e = U.find(u => u.code === 'elec'), w = U.find(u => u.code === 'water');
  TM.tm.why = '이전'; TM.tm.est.elec = '180000'; const h = TM.termHTML(); TM.termSave();
  const row = TM.ISSUE().find(r => r.k === 'b1본관501호').lines.find(l => l.est), noAdh = !TM.BILLS.some(r => r.k === 'b1본관501호' && r.adhoc);
  r6.push(['퇴거 ② 해지일 8/20(청구일 뒤) — 8/19 정기 청구서가 20/31일 일할 · 청구 전 기간: 전기요금 08-10~08-20 11일 · 수도요금 08-08~08-20 · 사유 없으면 안 됨 · 예상 공급가액 180,000원은 「전기요금 퇴거 예상분 (08-10~08-20)」 198,000(세금계산서 · 부가세 18,000)으로 8/19 정기 청구서에 실림(비정기 청구서 없음)',
    noWhy && e && e.from === '2026-08-10' && e.days === 11 && w && w.from === '2026-08-08' && !/정산 항목 — /.test(h) && !/<div class="fl">청구 전 기간/.test(h) && /정기 청구서에 아래 금액이 들어가고/.test(h) && /<b>20일<\/b> \/ 31일 일할/.test(h) && !/\+ 부가세/.test(h)
    && row && row.n === '전기요금 퇴거 예상분' && /\(08-10~08-20\)/.test(row.src) && row.amt === 198000 && row.supply === 180000 && row.vat === 18000 && noAdh && /예상 공급가액/.test(h) && TM.TERMS['b1본관501호'].out === '2026-08-20']);
  /* 위약금 · 원상복구비는 해지 패널에 없다 — 원장의 청구 추가로 */
  TM.termOpen('b1본관501호'); const th2 = TM.termHTML();
  r6.push(['해지 패널에 위약금 · 원상복구비 칸 없음(원장의 청구 추가로)', !/위약금/.test(th2) && !/원상복구비/.test(th2)]); }
/* 청구 추가 항목명 — 드롭다운(이 건물에서 많이 쓴 순서 · 같으면 엘리베이터 사용료 · 원상복구비 · 파손 수리비 · 위약금) + 직접 입력 · 발행 문서는 이름 따라 안 바뀜 */
{ const NM = new Function(stub + bare + '; seedJuly(); return {fixOpen,fxSet,fxConfirm,fixHTML,issueAdhoc,onceNames,BILLS,get fz(){return fz;}};')();
  const k = 'b1본관B201호'; NM.fixOpen(k, 'add'); const h0 = NM.fixHTML(), ord0 = NM.onceNames(k).join();
  NM.fxSet('pick', '위약금'); const doc = NM.fz.doc, nm = NM.fz.name; NM.fxSet('pick', '직접 입력'); const h1 = NM.fixHTML();
  NM.fxSet('name', '7월 전기요금 정정'); NM.fxSet('amt', '10000'); NM.fxSet('why', '검침 오기'); NM.fxConfirm(false);
  NM.issueAdhoc(k, '원상복구비', 110000, '세금계산서', '시험', null, 100000, 10000); NM.issueAdhoc('b1본관801호', '원상복구비', 110000, '세금계산서', '시험', null, 100000, 10000);
  const ord1 = NM.onceNames(k).join();
  r6.push(['청구 추가 항목명 — 「항목을 고르세요」 · 엘리베이터 사용료 · 원상복구비 · 파손 수리비 · 위약금 · 직접 입력 · 위약금을 골라도 발행 문서는 세금계산서 그대로 · 직접 입력이면 이름 칸 · 원상복구비를 두 번 쓰면 맨 위로',
    /항목을 고르세요/.test(h0) && ord0 === '엘리베이터 사용료,원상복구비,파손 수리비,위약금' && /<option >직접 입력<\/option>|<option>직접 입력<\/option>/.test(h0)
    && nm === '위약금' && doc === '세금계산서' && /placeholder="예: 7월 전기요금 정정"/.test(h1) && NM.BILLS.some(i => i.adhoc && i.n === '7월 전기요금 정정')
    && ord1 === '원상복구비,엘리베이터 사용료,파손 수리비,위약금']); }
/* 유닛 번호 자동 채움(B-40) */
{ const UA = new Function(stub + bare + '; return {unOpen,unSet,BUILDINGS,get un(){return un;}};')();
  const b = UA.BUILDINGS[1]; UA.unOpen(b.id); UA.unSet('ho','1'); UA.unSet('fl','5'); const a5 = /^.*5\d\d호$/.test(UA.un.no);
  UA.unSet('fk','옥상'); const roof = UA.un.fl !== '' && /호$/.test(UA.un.no);
  const keep = !('noT' in UA.un);   /* 유닛번호는 동 · 층 · 호수로 만든다 — 직접 치지 않는다(명세변경 61) */
  r6.push(['유닛 번호 자동 채움 — 층을 고르면 번호 · 옥상도 숫자 · 직접 고친 번호는 그대로',
    a5 && roof && keep]); }
/* 유닛 등록 — 필수 빠지면 막힘 · 번호 중복 막힘 · 전용면적 > 임대면적 막힘 · 지하층 · 카드에 생김 */
{ const UN = new Function(stub + bare + '; return {unOpen,unSet,unSave,unMissing,unHTML,BUILDINGS,PRO3,setFu,get un(){return un;},set tab3(v){tab3=v;}};')();
  const b = UN.BUILDINGS[0], n0 = b.units.length; b.area += 500;
  UN.unOpen('b1'); UN.unSave(); const blocked = b.units.length === n0 && UN.unMissing().includes('호수');
  Object.assign(UN.un, {dong:'본관', fk:'지상', fl:'8', use:'사무실', area:'330'}); UN.unSet('ho','1'); const dup = UN.unMissing().includes('유닛고유번호');
  Object.assign(UN.un, {dong:'별관', fk:'지하', fl:'1', area:'120', net:'130'}); UN.unSet('ho','1'); const big = UN.unMissing().includes('전용면적');
  UN.un.net = '96'; const h = UN.unHTML(); UN.unSave(); const u = b.units.at(-1); UN.tab3 = '유닛'; UN.setFu('q', '별관B101호'); const t = UN.PRO3('b1'); UN.setFu('q', '');
  r6.push(['유닛 등록 — 필수 빠지면 막힘 · 번호 중복 · 전용면적 > 임대면적 막힘 · 별관 지하 1층 등록 · 전용률 80%(C-46) · 유닛 탭 목록에서 검색됨',
    blocked && dup && big && /전용률 80%/.test(h) && b.units.length === n0 + 1 && u.no === '별관B101호' && u.fl === -1 && u.st === '공실' && t.includes('별관B101호')]); }
/* 유닛 탭 — 목록(카드 아님) · 검색 · 동 · 층 · 상태 · 용도 필터 · 한 쪽 10줄 */
{ const UL = new Function(stub + bare + '; return {PRO3,BUILDINGS,setFu,set tab3(v){tab3=v;}};')();
  UL.tab3 = '유닛'; const b = UL.BUILDINGS[0], nr = h => (h.match(/<tr class="mrow" onclick="udOpen/g) || []).length, h0 = UL.PRO3('b1');
  const th = /<th>유닛고유번호<\/th><th>용도<\/th><th>상태<\/th>/.test(h0) && !/<th>동<\/th>/.test(h0) && !/class="units"/.test(h0) && ['전체 동', '전체 층', '전체 상태', '전체 용도'].every(x => h0.includes(x)) && /id="uq"/.test(h0);
  const pg = nr(h0) === Math.min(10, b.units.length);
  UL.setFu('st', '공실'); const hv = UL.PRO3('b1'); UL.setFu('st', ''); UL.setFu('dong', '별관'); const hd = UL.PRO3('b1'); UL.setFu('dong', ''); UL.setFu('q', '아이씨비'); const hq = UL.PRO3('b1'); UL.setFu('q', '');
  const ok = th && pg && nr(hv) === Math.min(10, b.units.filter(u => u.st === '공실').length) && nr(hd) > 0 && !/<b>본관/.test(hd) && nr(hq) === Math.min(10, b.units.filter(u => /아이씨비/.test(u.ten || '')).length) && nr(hq) >= 1;
  r6.push(['유닛 탭 — 목록 · 검색(유닛번호 · 임차인) · 동 · 층 · 상태 · 용도 필터 · 한 쪽 10줄', ok]); }
/* 유닛 상세 패널 — 계약 있던 유닛은 삭제·번호 변경 막힘 · 새 유닛은 수정 후 사유 넣고 삭제 */
{ const UD = new Function(stub + bare + '; return {udOpen,udEdit,udSave,udDel,udHTML,unOpen,unSave,BUILDINGS,get ud(){return ud;},get un(){return un;}};')();
  const b = UD.BUILDINGS[0];
  UD.udOpen('b1', '본관801호'); const h1 = UD.udHTML(); UD.udEdit(); const h2 = UD.udHTML();
  b.area += 300; UD.unOpen('b1'); Object.assign(UD.un, {dong:'본관', fk:'지상', fl:'3', ho:'9', use:'사무실', area:'200'}); UD.un.no = '본관309호'; UD.unSave();
  UD.udOpen('b1', '본관309호'); UD.udEdit(); const h3 = UD.udHTML(); const dup = !/oninput="ud\.f\.no/.test(h3) && /<span class="fv">본관309호<\/span>/.test(h3);   /* 위치(동 · 층 · 번호)는 등록 뒤 바꾸지 않는다(B-72) */
  UD.ud.f.area = '210'; UD.udSave(); const ed = b.units.find(u => u.no === '본관309호');
  const kept = UD.ud === null;   /* 저장하면 목록으로 */ UD.udOpen('b1', '본관309호'); UD.udDel();
  r6.push(['유닛 상세 패널 — 본관801호(계약 있음) 삭제 잠김 · 위치(동 · 층 · 번호) 잠김 · 계약 이력 링크 · 면적 수정 · 사유 없이 삭제',
    /계약이 있었던 유닛은 삭제할 수 없습니다/.test(h1) && /ctr-3\/b1본관801호/.test(h1) && /<th>계약기간<\/th>/.test(h1) && /<span class="fv">본관801호<\/span>/.test(h2)
    && dup && ed && ed.area === 210 && kept && !b.units.some(u => u.no === '본관309호')]); }
/* 계량기 — 유닛 등록 때 체크 · 유닛 상세에서 떼기 · 다시 달기 · 같은 기록(METER) */
{ const MT = new Function(stub + bare + '; return {unOpen,unSave,udOpen,udEdit,udSave,udHTML,unHTML,meterItems,METER,BUILDINGS,get ud(){return ud;},get un(){return un;}};')();
  const b = MT.BUILDINGS[0], its = MT.meterItems(b); b.area += 500;
  MT.unOpen('b1'); const h = MT.unHTML(); Object.assign(MT.un, {dong:'본관', fk:'지상', fl:'3', ho:'9', use:'사무실', area:'200'}); MT.un.no = '본관309호'; MT.un.mt.elec = true; MT.unSave();
  const on1 = MT.METER.elec.includes('본관309호') && !MT.METER.water.includes('본관309호');
  MT.udOpen('b1', '본관601호'); MT.udEdit(); MT.ud.mt.elec = false; MT.udSave(); const off = !MT.METER.elec.includes('본관601호');
  MT.udOpen('b1', '본관601호'); MT.udEdit(); MT.ud.mt.elec = true; MT.udSave(); const back = MT.METER.elec.includes('본관601호');
  r6.push(['계량기 — 계량기 항목은 전기요금·수도요금·가스요금(카리나빌딩은 가스를 청구하지 않아도 표시) · 등록 때 전기만 체크 · 본관601호 계량기 떼기 · 다시 달기',
    its.join() === 'elec,water,gas' && /계량기 있음/.test(h) && on1 && off && back]); }
/* 청구항목 사용 여부 — 수정 패널의 스위치(저장해야 바뀜) · 미사용 가스요금을 켜면 관리비 정산 「+ 청구항목 추가」에 나옴 · 끄면 작성 중인 정산에서도 빠짐 · 임대료는 끌 수 없음 · 확인 팝업 버튼 없음 */
{ const US = new Function(stub + bare + '; return {openCS,csHTML,csSet,csApply,BUILDINGS,BILL,openDrawer,drawerHTML,get DRAWER(){return DRAWER;}};')();
  const row = n => US.BUILDINGS[0].charge.find(c => c.it === n);
  US.openCS('gas'); const h0 = US.csHTML(), off0 = /<button class="tgl "[^>]*aria-label="사용여부"/.test(h0) && /미사용<\/span>/.test(h0) && !/이 청구항목 미사용/.test(h0);
  const tipOf = h => (h.match(/사용여부<i class="tip" data-tip="([^"]+)"/) || [])[1]; US.csSet('use', true); const h1 = US.csHTML(), hint = !/class="tip"/.test(h0 + h1);   /* ⓘ 문구는 다시 검토 — 비워 둔다 */ const before = row('가스요금').use;
  US.csApply(); const on = before === 0 && row('가스요금').use === 1 && US.BILL.gas.on === false;
  US.openDrawer('additem'); const pick = /dToggle\('gas'\)/.test(US.drawerHTML());
  US.openCS('elec'); US.csSet('use', false); const h2 = US.csHTML(), hint2 = tipOf(h2) === tipOf(h0); US.csApply();
  const off = row('전기요금').use === 0 && US.BILL.elec.on === false;
  US.openCS('rent'); const lock = /<button class="tgl on" disabled title="계약서 약정 항목은 늘 사용합니다"/.test(US.csHTML());
  r6.push(['청구항목 사용 여부 — 수정 패널 스위치 · 미사용 가스요금을 켜고 저장 → 사용 · 관리비 정산 「+ 청구항목 추가」에 가스요금 · 전기요금을 끄고 저장 → 미사용 · 작성 중인 정산에서 빠짐 · 임대료 스위치 잠김 · 「이 청구항목 미사용」 확인 팝업 버튼 없음',
    off0 && hint && on && pick && hint2 && off && lock]); }
/* 청구항목 설정 패널 — 칸 설명은 모두 ⓘ(마우스를 올리면) · 칸 아래 설명 문장 없음(우선순위 중복 오류만) · 청구항목 탭 목록에 「검침값 참조」 없음 */
{ const TP = new Function(stub + bare + '; return {openCS,csHTML,csSet,PRO3,set tab3(v){tab3=v;}};')();
  TP.openCS('gas'); const h = TP.csHTML(), tips = [...h.matchAll(/<span class="fk">([^<]+)<i class="tip" data-tip="([^"]+)">i<\/i>/g)].map(m => m[1]);
  const need = !tips.length && !/class="tip"/.test(h) && !/class="hint"/.test(h);   /* ⓘ 문구는 다시 검토 — 비워 둔다 */
  const dup = /배분 우선순위<\/span>\s*<span class="fv"><b>\d+<\/b><\/span>/.test(h);
  TP.tab3 = '청구항목'; const list = !/검침값 참조/.test(TP.PRO3('b1'));
  r6.push(['청구항목 설정 패널 — 사용 여부 · 발행 문서 · 배분 우선순위 · 배분 기준 설명은 ⓘ(고른 값과 상관없이 고를 수 있는 값을 모두 설명) · 칸 아래 설명 문장 없음 · 배분 우선순위는 읽기만(순서 바꾸기에서) · 청구항목 탭 목록에 「검침값 참조」 없음',
    need && dup && list]); }
/* 청구항목 탭 사용여부 필터 — 미사용이면 가스요금 + 고정 줄 4개 · 사용이면 가스요금 없음 · 고정 줄은 늘 보임 */
{ const FC = new Function(stub + bare + '; return {PRO3,get fci(){return fci;},set tab3(v){tab3=v;}};')();
  FC.tab3 = '청구항목'; const nums = h => { const b = h.slice(h.indexOf('<tbody>'), h.indexOf('</tbody>')); return [...b.matchAll(/<td class="c"><b>(\d+)<\/b>/g)].map(m => +m[1]).join(); };
  const h0 = FC.PRO3('b1'); FC.fci.use = '0'; const h1 = FC.PRO3('b1'); FC.fci.use = '1'; const h2 = FC.PRO3('b1'); FC.fci.use = '';
  r6.push(['청구항목 탭 사용여부 필터 — 「전체 사용여부」 · 미사용이면 가스요금(7)만 · 사용이면 가스요금만 빠짐(고정 줄 1 · 2 · 98 · 99는 사용) · 비정기 청구 · 연체료도 「사용」',
    /전체 사용여부/.test(h0) && /비정기 청구<\/td><td><span class="bd ok">사용<\/span>/.test(h0) && /연체료<\/td><td><span class="bd ok">사용<\/span>/.test(h0) && nums(h0) === '1,2,3,4,5,6,7,8,9,10,98,99' && nums(h1) === '7' && nums(h2) === '1,2,3,4,5,6,8,9,10,98,99']); }
/* 비정기 청구 · 연체료 줄도 누르면 상세(공통 규칙 · 수정 · 삭제 잠김) · 알림창(alert) 없음 — 저장을 막는 이유는 패널 안 빨간 글씨, 목업에서 안 하는 동작은 화면 아래 안내 */
{ const PX = new Function(stub + bare + '; return {PRO3,cdOpen,cdHTML,openCS,csHTML,csSet,csApply,MORE,get DRAWER(){return DRAWER;},set tab3(v){tab3=v;}};')();
  PX.tab3 = '청구항목'; PX.MORE.length = 0; const t = PX.PRO3('b1'), clk = /onclick="cdOpen\('adhoc'\)"/.test(t) && /onclick="cdOpen\('fee'\)"/.test(t);
  PX.cdOpen('fee'); const hf = PX.cdHTML(), fee = /<div class="t">연체료</.test(hf) && /<button class="btn pri" disabled[^>]*>수정/.test(hf);
  PX.cdOpen('adhoc'); const ha = PX.cdHTML(), adh = /<div class="t">비정기 청구</.test(ha) && /<b>98<\/b>/.test(ha);
  PX.openCS(); PX.csSet('item', '__new'); PX.csApply(); const e1 = /<div class="ferr">항목명을 입력하세요</.test(PX.csHTML()) && PX.DRAWER === 'chargeset';
  PX.csSet('name', '전기요금'); const e2 = /이미 있는 항목명입니다/.test(PX.csHTML());
  const src = require('fs').readFileSync(file, 'utf8'), noAlert = !/alert\(/.test(src) && /function say\(/.test(src);
  r6.push(['비정기 청구 · 연체료 줄을 누르면 상세(연체료 근거 임대차계약서 · 계산식 · 수정 · 삭제 잠김) · 알림창 없음 — 항목명 빈칸 · 중복은 패널 안 빨간 글씨 · 목업에서 안 하는 동작은 화면 아래 안내(say)',
    clk && fee && adh && e1 && e2 && noAlert]); }
/* 명세와 맞춤 — 마감한 달 날짜의 수납은 등록 안 됨(12-3) · 마감한 달 보증금 기록은 보증금 예치 · 반환으로 바로잡는다는 안내(10-1) · 보증금 반환 ⓘ는 원장 보증금 상계 경로 */
{ const MS = new Function(stub + bare + '; seedJuly(); return {openOffset,payHTML:typeof payHTML!=="undefined"?payHTML:null,drawerAll:typeof pmHTML!=="undefined"?pmHTML:null,cancelWhyNot,get pm(){return pm;}};')();
  const src = require('fs').readFileSync(file, 'utf8');
  MS.openOffset('b1별관301호'); MS.pm.date = '2026-07-20';
  const why = MS.cancelWhyNot('di', {k: 'b1본관801호', date: '2026-07-10'}), why2 = MS.cancelWhyNot('adh', {k: 'b1본관801호', date: '2026-07-10', id: 'x'});
  const ok = /보증금 예치 · 반환으로 바로잡습니다/.test(why) && /청구 추가 · 청구 감액으로/.test(why2)
    && !/수납 처리에서 보증금상계로/.test(src);
  const hp = MS.payHTML(), blk = /7월은 마감했습니다\. 그 달 날짜의 상계는 월 마감을 취소한 뒤 기록합니다/.test(hp) && /<button class="btn pri" disabled onclick="payConfirm\(\)">/.test(hp);
  MS.pm.date = '2026-08-10'; const open = !/월은 마감했습니다/.test(MS.payHTML());
  r6.push(['명세와 맞춤 — 마감한 달(7월) 날짜 상계는 확정 안 됨 · 마감한 달 보증금 예치 취소 안내는 「보증금 예치 · 반환으로」 · 청구는 「청구 추가 · 청구 감액으로」 · 보증금 반환 ⓘ에 옛 경로 없음', ok && blk && open]); }
/* 배분 우선순위 고정 — 임대료 1 · 고정관리비 2 · 비정기 청구 98 · 연체료 99는 모든 건물 같음 · 나머지는 3~97 · 청구항목 탭 맨 아래에 98 · 99 잠긴 줄 → 명세변경 23 */
{ const PR = new Function(stub + bare + '; return {PRO3,openCS,csHTML,prioOf,BSET,PR_MIN,PR_MAX,set tab3(v){tab3=v;}};')();
  PR.BSET.rent = {pr: 7}; PR.BSET.mgmt = {pr: 9}; const fix = PR.prioOf('임대료') === 1 && PR.prioOf('고정관리비') === 2 && PR.prioOf('연체료') === 99;
  PR.openCS('rent'); const hr = PR.csHTML(), rLock = /<span class="fv"><b>1<\/b><\/span>/.test(hr);
  PR.openCS('elec'); const he = PR.csHTML(), eOpen = /<span class="fv"><b>3<\/b><\/span>/.test(he) && !/type="number" min="3"/.test(he);
  PR.tab3 = '청구항목'; const t = PR.PRO3('b1'), body = t.slice(t.indexOf('<tbody>'), t.indexOf('</tbody>'));
  const rows = [...body.matchAll(/<td class="c"><b>(\d+)<\/b>/g)].map(m => +m[1]);
  const tail = rows.slice(-2).join() === '98,99' && /비정기 청구/.test(body) && /연체료/.test(body) && /연체료<\/td>[\s\S]*?<td>임대차계약서<\/td>/.test(body) && rows.every((n, i) => !i || n > rows[i - 1]);
  const lockMark = [...body.matchAll(/<tr class="ni"[^>]*>\s*<td class="c"><b>(\d+)<\/b>/g)].map(m => m[1]).join() === '1,2,98,99' && !/>고정</.test(body) && !/fixr/.test(body);
  r6.push(['배분 우선순위 고정 — 임대료 1 · 고정관리비 2(건물 설정이 있어도) · 수정 패널은 번호만 보임 · 다른 항목은 3~97 · 청구항목 탭 맨 아래 비정기 청구 98 · 연체료 99(근거 문서 임대차계약서) 잠긴 줄 · 고정 번호 4줄은 이월 미납액 줄과 같은 연한 배경(「고정」 글자 없음)',
    fix && rLock && eOpen && PR.PR_MIN === 3 && PR.PR_MAX === 97 && tail && lockMark]); }
/* 청구항목 상세 — 청구항목 탭 더보기 ⋮(상세·수정) · 전기요금 상세에 계량기 보유 유닛과 최근 3개월 고지서 금액 · 임대료는 배분 기준 약정액 · 금액 안내 없음 */
{ const CD = new Function(stub + bare + '; return {cdOpen,cdHTML,ciDel,PRO3,MORE,BUILDINGS,BILL,set tab3(v){tab3=v;}};')();
  CD.tab3 = '청구항목'; CD.MORE.length = 0; const hrow = CD.PRO3('b1'); const dd = CD.MORE.some(x => x[0].t === '상세' && x[1].t === '수정');
  CD.cdOpen('elec'); const h = CD.cdHTML(); CD.cdOpen('rent'); const r = CD.cdHTML();
  CD.MORE.length = 0; CD.PRO3('b1'); const dm = CD.MORE.find(x => x[0].go.includes("'임대료'")), dl = dm && dm[2].t === '삭제' && !!dm[2].off;
  CD.ciDel('rent'); const keepRent = CD.BUILDINGS[0].charge.some(c => c.it === '임대료');
  CD.ciDel('septic'); const gone = !CD.BUILDINGS[0].charge.some(c => c.it === '정화조청소비') && CD.BILL.septic.on === false;
  r6.push(['청구항목 상세 — 줄을 누르면 상세 · 더보기 ⋮ 상세·수정·삭제(임대료 잠김) · 정화조청소비 삭제 · 전기요금 계량기 보유 유닛 · 최근 청구 금액 없음 · 임대료는 배분 기준 약정액 · 금액 안내 없음',
    dd && dl && keepRent && gone && /onclick="cdOpen\(codeOf\('전기요금'\)\)"/.test(hrow) && /계량기 보유 유닛/.test(h) && !/최근 청구 금액/.test(h) && /약정액/.test(r) && !/계약마다 정한/.test(r) && !/최근 청구 금액/.test(r)]); }
/* 자료 탭 — 체크 선택 삭제 · 더보기(상세·다운로드·삭제) · 삭제 사유 필수 */
{ const DC = new Function(stub + bare + '; return {PRO3,pick:k=>{selG[k]=true;},docOpen,docHTML,docDelOpen,docDel,BUILDINGS,MORE,get dc(){return dc;},set tab3(v){tab3=v;}};')();
  const b = DC.BUILDINGS[0], n0 = b.docs.length; DC.tab3 = '자료';
  DC.MORE.length = 0; const h0 = DC.PRO3('b1'); const dd = DC.MORE.some(x => x.map(i => i.t).join() === '상세,내려받기,삭제');
  DC.docOpen('b1', 0); const hv = DC.docHTML();
  DC.pick('b1|1'); DC.pick('b1|2'); DC.MORE.length = 0; const h1 = DC.PRO3('b1');
  DC.docDelOpen('b1', [1, 2]); DC.docDel(); const kept = b.docs.length === n0; DC.dc.why = '중복 업로드'; DC.docDel();
  r6.push(['자료 탭 — 더보기 상세·내려받기·삭제 · 상세에 귀속 대상·파일 · 2건 체크 → 선택 삭제 2건 · 사유 없으면 안 지움 · 지우면 2건 줄어듦',
    dd && /귀속 대상/.test(hv) && /선택 삭제 2건/.test(h1) && kept && b.docs.length === n0 - 2]); }
/* 파일 업로드 — 귀속 대상은 이 건물 · 파일마다 제목·카테고리 필수 · 올리면 목록 맨 위에 */
{ const UP = new Function(stub + bare + '; return {upOpen,upSave,upHTML,upMissing,BUILDINGS,PRO3,get up(){return up;},set tab3(v){tab3=v;}};')();
  const b = UP.BUILDINGS[0], n0 = b.docs.length;
  UP.upOpen('b1'); const h0 = UP.upHTML(); UP.upSave(); const none = b.docs.length === n0 && UP.upMissing().includes('파일') && /카테고리/.test(h0) && /제목/.test(h0);
  UP.up.files.splice(0, 1, {t:'승강기_점검표_2026.pdf', sz:'420 KB', ttl:'승강기 점검표 2026', c:'', m:''});
  UP.upSave(); const noCat = b.docs.length === n0 && UP.upMissing().includes('카테고리'); const h = UP.upHTML();
  UP.up.files[0].c = '시설관련'; const cats = /보증금관련/.test(UP.upHTML()); UP.upSave(); UP.tab3 = '자료'; const t = UP.PRO3('b1');
  r6.push(['파일 업로드 — 처음부터 파일·제목·카테고리 칸이 보임 · 파일 없으면 막힘 · 카테고리 빠지면 막힘 · 건물용 카테고리만(보증금관련 없음) · 파일 찾기 · 귀속 대상 건물 · 한 번에 한 건 · 올리면 목록 맨 위에 제목으로',
    none && noCat && /건물 · 카리나빌딩/.test(h) && b.docs.length === n0 + 1 && b.docs[0].ttl === '승강기 점검표 2026' && !/파일 추가/.test(h) && t.includes('승강기 점검표 2026') && !cats && /파일 찾기/.test(h)]); }
/* 관련 계약 — 건물 자료 탭에서 계약을 고르면 귀속 대상이 계약 · 카테고리는 계약용 · 목록 제목 아래 「계약 · 본관801호 …」(관련 계약 칸 없음) · 계약 등록에서는 같은 패널로 한 건씩 */
{ const RC2 = new Function(stub + bare + '; return {upOpen,upCtr,upSave,upHTML,BUILDINGS,PRO3,CTR2,get up(){return up;},get nc(){return nc;},set tab3(v){tab3=v;}};')();
  const b = RC2.BUILDINGS[0];
  RC2.upOpen('b1'); RC2.up.files[0].c = '건물서류'; RC2.upCtr('b1본관801호'); const reset = RC2.up.files[0].c === ''; const h = RC2.upHTML();
  Object.assign(RC2.up.files[0], {t:'원상복구_합의서.pdf', sz:'300 KB', ttl:'원상복구 합의서', c:'계약서'}); RC2.upSave();
  RC2.tab3 = '자료'; const t = RC2.PRO3('b1');
  RC2.CTR2(); RC2.upOpen('b1', true); const hn = RC2.upHTML(); Object.assign(RC2.up.files[0], {t:'사업자등록증.pdf', sz:'200 KB', ttl:'사업자등록증', c:'사업자등록증·신분증'}); RC2.upSave();
  r6.push(['관련 계약 — 계약 고르면 귀속 대상 계약 · 카테고리 계약용(건물서류 지워짐) · 목록 제목 아래 「계약 · 본관801호 …」(관련 계약 칸 없음) · 계약 등록은 귀속 대상 고정 · 한 건씩 붙음',
    reset && /계약 · 카리나\|본관801호/.test(h) && /보증금관련/.test(h) && b.docs[0].k === 'b1본관801호' && /<th>파일 형식<\/th>/.test(t) && /<td>PDF<\/td>/.test(t) && !/· PDF ·/.test(t) && /\d{4}-\d\d-\d\d \d\d:\d\d<\/td>/.test(t) && !/<th>관련 계약<\/th>/.test(t)
    && /지금 등록 중인 계약/.test(hn) && !/관련 계약/.test(hn) && RC2.nc.files.length === 1 && RC2.nc.files[0].t === '사업자등록증']); }
/* 감사 반영 — 계약 상세 자료 탭(관련 계약 문서) · 건물 목록 더보기(삭제는 유닛·계약 있으면 잠김) · 빈 청구항목 탭에도 추가 버튼 */
{ const AU = new Function(stub + bare + '; return {upOpen,upSave,upHTML,CTR3,PRO1,BUILDINGS,MORE,bDel,t청구,get up(){return up;},set tab3c(v){tab3c=v;}};')();
  const b = AU.BUILDINGS[0];
  AU.upOpen('b1', false, 'b1본관801호'); const hu = AU.upHTML(); Object.assign(AU.up.files[0], {t:'합의서.pdf', sz:'100 KB', ttl:'합의서', c:'계약서'}); AU.upSave();
  AU.tab3c = '자료'; const hc = AU.CTR3('b1본관801호');
  AU.MORE.length = 0; AU.PRO1(); const dm = AU.MORE.find(x => x[0].go.includes("pro-3/b1")); const lock = !!dm && dm.length === 1 && dm[0].t === '상세';   /* 건물 목록 더보기 = 상세만. 수정 · 삭제는 건물 상세에서 */
  const nb = {id:'bx', name:'빈 건물', charge:[], units:[]}; const ec = AU.t청구(nb);
  r6.push(['감사 반영 — 계약 상세 자료 탭에 그 계약 문서(합의서) · 귀속 대상 계약 · 건물 목록 더보기는 상세만 · 빈 청구항목 탭에 「+ 항목 추가」',
    /계약 · 카리나\|본관801호/.test(hu) && !/관련 계약/.test(hu) && hc.includes('합의서') && !hc.includes('등기부등본') && lock && /항목 추가/.test(ec)]); }
/* 요약 탭 아래쪽 — 청구 정보 · 건물관리자 · 위탁운영계약 · 운영 상태(패널로 수정). 설정 탭은 없다 */
{ const ST = new Function(stub + bare + '; return {PRO3,spOpen,spSave,spHTML,BUILDINGS,BLOG,dueStr,get sp(){return sp;},set tab3(v){tab3=v;}};')();
  const b = ST.BUILDINGS[0]; ST.tab3 = '요약'; const sum = ST.PRO3('b1');
  const sumOk = ['<div class="ct">청구 정보','<dt>건물관리자</dt>','<div class="ct">위탁운영','운영 상태','운영 중지','건물 삭제','<dt>건축일</dt>','<dt>사용승인일</dt>'].every(t => sum.includes(t))
    && sum.indexOf('청구 정보') < sum.indexOf('운영 상태') && !/관리 수수료|운영방식|변경 이력|등기 변동 시/.test(sum);
  const setOk = !/>설정</.test(sum);
  ST.spOpen('b1', 'mgr'); const hp = ST.spHTML(); ST.sp.pick = ['박현장', '이담당']; ST.spSave(); const mg = b.mgrs.join() === '박현장,이담당' && /김관리 빼기/.test(ST.BLOG.b1[0].det);
  ST.spOpen('b1', 'rule'); const hr = ST.spHTML(); ST.sp.dm = '당월'; ST.sp.dd = '10일'; ST.spSave(); const kept = b.dueDay === '당월 말일';
  ST.sp.dm = '익월'; ST.sp.dd = '5일'; ST.spSave(); const chg = b.dueDay === '익월 5일' && ST.BLOG.b1[0].what === '청구 정보';
  const snap = ST.dueStr('2026-07') === '2026-07-31' && ST.dueStr('2026-09') === '2026-10-05';
  ST.spOpen('b1', 'del'); const hd = ST.spHTML(); ST.spSave(); const notDel = ST.BUILDINGS.some(x => x.id === 'b1');
  r6.push(['요약 탭 — 건축일 · 사용승인일 따로 · 위탁운영 카드에 건물관리자 · 계약기간(수수료·운영방식 없음) | 운영 상태 · 변경 이력 없음 · 설정 탭 없음 · 관리자 패널 · 마감일이 청구일보다 앞이면 저장 안 됨 · 발행한 7월분은 그대로 · 유닛 있는 건물은 삭제 막힘',
    sumOk && setOk && /class="tagin"/.test(hp) && /class="fk">청구일/.test(hr) && mg && kept && chg && snap && /지울 수 없는 건물입니다/.test(hd) && notDel]); }
/* 요약 탭 카드 수정 — 기본 정보·건물 제원·임대인 정보·채권 정보·공용시설 추가·위탁운영계약이 패널로 열리고 저장됨 */
{ const BE = new Function(stub + bare + '; return {beOpen,beSave,beHTML,beMissing,facDel,BUILDINGS,get be(){return be;}};')();
  const b = BE.BUILDINGS[0];
  BE.beOpen('b1', 'basic'); BE.be.f.alias = '뉴진스'; BE.beSave(); const dup = BE.beMissing().includes('건물별칭'); BE.be.f.alias = '카리나'; BE.be.f.addr2 = '지번 바꿈'; BE.beSave();
  BE.beOpen('b1', 'spec'); BE.be.f.mech = '6'; BE.beSave(); const pk = b.park === b.pk.up + b.pk.down + 6;
  BE.beOpen('b1', 'owner'); BE.be.f.owners[0].share = '50'; BE.beSave(); const sh = BE.be !== null && b.owners[0].share !== 50; BE.be.f.owners[1].share = '50'; BE.beSave();
  BE.beOpen('b1', 'bond'); BE.be.f.now = '1000000000'; BE.beSave();
  BE.beOpen('b1', 'fac'); BE.be.f.list.push('라운지'); BE.beSave(); const fac = b.fac.includes('라운지'); BE.facDel('b1', '라운지');
  BE.beOpen('b1', 'mgmt'); BE.be.f.me = '2028-02-29'; BE.beSave();
  r6.push(['요약 카드 수정 — 별칭 중복 막힘 · 지번 저장 · 기계식 6 → 총 주차면 다시 계산 · 지분 100% 아니면 막힘 · 채권 10억 · 공용시설 추가·삭제 · 위탁운영계약 종료일',
    dup && b.addr2 === '지번 바꿈' && pk && sh && b.owners[0].share === 50 && b.bondNow === 1e9 && fac && !b.fac.includes('라운지') && b.mgmtEnd === '2028-02-29']); }
/* 주차 탭 — 실제 명부 31대를 한 줄에 한 대씩(계약 · 차량번호 순 · 계약은 칸) · 계약을 고르면 대수 · 무료 초과는 표 위 안내(누르면 그 계약) · 기타(건물 밖 · 본관501호 호텔 1대)는 무료 대수에 안 셈 → 명세변경 22 · 연락처 미확인 · 새로 넣을 때는 무료 초과 막힘 · 차량번호 중복 막힘 · 필터 */
{ const PT = new Function(stub + bare + '; return {PRO3,vsOpen,vsHTML,vehOpen,vehSave,vehErrs,vehWarn,vehHTML,vehPick,vehDel,vehOf,vdOpen,vdHTML,CPARK,get vh(){return vh;},set tab3(v){tab3=v;},get fpk(){return fpk;},get VEH(){return VEH;}};')();
  PT.tab3 = '요약'; const sum = PT.PRO3('b1'); PT.tab3 = '주차'; const h0 = PT.PRO3('b1');
  const order = h0.indexOf('>유닛<') < h0.indexOf('>주차<') && h0.indexOf('>주차<') < h0.indexOf('>청구항목<');
  const rows = (h0.match(/onclick="vdOpen\('b1',\d+\)"><td class="c1"/g) || []).length;
  const flat = rows === 10 && /class="pgr"/.test(h0) && />4<\/button>/.test(h0) && /<th>차량번호<\/th><th>차량 소유자<\/th><th>연락처<\/th><th>차종<\/th><th>계약고유이름<\/th><th>주차구분<\/th>/.test(h0)
    && !/class="grp"/.test(h0) && !/전체 (펼치기|접기)/.test(h0) && !/무료 \d+대 초과/.test(h0) && !/무료 주차를 넘은 계약/.test(h0)
    && h0.includes('10버3291') && /미확인/.test(h0) && !/주차면 32|등록 31대/.test(h0) && /\+ 차량 추가/.test(h0) && !/전체 요금부과/.test(h0);
  PT.fpk.k = 'b1본관501호'; const h1 = PT.PRO3('b1'); const pick = !/무료 \d+대 · 월정액/.test(h1) && !/10버3291/.test(h1) && /기타 · 아난티 호텔/.test(h1);
  PT.fpk.k = '';
  PT.CPARK['b1본관801호'].free = 2; const h2 = PT.PRO3('b1'); PT.CPARK['b1본관801호'].free = 3;
  const over = !/무료 주차를 넘은 계약/.test(h2);
  PT.vdOpen('b1', 1); const hd = PT.vdHTML(); const det = /비상 연락/.test(hd) && /이한용/.test(hd) && /무료 주차<\/span><span class="fv">3대 제공/.test(hd) && /등록 차량<\/span>/.test(hd) && !/이 계약 차량/.test(hd);
  PT.vehOpen('b1'); Object.assign(PT.vh, {k:'b1본관801호', plate:'99거9999', own:'홍길동', tel:'010-0000-0001', loc:'지하'}); const fee0 = PT.vh.fee === '' && /요금부과를 고르세요/.test(PT.vehErrs().fee); PT.vh.fee = '무료'; PT.vehPick('b1본관801호'); const hv = PT.vehHTML();
  const overFree = fee0 && PT.vh.fee === '무료' && /무료 주차 3대를 모두 썼습니다\. 저장하면 무료 1대 초과로 등록됩니다/.test(hv) && !PT.vehErrs().fee
    && !/\d+대 \/ \d+면/.test(hv) && /주차 현황<\/button><button class="btn pri"/.test(h0) && (PT.vsOpen('b1'), (v => />30대 \/ 32면<\/span>/.test(v) && /잔여 2면/.test(v) && /기계식<\/span>.*?>27대 \/ 27면/.test(v) && /계약별 등록 차량/.test(v) && /본관801호 · [^<]*<\/span><\/td><td[^>]*>3대 \/ 3대/.test(v) && !/그 밖/.test(v) && /무료<\/span>.*?>24대 \/ 31대/.test(v) && /기타<\/span>.*?>1대 \/ 31대/.test(v))(PT.vsHTML())) && /계약을 고르세요/.test(hv) && /주차구분을 고르세요/.test(hv) && !/무료 주차<\/span>/.test(hv) && !/등록 차량<\/span>/.test(hv);
  PT.vh.plate = '10버3291'; const dupP = /이미 등록된/.test(PT.vehErrs().plate || '');
  PT.vh.plate = '99거9999'; PT.vehSave(); const nv = PT.vehOf('b1본관801호').slice(-1)[0]; PT.vehOpen('b1', nv.id); const ok = PT.vehOf('b1본관801호').length === 5 && !/무료 주차를 넘은 계약/.test(PT.PRO3('b1')) && /저장하면 무료 1대 초과로 등록됩니다/.test(PT.vehHTML()) && (PT.vh.fee = '월정액', !PT.vehWarn()) && (PT.vehOpen('b1', 4), /이 계약은 무료 주차 3대를 넘어 무료 4대가 등록되어 있습니다/.test(PT.vehWarn()));
  PT.vehOpen('b1'); Object.assign(PT.vh, {k:'b1본관801호', plate:'88너8888', own:'김호텔', tel:'010-0000-0002', fee:'무료', loc:'기타', place:''}); PT.vehSave();
  const etc1 = Object.keys(PT.vehErrs()).join() === 'place'; PT.vh.place = '아난티 호텔'; PT.vehSave(); PT.fpk.k = 'b1본관801호'; const h3 = PT.PRO3('b1'); PT.fpk.k = '';
  const etc = etc1 && PT.vehOf('b1본관801호').length === 6 && /기타 · 아난티 호텔/.test(h3);
  r6.push(['주차 탭 — 유닛·주차·청구항목 순 · 31대 한 단 명부(10대씩 쪽 나눔 · 차량번호 · 소유자 · 연락처 · 차종 · 계약고유이름 · 주차구분 · 요금부과) · 묶음 줄 · 펼치기 없음 · 계약을 고르면 「총 4대 · 무료 3대 + 월정액 0대 · 기타 1대」 · 무료 초과여도 표 위 안내 없음 · 초과 차량을 수정으로 열면 경고 · 기타는 장소 필수 · 무료 대수에 안 셈 · 차량 줄을 누르면 상세 · 주차 현황 패널(주차면 사용 · 요금부과 · 계약별) · 요금부과는 저절로 안 바뀜 · 무료 초과는 경고만(저장됨) · 차량번호 중복 막힘',
    order && !/<dt>등록 차량<\/dt>/.test(sum) && flat && pick && over && det && overFree && dupP && ok && etc]); }
/* 주차 탭 검색 — 차량번호 · 소유자 · 연락처 · 계약고유이름 일부, 띄어쓰기 · 하이픈 무시 · 필터와 함께 · 계약 상세 주차 탭에는 검색 칸 없음 */
{ const PQ = new Function(stub + bare + '; return {PRO3,CTR3,get fpk(){return fpk;},set tab3(v){tab3=v;},set tab3c(v){tab3c=v;}};')();
  PQ.tab3 = '주차'; const n = h => (h.match(/onclick="vdOpen\('b1',\d+\)"><td class="c1"/g) || []).length;
  const Q = q => { PQ.fpk.q = q; const h = PQ.PRO3('b1'); return h; };
  const box = /id="vq" class="fq"/.test(Q('')) && /id="vq"[^>]*placeholder="차량번호 · 소유자 · 연락처"/.test(Q(''));
  const h1 = Q('3291'), h2 = Q('10버 3291'), h3 = Q('4745-7585'), h4 = Q('47457585'), h5 = Q('이한용'), h6 = Q('본관801'), h7 = Q('없는차량');
  const one = [h1, h2, h3, h4, h5].every(h => n(h) === 1 && h.includes('10버3291'));
  const ctr = n(h6) === 4 && !h6.includes('26너4908'), none = n(h7) === 0 && /「없는차량」 검색 결과가 없습니다/.test(h7);
  PQ.fpk.q = '본관801'; PQ.fpk.loc = '지상'; const both = n(PQ.PRO3('b1')) === 0; PQ.fpk.loc = '';
  PQ.fpk.q = '없는차량'; PQ.tab3c = '주차'; const hc = PQ.CTR3('b1본관801호'); PQ.fpk.q = '';
  const cTab = !/id="vq"/.test(hc) && hc.includes('10버3291') && hc.includes('17노1733');
  r6.push(['주차 탭 검색 — 필터 줄 맨 앞 · 「3291」 · 「10버 3291」 · 「4745-7585」 · 「47457585」 · 「이한용」은 1대 · 「본관801」은 그 계약 4대 · 없으면 「찾는 차량이 없습니다」 · 주차구분 필터와 함께 걸림 · 계약 상세 주차 탭에는 검색 칸 없음',
    box && one && ctr && none && both && cTab]); }
/* 자료 탭 줄을 누르면 상세 · 요약 탭 건물관리자에 회사·연락처·이메일·계정상태 */
{ const DM = new Function(stub + bare + '; return {PRO3,set tab3(v){tab3=v;}};')();
  DM.tab3 = '자료'; const hd = DM.PRO3('b1'); DM.tab3 = '요약'; const hs = DM.PRO3('b1');
  r6.push(['자료 탭 줄 클릭 → 상세 · 요약 탭 위탁운영 카드의 건물관리자에 이름 · 연락처 · 이메일',
    /<tr class="mrow [^"]*" onclick="docOpen\('b1',\d+\)">/.test(hd) && /<dt>건물관리자<\/dt><dd>김관리 · [^<]*kim@teonhaus.kr/.test(hs) && !/마지막 접속/.test(hs) && !/<th>이름 · 회사/.test(hs)]); }
/* 계약 상세 요약 — 기본정보(건물 · 건물주 · 이 달 청구일 · 납부마감일) · 사업자구분 · 렌트프리 · 기산일 · 보증금 3칸 · 중개사 · 메모 · 수정 패널이 저장됨 */
{ const CS = new Function(stub + bare + '; seedJuly(); return {CTR3,cx3Open,cx3Save,cx3HTML,ciOpen,ciSave,CTRS,get cx3(){return cx3;},get ci(){return ci;},set tab3c(v){tab3c=v;}};')();
  CS.tab3c = '요약'; const h = CS.CTR3('b1본관101호'), h8 = CS.CTR3('b1본관801호'), h4 = CS.CTR3('b1본관401호');
  const CT = ['기본 정보','임차인 정보','청구 · 입금','계약자 · 대리인','중개사','임대료 · 관리비 · 보증금','렌트프리 · 기산일','임대료 인상 예약','환불계좌','주차','냉난방기','메모'].map(t => h.indexOf(`<div class="ct">${t}`));
  const cards = CT.every((x, i) => x >= 0 && (!i || x > CT[i - 1])) && !h.includes('<div class="ct">기본정보') && !/<dt>건물주<\/dt>/.test(h) && !/미납 잔액|보증금 납부마감일|일 남음|건물 설정 ·|수정 불가|대표임차인|억원/.test(h) && /<dt>상호<\/dt>/.test(h)
    && /<dt>청구일 · 마감일<\/dt><dd>당월 \d+일 · /.test(h) && /<dt>관리비 기산일/.test(h) && !/없음/.test(h);
  const vals = /<dt>사업자구분<\/dt><dd>법인/.test(h) && /임대료 \d+일 2025-08-01 ~ 2025-09-30/.test(h) && /<dt>임대료 기산일<\/dt><dd>2025-10-01/.test(h)
    && /보증금 반환일<\/dt><dd>[\d-]+<\/dd>/.test(h) && !/반환예정일/.test(h) && /마포센트럴공인중개사사무소/.test(h8) && !/계약유형|확정기간/.test(h4) && !/예시값입니다/.test(h);
  const c = CS.CTRS.find(x => x.no === '본관101호');
  CS.cx3Open('b1본관101호', 'ctr'); const hp = CS.cx3HTML(); CS.cx3Save();
  CS.ciOpen('b1본관101호', 'rent'); CS.ci.dep = '50000000'; CS.ciSave(); CS.cx3Open('b1본관101호', 'dep'); CS.cx3.rf.ra = '999-99'; CS.cx3Save(); const rf = /999-99/.test(CS.CTR3('b1본관101호')) && /등록된 환불계좌가 없습니다/.test(CS.CTR3('b1본관401호'));
  CS.cx3Open('b1본관101호', 'ag'); const agp = !/중개사가 있음/.test(CS.cx3HTML()); CS.cx3.an = '시험중개'; CS.cx3Save();
  CS.cx3Open('b1본관101호', 'memo'); CS.cx3.memo = '시험 메모'; CS.cx3Save();
  const ag2 = /여의도빌딩중개법인|합정역|서교부동산|홍대오피스|상수타워|망원상가/.test(h) && /<dt>중개 수수료율<\/dt>/.test(h8) && /0\.9%/.test(h8);
  r6.push(['계약 상세 요약 — 계약정보가 첫 카드(폭 전체) · 남은 일수 없음 · 기본정보 없음 · 임대정보(미납 잔액 없음 · 청구일 · 납부마감일 · 기산일) · 보증금 정보(납부마감일 없음) · 보증금 · 주차 · 냉난방기 · 중개사 · 메모 · 청구일은 건물 설정의 실제 날짜 · 렌트프리 · 기산일 · 사업자구분은 패널에서 잠김 · 환불계좌는 보증금 정보(미입력 강조) · 수정 패널 4종 저장',
    cards && vals && ag2 && agp && !/class="c2" style="margin:0">(수정 불가|임차인 관리)/.test(hp) && !/계약시작일을 바꾸면/.test(hp) && !c.kind && !c.type && !/계약유형/.test(hp) && c.dep === 5e7 && rf && !c.depRet && c.ag.n === '시험중개' && c.memo === '시험 메모']); }
/* 재계약(명세변경 1) — 계약 등록과 같은 전체 화면(CTR-4) · 정보 복사 · 시작일 · 임차인 · 기산일 잠금 · 인상 예약만 비움 · 준비중 · 이전/다음 계약 · 재계약 취소 · 재계약하는 달 일할 */
{ const RN = new Function(stub + bare + '; seedJuly(); return {CTR3,CTR1,CTR2,rnwOpen,rnwInit,ncSave,rnxOpen,rnxSave,rnwMonth,CTRS,CPPL,CHVAC,ctrEnd,itemFrom,vehOf,histC,get nc(){return nc;},get rx(){return rx;},set tab3c(v){tab3c=v;}};')();
  const a = RN.rnwMonth(7000000, 7350000, '2026-09-15'), same = RN.rnwMonth(7000000, 7000000, '2026-09-15'), first = RN.rnwMonth(7000000, 7350000, '2026-10-01');
  const calc = a.split && a.lines[0].amt === 3266666 && a.lines[1].amt === 3920000 && a.tot === 7186666 && !same.split && same.tot === 7000000 && !first.split && first.tot === 7350000;
  const k = 'b1본관801호', c = RN.CTRS.find(x => x.no === '본관801호'); c.adj = [{d:'2027-03-01', rent:9900000}];
  const end = RN.ctrEnd(c), nx = new Date(Date.parse(end + 'T00:00:00Z') + 864e5).toISOString().slice(0, 10), from0 = RN.itemFrom(c, '임대료'), nv = RN.vehOf(k).length;
  RN.tab3c = '요약'; const h0 = RN.CTR3(k), l0 = RN.CTR1();
  const p = RN.CTR2(k), nc = RN.nc;
  const opened = nc.rnw === k && nc.start === nx && nc.adj.length === 0 && nc.ten === c.ten && /CTR-4/.test(p) && /재계약/.test(p) && !/복사하지 않습니다|합의서에서 바뀐|하루라도 비면|월분 청구서|0000년 00월/.test(p) && !/등록 차량은/.test(p) && /<button class="btn sm" disabled>중복 조회/.test(p) && /name="rf"/.test(p) && /기존 임대료/.test(p) && /새 임대료/.test(p) && /임대료 기산일/.test(p) && /관리비 기산일/.test(p)
    && !/onchange="ncSet\('start'/.test(p) && !/class="tip"/.test(p) && !/c2" style="margin:0">(시작일에 진행중|기존 종료일 다음 날)/.test(p) && /재계약 등록/.test(p) && !/웰컴 메일/.test(p) && /정하늘/.test(p) && /시스템에어컨/.test(p) && !/변경 01/.test(p);
  nc.rent = '9,999,000'; RN.ncSave(false);
  const n = RN.CTRS.find(x => x.prev === k), nk = n && n.key;
  const made = n && n.st === '준비중' && n.base === nx && nk === k + '@' + nx && c.next === nk && n.adj.length === 0 && RN.itemFrom(n, '임대료') === nx && RN.itemFrom(n, '고정관리비') === nx
    && RN.CPPL[nk] && RN.CPPL[nk].length === 2 && RN.CHVAC[nk].length === 2 && n.vehP.length === nv && RN.vehOf(nk).length === 0 && c.end === end && n.ten === c.ten;
  const hn = RN.CTR3(nk), ho = RN.CTR3(k);
  const links = /<dt>이전 계약<\/dt>/.test(hn) && /<dt>다음 계약<\/dt>/.test(ho) && /준비중/.test(ho) && !/<dt>계약유형/.test(ho);
  RN.rnxOpen(nk); RN.rnxSave();
  const undone = !RN.CTRS.includes(n) && !c.next && RN.histC(c).some(x => /재계약 취소/.test(x.sum));
  const addD = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
  /* 재계약 렌트프리 — 대상(임대료)만 끝난 다음 날부터, 고정관리비는 계약시작일부터 */
  RN.CTR2(k); Object.assign(RN.nc, {rf:'있음', rfEnd:addD(nx, 30), rfRent:true, rfMgmt:false}); RN.ncSave(false);
  const n2 = RN.CTRS.find(x => x.prev === k), rf2 = n2 && n2.rf && RN.itemFrom(n2, '임대료') === addD(nx, 31) && RN.itemFrom(n2, '고정관리비') === nx;
  if (n2) { RN.rnxOpen(n2.key); RN.rnxSave(); }
  /* 재계약 기산일 따로 정하기 — 렌트프리 없음이면 체크할 수 있고, 두 항목 모두 그 날부터 */
  RN.CTR2(k); RN.nc.late = true; const p3 = RN.CTR2(k);
  const lateOk = !/type="checkbox" disabled>기산일을 따로|이어집니다/.test(p3) && /기산일 지정/.test(p3) && !/저장하면 연장 계약|재계약 안내 메일|저장하면 계약 상세로/.test(p3);
  RN.nc.lateD = addD(nx, -10); RN.ncSave(false);
  const n3 = RN.CTRS.find(x => x.prev === k), late3 = lateOk && n3 && RN.itemFrom(n3, '임대료') === addD(nx, -10) && RN.itemFrom(n3, '고정관리비') === addD(nx, -10);
  if (n3) { RN.rnxOpen(n3.key); RN.rnxSave(); }
  r6.push(['재계약 — 계약 등록과 같은 전체 화면(CTR-4) · 시작일 = 기존 종료일 다음 날(잠금) · 칸 설명은 ⓘ · 임차인 잠금 · 정보 복사(담당자 · 냉난방기 · 차량) · 인상 예약만 비움 · 기산일 = 계약시작일 · 차량은 시작일에 적용 · 준비중 · 이전/다음 계약 링크 · 재계약 취소(사유 없이) · 렌트프리(대상만 기산일 이동) · 기산일 따로 정하기(소급) · 재계약하는 달 7,186,666 / 동결·1일 시작은 일할 없음 · 계약유형 없음',
    calc && opened && made && links && undone && rf2 && late3 && !/계약유형/.test(l0) && />더보기</.test(l0) && /⋮/.test(h0)]); }
/* 은행 거래내역 업로드 — 계좌 선택 · 계좌가 하나면 잠김 · 같은 계좌 같은 파일은 막고, 다른 계좌면 올라간다 → PAY-13 */
{ const BK = new Function(stub + bare + '; seedJuly(); return {PAY13,bkOpen,bkSave,bkHTML,bkMissing,BKUP,RC,setRC,get bk(){return bk;},set DRAWER(v){DRAWER=v;}};')();
  BK.setRC('ym', '2026-06'); const p0 = BK.PAY13(); BK.bkOpen(); const one = BK.bk.a === '국민은행 812-01-0455-118' && /<select disabled/.test(BK.bkHTML());
  const shown = !/올린 거래내역/.test(p0) && /입금 계좌 국민은행 812-01-0455-118/.test(p0) && /자동 수집/.test(p0) && !/alert\('은행 거래내역/.test(p0);
  BK.setRC('b', 'b2'); BK.bkOpen(); const two = BK.bk.a === '' && /임대료 계좌 · 신한은행 140-012-772301/.test(BK.bkHTML()) && /관리비 계좌 · 신한은행 140-012-772415/.test(BK.bkHTML());
  BK.bkSave(); const need = BK.bkMissing().join() === '입금 계좌,파일';
  Object.assign(BK.bk, {a:'신한은행 140-012-772301', file:'뉴진스_7월.xlsx'}); BK.bkSave(); const n1 = BK.BKUP.length;
  BK.bkOpen(); Object.assign(BK.bk, {a:'신한은행 140-012-772301', file:'뉴진스_7월.xlsx'}); BK.bkSave(); const dup = BK.BKUP.length === n1 && BK.bkMissing().some(m => /이미 올렸습니다/.test(m));
  Object.assign(BK.bk, {a:'신한은행 140-012-772415'}); BK.bkSave(); const other = BK.BKUP.length === n1 + 1;
  r6.push(['은행 거래내역 업로드 — 오른쪽 패널 · 입금 계좌 선택(계좌 하나면 잠김) · 같은 계좌 같은 파일만 중복으로 막음 · 입금마다 입금 계좌 표시 · 6월도 자동 수집(올린 파일 없음)', one && shown && two && need && dup && other]); }
/* 건물 상세 계약 탭 — 요약과 유닛 사이 · 계약 목록과 같은 표 · 그 건물 계약만 · 등록 버튼은 건물을 골라 둔 채 · 냉난방기 칸은 다른 카드와 같은 줄 모양 */
{ const BT = new Function(stub + bare + '; seedJuly(); return {PRO3,CTR1,CTR2,CTRS,BUILDINGS,set tab3(v){tab3=v;},set nc(v){nc=v;}};')();
  BT.tab3 = '요약'; const h0 = BT.PRO3('b1'); BT.tab3 = '계약'; const h1 = BT.PRO3('b1'), h2 = BT.PRO3('b2');
  const order = h0.indexOf('>요약<') < h0.indexOf('>계약<') && h0.indexOf('>계약<') < h0.indexOf('>유닛<');
  const n1 = BT.CTRS.filter(c => c.b === 'b1' && c.st === '진행중').length, rowsOf = h => (h.match(/<tr onclick="tab3c='요약';go\('ctr-3\//g) || []).length;
  const only = rowsOf(h1) === Math.min(10, n1) && (n1 <= 10 || /class="pgr"/.test(h1)) && !/뉴진스\|/.test(h1) && rowsOf(h2) === Math.min(10, BT.CTRS.filter(c => c.b === 'b2' && c.st === '진행중').length) && !/>전체 건물</.test(h1);
  BT.nc = null; const p = BT.CTR2(), hv = /<span class="fk">종류<\/span>/.test(p) || /냉난방기/.test(p) && !/placeholder="종류 \(예/.test(p);
  r6.push(['건물 상세 계약 탭 — 요약 · 계약 · 유닛 순서 · 계약 목록과 같은 표 · 그 건물 계약만(건물 필터 없음) · 냉난방기 카드는 종류 · 대수 · 소유 · 메모 줄', order && only && hv && /\+ 새로운 계약 등록/.test(h1)]); }
/* 건물 목록 검색 — 건물 이름 · 별칭 · 주소 · 건물주(공동 소유자 포함) · 건물관리자(두 번째 관리자 포함) 일부 · 필터와 함께 */
{ const BQ = new Function(stub + bare + '; return {PRO1,BUILDINGS,get f1p(){return f1p;}};')();
  const n = h => (h.match(/<tr onclick="go\('pro-3\//g) || []).length, L = q => { BQ.f1p.q = q; return BQ.PRO1(); };
  const all = n(L('')), box = /id="bq" class="fq"/.test(L(''));
  const one = ['카리나빌딩', '카리나 빌딩', '양화로 156', '윈터', '박현장'].every(q => { const h = L(q); return n(h) === 1 && h.includes("go('pro-3/b1')"); });
  const mapo = n(L('마포구')) === BQ.BUILDINGS.filter(b => /마포구/.test(b.addr)).length && n(L('마포구')) >= 1;
  const none = n(L('없는건물')) === 0; BQ.f1p.q = '';
  r6.push(['건물 목록 검색 — 필터 줄 맨 앞 · 「카리나빌딩」 · 「카리나 빌딩」 · 「양화로 156」 · 공동 건물주 「윈터」 · 두 번째 관리자 「박현장」은 카리나빌딩 1건 · 「마포구」는 마포구 건물 모두',
    all === 2 && box && one && mapo && none]); }
/* 자료 탭 · 이력 검색 — 건물 상세 · 계약 상세가 같은 칸(같은 표) · 자료는 제목 · 파일 이름 · 메모 · 업로드한 사람 · 이력은 계약고유이름 · 변경 요약 · 사유 · 처리자 · 필터와 함께 */
{ const SQ = new Function(stub + bare + '; seedJuly(); return {PRO3,CTR3,BUILDINGS,histB,get fdoc(){return fdoc;},get fh(){return fh;},set tab3(v){tab3=v;},set tab3c(v){tab3c=v;}};')();
  const docs = SQ.BUILDINGS[0].docs, nd = h => (h.match(/onclick="docOpen\('b1',\d+\)">/g) || []).length;
  const D = q => { SQ.fdoc.by = q; SQ.tab3 = '자료'; return SQ.PRO3('b1'); };
  const dBox = !/id="dq"/.test(D('')) && /전체 담당자/.test(D('')) && !/<select disabled/.test(D('').split('<table')[0]) && /전체 귀속 대상/.test(D(''));
  const dOk = nd(D('박현장')) === Math.min(10, docs.filter(d => d.by === '박현장').length) && nd(D('박현장')) >= 1 && /조건에 맞는 자료가 없습니다/.test(D('없는사람'));
  SQ.fdoc.by = ''; SQ.tab3c = '자료'; const dc = SQ.CTR3('b1본관801호');
  const dCtr = !/전체 귀속 대상|<select disabled/.test(dc.split('<table')[0].split('class="fbar"')[1] || '') && nd(dc) >= 1;
  const nh = h => (h.match(/onclick="hdOpen\('bb1',\d+\)">/g) || []).length, H = q => { SQ.fh.by = q; SQ.tab3 = '이력'; return SQ.PRO3('b1'); };
  const hBox = !/id="hq"/.test(H(''));
  const by = SQ.histB(SQ.BUILDINGS[0]).filter(r => r.by === '김관리').length;
  const hOk = nh(H('김관리')) === Math.min(10, by) && /조건에 맞는 이력이 없습니다/.test(H('없는사람'));
  SQ.fh.by = ''; SQ.tab3c = '이력'; const hc = SQ.CTR3('b1본관801호');
  r6.push(['자료 탭 · 이력 검색 — 필터 줄 맨 앞 · 자료는 제목 · 파일 이름 · 메모(「연 12%」) · 업로드한 사람 · 이력은 계약고유이름(「별관 301호」) · 처리자 · 없으면 「조건에 맞는 …이 없습니다」 · 계약 상세 자료 탭 · 이력에도 같은 칸',
    dBox && dOk && dCtr && hBox && by > 0 && hOk && /전체 담당자/.test(hc)]); }
/* 계약 목록 검색 — 계약고유이름(건물 별칭 · 유닛 · 임차인) · 건물 이름 일부, 띄어쓰기 · | 무시 · 필터와 함께 · 건물 상세 계약 탭도 같은 칸 */
{ const CQ = new Function(stub + bare + '; seedJuly(); return {CTR1,PRO3,CTRS,get f1c(){return f1c;},get fbc(){return fbc;},set tab3(v){tab3=v;}};')();
  const n = h => (h.match(/<tr onclick="tab3c='요약';go\('ctr-3\//g) || []).length;
  const L = q => { CQ.f1c.q = q; return CQ.CTR1(); };
  const all = n(L('')), box = /id="cq" class="fq"/.test(L(''));
  const icb = n(L('아이씨비')) === CQ.CTRS.filter(c => c.st === '진행중' && /아이씨비/.test(c.ten)).length && n(L('아이씨비')) >= 2;
  const unit = n(L('본관 801')) === 2 && n(L('카리나|본관801')) === 1 && n(L('뉴진스|본관801')) === 1, bld = n(L('카리나빌딩')) === CQ.CTRS.filter(c => c.b === 'b1' && c.st === '진행중').length;
  const none = n(L('없는계약')) === 0 && /「없는계약」 검색 결과가 없습니다/.test(L('없는계약'));
  CQ.f1c.st = ''; const wide = n(L('아이씨비')) >= n((CQ.f1c.st = '진행중', L('아이씨비'))); CQ.f1c.q = '';
  CQ.tab3 = '계약'; CQ.fbc.q = '아이씨비'; const hb = CQ.PRO3('b1'); CQ.fbc.q = '';
  const btab = /id="cq"/.test(hb) && n(hb) === n(L('아이씨비')); CQ.f1c.q = '';
  r6.push(['계약 목록 검색 — 필터 줄 맨 앞 · 「아이씨비」는 그 임차인 계약 · 「본관 801」은 두 건물 2건 · 「카리나|본관801」 · 「뉴진스|본관801」은 1건 · 건물 이름으로도 · 없으면 「○○ 검색 결과가 없습니다」 · 계약상태 필터와 함께 · 건물 상세 계약 탭도 같은 검색 칸',
    all > 0 && box && icb && unit && bld && none && wide && btab]); }
/* 계약 상세 탭 4개 · 임대정보 수정 패널(두 항목 · 연체이자율) · 담당자 · 계약자 · 대리인 */
{ const RT = new Function(stub + bare + '; seedJuly(); return {CTR3,ciOpen,ciSave,ciHTML,cx3Open,cx3Save,ISSUE,CTRS,CPPL,CPARTY,get ci(){return ci;},get cx3(){return cx3;},set tab3c(v){tab3c=v;}};')();
  RT.tab3c = '요약'; const h = RT.CTR3('b1본관801호'), hb = RT.CTR3('b1본관301호');
  const tabs = /tab3c='자료'/.test(h) && !/tab3c='임차인'/.test(h) && !/tab3c='임대료·관리비'/.test(h) && /<div class="ct">임대료 인상 예약/.test(h)
    && /<div class="ct">청구 · 입금/.test(h) && /<div class="ct">계약자 · 대리인/.test(h) && /<dt>계약자<\/dt><dd>[^<]+<\/dd>/.test(h) && /<dt>대리인<\/dt>/.test(h) && !/<dt>합계<\/dt>/.test(h) && /정하늘/.test(h)  && /\(유\)유니버셜대부/.test(hb) && /110-482-339201/.test(hb) && !/go\('user-6'\)/.test(h) && !/초과 1대당/.test(h);
  const c = RT.CTRS.find(x => x.no === '별관201호'), ln = n => (RT.ISSUE().find(x => x.no === '별관201호').lines.find(l => l.n === n) || null);
  RT.ciOpen('b1별관301호', 'adj'); const adjH = RT.ciHTML(); const adjOk = /지금 약정액/.test(adjH) && /3,465,000원/.test(adjH) && /1,342,000원/.test(adjH);
  RT.ciOpen('b1별관201호', 'rent'); RT.ci.its.임대료.amt = '4400000'; RT.ciSave(); const needWhy = RT.ci !== null;
  RT.ci.why = '재협의'; RT.ciSave(); RT.cx3Open('b1별관201호', 'ctr'); RT.cx3.rate = '10'; RT.cx3Save(); const ok = RT.ci === null && ln('임대료').amt === 4400000 && c.rate === 10;
  RT.cx3Open('b1본관801호', 'ppl'); RT.cx3.ppl.push({n:'시험담당', t:'', tel:'', mail:'t@t.kr'}); RT.cx3Save(); const pp = RT.CPPL['b1본관801호'].length === 3;
  RT.cx3Open('b1본관301호', 'cp'); RT.cx3.diff = false; RT.cx3Save(); const pt = !RT.CPARTY['b1본관301호'];
  r6.push(['계약 상세 탭 4개(요약 · 청구·수납 · 원장 · 자료 탭) · 임대정보 수정(금액 바꾸면 사유 필수 → 4,400,000 · 연체이자율 10%) · 인상 예약 카드(추가 패널에 지금 약정액) · 담당자(대표) 추가 · 계약자 · 대리인은 계약정보 카드 · 패널 · 임차인 이름은 링크 아님 · 초과 단가 없음',
    tabs && adjOk && needWhy && ok && pp && pt]); }
/* 이력 탭 — 건물 상세 · 계약 상세에 같은 표(머리글 같음) · 건물은 건물 + 월 마감 + 그 건물 계약 전부 · 계약은 그 계약만 · 바꾸면 바로 쌓임 · 변경 전/후 펼침 */
{ const HI = new Function(stub + bare + '; seedJuly(); return {PRO3,CTR3,histB,BUILDINGS,cx3Open,cx3Save,setFh,hdOpen,hdHTML,hdDelete,get hdDel(){return hdDel;},HROWS,set tab3(v){tab3=v;},set tab3c(v){tab3c=v;},hp,get cx3(){return cx3;}};')();
  HI.tab3 = '이력'; const hb = HI.PRO3('b1'); HI.tab3c = '이력'; const hc = HI.CTR3('b1본관801호');
  const th = h => (h.match(/<thead><tr><th>일시<\/th>.*?<\/tr><\/thead>/) || [''])[0], nRow = h => (h.match(/<td><span class="bd mu">/g) || []).length;
  const same = th(hb) && th(hb) === th(hc) && /<th>대상 종류<\/th><th>계약고유이름<\/th><th>변경 유형<\/th><th>변경 요약<\/th><th>담당자<\/th>/.test(th(hb));
  const allT = HI.histB(HI.BUILDINGS[0]).every(r => /^\d{4}-\d\d-\d\d \d\d:\d\d$/.test(r.at));
  const ui = [hb, hc].every(h => !/<div class="ct">이력<\/div>/.test(h) && /<div class="fbar"><span class="rcal">/.test(h) && !/id="hq"/.test(h) && !/<select disabled/.test(h.split('<table')[0]) && /전체 담당자/.test(h) && !/class="hint"/.test(h.split('전체 담당자')[1] || ''));
  const page = nRow(hb) === 10 && /<\/table><\/div>\s*<div class="pgr">/.test(hb) && /hp\['bb1'\]=p/.test(hb);
  const f = (k, v, h) => { HI.setFh(k, v); const r = h(); HI.setFh(k, ''); return r; };
  const bOk = /마감 취소/.test(f('kind', '월 마감', () => HI.PRO3('b1'))) && /관리비 설정 — /.test(f('kind', '건물 관리비 설정', () => HI.PRO3('b1')))
    && !/<td style="white-space:nowrap">이담당<\/td>/.test(f('by', '김관리', () => HI.PRO3('b1'))) && /<td style="white-space:nowrap">김관리<\/td>/.test(f('by', '김관리', () => HI.PRO3('b1')));
  const cOk = /계약 등록/.test(f('type', '등록', () => { HI.hp['cb1본관801호'] = 9; const x = HI.CTR3('b1본관801호'); HI.hp['cb1본관801호'] = 1; return x; }))
    && /07월분 청구서/.test(f('kind', '청구', () => HI.CTR3('b1본관801호'))) && /입금 /.test(f('kind', '수납', () => HI.CTR3('b1본관801호')));
  const cOnly = /조건에 맞는 이력이 없습니다/.test(f('kind', '월 마감', () => HI.CTR3('b1본관801호'))) && !/마감 취소/.test(hc) && /담당자 추가/.test(hc) && nRow(hc) <= 10;
  HI.cx3Open('b1본관801호', 'memo'); HI.cx3.memo = '시험'; HI.cx3Save(); const live = /메모 수정/.test(HI.CTR3('b1본관801호'));
  HI.hdOpen('cb1본관801호', HI.HROWS['cb1본관801호'].findIndex(r => /담당자 추가/.test(r.sum))); const hd1 = HI.hdHTML();
  HI.hdOpen('cb1본관801호', HI.HROWS['cb1본관801호'].findIndex(r => r.kind === '수납')); const hd2 = HI.hdHTML();
  const exp = /이력 상세/.test(hd1) && /<th>변경 전<\/th>/.test(hd1) && !/>수정<\/button>|이동<\/button>|원장에서 보기/.test(hd1) && /닫기/.test(hd1) && /삭제/.test(hd1) && !/관련 원장 거래/.test(hd2) && /이력 상세/.test(hd2)
    && /hdOpen\('cb1본관801호',0\)/.test(HI.CTR3('b1본관801호')) && /<th class="c">더보기<\/th>/.test(HI.CTR3('b1본관801호'));
  const n0 = HI.HROWS['cb1본관801호'].length, di = HI.HROWS['cb1본관801호'].findIndex(r => /담당자 추가/.test(r.sum));
  HI.hdOpen('cb1본관801호', di, true); HI.hdDelete(); const kept = HI.hdHTML() !== '';
  HI.hdDel.why = '잘못 기록'; HI.hdDelete(); const h2 = HI.CTR3('b1본관801호'); const del = kept && !/담당자 추가/.test(h2) && HI.HROWS['cb1본관801호'].length === n0 - 1;
  r6.push(['이력 탭 — 건물 상세 · 계약 상세 같은 표 · 일시는 모두 시각까지 · 변경 이력과 같은 필터 줄(기간 · 대상 종류 · 변경 유형 · 담당자, 건물 · 검색 없음 · 카드 제목 없음) · 안내 문구 없음 · 한 페이지 10줄(페이지 번호) · 건물은 월 마감 · 관리비 설정 · 모든 계약 · 계약은 그 계약만 · 수정하면 바로 쌓임 · 더보기(상세 · 삭제) · 줄을 누르면 상세 패널(변경 전/후 · 닫기 · 삭제만, 원장 거래 없음) · 삭제는 사유 필수',
    same && allT && ui && page && bOk && cOk && cOnly && live && exp && del]); }
/* 자료 탭 — 건물 · 계약 같은 표 · 같은 필터 줄(카테고리 · 기간) · 빈 계약도 표 모양 그대로 */
{ const DF = new Function(stub + bare + '; return {PRO3,CTR3,setFdoc,set tab3(v){tab3=v;},set tab3c(v){tab3c=v;}};')();
  DF.tab3 = '자료'; DF.tab3c = '자료'; const hb = DF.PRO3('b1'), hc = DF.CTR3('b1본관801호'), he = DF.CTR3('b1본관B201호');
  const th = h => (h.match(/<thead>.*?<\/thead>/s) || [''])[0].replace(/onclick="[^"]*"/g, ''), fb = h => (h.match(/<div class="fbar"[\s\S]*?<\/div>/) || [''])[0];
  const same = th(hb) === th(hc) && th(hc) === th(he) && /<th>귀속 대상<\/th>/.test(th(hb)) && /전체 카테고리/.test(fb(hb)) && /class="rcal"/.test(fb(hc)) && /class="rcal"/.test(fb(he));
  const empty = /조건에 맞는 자료가 없습니다/.test(he) && /<tbody>/.test(he);
  DF.setFdoc('c', '계약서'); const fc = DF.PRO3('b1'); DF.setFdoc('c', ''); DF.setFdoc('from', '2026-07-11'); const fp = DF.PRO3('b1'); DF.setFdoc('from', '');
  r6.push(['자료 탭 — 건물 · 계약 · 자료 보관함 같은 표 · 같은 필터 줄(기간 · 카테고리 · 귀속 대상(건물 상세만) · 담당자, 건물 필터 없음) · 자료 없는 계약도 표 모양 · 카테고리 · 기간 필터가 걸러짐',
    same && empty && /임대차계약서/.test(fc) && !/등기부등본/.test(fc) && !/임대차계약서 본관801호/.test(fp)]); }
/* 수납 내역 · 미납 관리 더보기 — 입금 확인(그 임차인의 입금만 거른 입금 매칭) · 수납 처리는 없다 → 명세변경_261108 25 */
{ const MV = new Function(stub + bare + '; seedJuly(); return {PAY6,PAY2,PAY13,CTR3,ledBtns,ledgerOf,depCheck,normName,RC,MORE,set tab3c(v){tab3c=v;}};')();
  MV.RC.f = {b:'b1', ym:'2026-07', st:'', ten:''}; MV.MORE.length = 0; const h = MV.PAY6();
  const at = no => MV.MORE.find(m => m[0].go === `depCheck('b1${no}')`);
  const bc = at('별관301호'), sc = at('본관101호');
  MV.MORE.length = 0; const h2 = MV.PAY2(), p2 = MV.MORE.find(m => m[0].go === `depCheck('b1별관301호')`);
  const lb = MV.ledBtns('b1별관301호', MV.ledgerOf('b1별관301호')), sm = MV.MORE[MV.MORE.length - 2];
  MV.tab3c = '원장';
  const none = ![h, h2, MV.CTR3('b1별관301호')].some(x => /수납 처리/.test(x)) && sm.map(i => i.t).join() === '과납 환불';
  /* 비씨에이전시의 7월 입금은 7/31 한 건뿐이다 */
  const all = MV.PAY13(); MV.depCheck('b1별관301호'); const one = MV.PAY13();
  const nAll = (all.match(/class="mqi /g) || []).length, nOne = (one.match(/class="mqi /g) || []).length;
  const f = MV.RC.f, filt = f.b === 'b1' && f.ym === '2026-07' && f.ten === MV.normName('(주)비씨에이전시') && nAll > 1 && nOne === 1
    && /<span class="t">07-31 08:43<\/span><span class="nm">\(주\)비씨에이전시<\/span>/.test(one) && /<option value="[^"]*" selected>\(주\)비씨에이전시<\/option>/.test(one);
  MV.RC.f.ten = ''; const back = (MV.PAY13().match(/class="mqi /g) || []).length === nAll;
  r6.push(['수납 처리 없음 — 수납 내역 · 미납 관리 더보기는 「입금 확인」 · 원장 수납 ▾는 과납 환불만 · 입금 확인은 그 임차인 입금만 거른 입금 매칭(비씨에이전시 7월은 07-31 한 건) · 전체 임차인으로 되돌림',
    /moreOpen\(/.test(h) && bc && sc && bc.map(i => i.t).join() === '입금 확인,청구서 보기,원장 보기' && !bc[0].off && !sc[0].off && sc[2].go.includes(`go('ctr-3/b1본관101호')`)
    && p2 && p2.map(i => i.t).join() === '입금 확인' && none && filt && back]); }
/* 메뉴 — 정기 청구(정산 → 발행 → 마감, 순서대로)와 수납(입금 매칭 · 수납 내역 · 미납 관리, 아무 때나)을 나눈다 */
{ const MN = new Function(stub + bare + '; seedJuly(); return {MENU,PAY12,mc12,mcApply,MC,MORE,set f12(v){f12=v;}};')();
  const g = k => (MN.MENU.find(m => m.k === k) || {items: []}).items.map(i => i.n).join(' → ');
  const mm = () => MN.MORE.map(m => m.map(i => i.t + (i.off ? '×' : '') + ':' + i.go).join()).find(x => /mc12\('b2'/.test(x)) || '';
  MN.f12 = '2026-07'; MN.MORE.length = 0; const h0 = MN.PAY12(), m0 = mm(); MN.mc12('b2', 'close'); MN.mcApply(); MN.MORE.length = 0; const h1 = MN.PAY12(), m1 = mm();
  r6.push(['메뉴 — 청구 관리: 관리비 정산 → 청구서 발행(누르면 청구 현황 PAY-12) · 수납 관리: 입금 매칭 · 수납 내역 · 미납 관리(누르면 수납 현황 PAY-14) · 청구 현황은 달을 고르고 건물마다 정산 · 청구서 · 수납 · 미납 · 마감 · 더보기(⋮)에 마감 · 마감 취소(못 하는 쪽은 흐림) · 7월 테온하우스 마감하면 마감이 흐려지고 마감 취소가 열림 · 보고서 발행 버튼 없음',
    g('청구') === '관리비 정산 → 청구서 발행' && g('수납') === '입금 매칭 → 수납 내역 → 미납 관리'
    && /<h1>청구 현황<\/h1><span class="sid">PAY-12/.test(h0) && /이 달 청구분 미납/.test(h0) && /^마감:mc12\('b2','close'\),마감 취소×/.test(m0) && MN.MC.b2['2026-07'] && /^마감×:.*마감 취소:mc12\('b2','undo'\)/.test(m1) && !/<span class="more" onclick="mc12/.test(h0) && !/보고서 발행/.test(h0 + h1)
    && MN.MENU.find(m => m.k === '청구').g === '청구 관리' && MN.MENU.find(m => m.k === '수납').g === '수납 관리' && MN.MENU.find(m => m.k === '청구').over === 'pay-12' && MN.MENU.find(m => m.k === '수납').over === 'pay-14']); }
/* 상계 취소를 막는 셋째 경우 — 상계로 채운 청구를 감액해 생긴 과납을 이미 환불했으면 취소할 수 없다 → 확인요청 답변 질문 7 */
{ const OX = new Function(stub + bare + '; seedJuly(); return {openOffset,payConfirm,addCut,openRefund,ovConfirm,cancelWhyNot,payRec,BILLS,PAYEV,overOf};')();
  const k = 'b1별관301호'; OX.openOffset(k); OX.payConfirm();
  const dep = Object.values(OX.PAYEV).flat().filter(e => e.dep.startsWith('m')).pop().dep, rec = OX.payRec(dep);
  const b = OX.BILLS.find(i => i.k === k && i.ym === '2026-07' && i.n === '임대료');
  OX.addCut(b.id, 100000, '2026-08-10', '시험', 90909, 9091); const before = OX.cancelWhyNot('pay', rec);
  OX.openRefund(k); OX.ovConfirm(); const after = OX.cancelWhyNot('pay', rec);
  r6.push(['상계 취소 — 상계로 채운 7월 임대료를 10만 감액(과납 10만) → 아직 취소 가능 · 그 뒤 과납을 환불하면 「이 상계로 생긴 과납을 이미 환불했거나 다음 청구에 썼습니다」로 막힘',
    OX.overOf(k) === 0 && before === '' && /이 상계로 생긴 과납을 이미 환불했거나 다음 청구에 썼습니다/.test(after)]); }
{ const DD = new Function(stub + bare + '; seedJuly(); return {PAY2,f2};')();
  DD.f2.dd = '30'; const h30 = DD.PAY2(); DD.f2.dd = '60'; const h60 = DD.PAY2();
  r6.push(['미납 관리 연체일수 필터 — 30일 이상이면 비씨에이전시(41일)만 · 60일 이상이면 없음', /별관301호/.test(h30) && !/본관B201호/.test(h30) && /60일 이상 밀린 계약이 없습니다/.test(h60)]); }
{ const MT = new Function(stub + bare + '; seedJuly(); return {CTR3,MORE,set tab3c(v){tab3c=v;}};')();
  MT.tab3c = '청구·수납'; MT.MORE.length = 0; const h = MT.CTR3('b1별관301호'); const m1 = MT.MORE.slice(); MT.MORE.length = 0; const h2 = MT.CTR3('b1본관101호'); const m2 = MT.MORE.slice();
  const due = m1.filter(m => m[0].t === '상세' && !m[0].off).length === 2 && m1.every(m => m[1].t === '청구서 보기') && m2.length && m2.every(m => m[0].off);
  r6.push(['계약 상세 청구·수납 탭 — 비씨에이전시 6·7월 줄 · 납부마감일 칸 · 월 마감일 칸(6월 07-03) · 더보기(상세 · 청구서 보기) · 미납 없는 달은 상세 흐림 · 합계 줄 없음',
    /2026년 07월분/.test(h) && /2026년 06월분/.test(h) && /<div>납부마감일<\/div>/.test(h) && /<div>2026-07-31<\/div>/.test(h) && /<div>납부마감일<\/div><div>월 마감일<\/div>/.test(h) && /<div>2026-07-03<\/div>/.test(h) && due && !/<div>합계<\/div>/.test(h)]); }
{ const LF = new Function(stub + bare + '; seedJuly(); return {CTR3,f3,set tab3c(v){tab3c=v;},set g3All(v){g3All=v;}};')();
  LF.tab3c = '원장'; LF.g3All = true; const k = 'b1별관301호';
  const h0 = LF.CTR3(k); LF.f3.tp = '수납'; const h1 = LF.CTR3(k); LF.f3.tp = '환불'; const h2 = LF.CTR3(k); LF.f3.tp = '';
  const tp = h => (h.match(/<span class="bd [^"]*">(청구|수납|감액|환불|보증금 [가-힣]+)( 취소)?<\/span>/g) || []).map(x => x.replace(/<[^>]+>/g, ''));
  r6.push(['원장 거래유형 필터 — 전체 거래유형 · 청구 · 감액 · 수납 · 환불 · 보증금 예치 · 상계 · 반환 · 수납을 고르면 수납 줄만(잔액은 그대로) · 환불이 없으면 「조건에 맞는 거래가 없습니다」',
    /전체 거래유형/.test(h0) && /<option value="보증금 상계"/.test(h0) && tp(h0).includes('청구') && tp(h1).length > 0 && tp(h1).every(x => /^수납/.test(x))
    && /조건에 맞는 거래가 없습니다/.test(h2)]); }
{ const FT = new Function(stub + bare + '; seedJuly(); return {CTR3month,CTRS,f7,set g7All(v){g7All=v;}};')();
  const k = 'b1별관301호', c = FT.CTRS.find(x => x.b === 'b1' && x.no === '별관301호');
  const h0 = FT.CTR3month(c, k);
  FT.f7.per = '1'; const h1 = FT.CTR3month(c, k); FT.f7.per = '';
  FT.f7.st = '미납·부분납'; const h2 = FT.CTR3month(c, k); FT.f7.st = '완납'; const h3 = FT.CTR3month(c, k); FT.f7.st = '';
  FT.g7All = true; const h4 = FT.CTR3month(c, k);
  r6.push(['계약 상세 청구·수납 탭 필터 — 기간(청구년월 기준) · 납부상태 · 전체 펼치기 · 합계 줄 없음 · 최근 1개월이면 8월분만 · 비씨에이전시는 완납 달이 없음 · 전체 펼치면 항목 줄(임대료)',
    /전체 기간/.test(h0) && /전체 납부상태/.test(h0) && /title="전체 펼치기"/.test(h0) && !/임대료/.test(h0)
    && /2026년 08월분/.test(h1) && !/2026년 07월분/.test(h1) && /2026년 06월분/.test(h2) && /2026년 07월분/.test(h2)
    && /조건에 맞는 달이 없습니다/.test(h3) && /title="전체 접기"/.test(h4) && /임대료/.test(h4)]); }
/* 확인요청 답변 4단계 — 질문 8(기타 주차 ⓘ) · 질문 10(보증금 기록 취소는 슈퍼관리자만) · 질문 11-2(수정세금계산서 대상) · 확인 3(부가세 원 미만 절사) */
{ const Q = new Function(stub + bare + '; seedJuly(); addCut("2026-07|본관101호|임대료",110000,"2026-08-07","7월 임대료 일부 감면"); return {CTR3,LEDG,ledMore,ledOpen,ledHTML,vehOpen,vehHTML,openDepIn,diSet,diConfirm,setDirect,directSum,BILL,set tab3c(v){tab3c=v;}};')();
  const k = 'b1본관101호'; Q.tab3c = '원장'; Q.openDepIn(k); Q.diSet('amt', '100000'); Q.diConfirm(); const h = Q.CTR3(k);
  const G = Object.values(Q.LEDG), cut = G.find(x => x.type === '감액'), bill = G.filter(x => x.type === '청구'), dep = G.find(x => x.type === '보증금 예치' && !x.items[0].cxd && x.g.startsWith('di'));
  if (cut) Q.ledOpen(cut.key); const hd = Q.ledHTML();
  const cx = m => (m.find(i => i.t === '취소') || {});
  const q11 = cut && cut.mtax && bill.every(x => !x.mtax) && /수정세금계산서 대상/.test(h) && /홈택스에서 위 공급가액 · 부가세로 발행합니다/.test(hd);
  const q10 = dep && cx(Q.ledMore(dep)).title === '슈퍼관리자만 취소할 수 있습니다' && cut && !cx(Q.ledMore(cut)).title;
  Q.vehOpen('b1', 10); const v1 = Q.vehHTML(); Q.vehOpen('b1', 1); const v2 = Q.vehHTML();
  const q8 = !/기록용입니다/.test(v1) && !/기록용입니다/.test(v2);
  Object.keys(Q.BILL.parking.direct || {}).forEach(n => Q.setDirect('parking', n, '0')); Q.setDirect('parking', '본관801호', '83335');
  const c3 = Q.directSum('parking') === 83335 && Q.BILL.parking.vat === 8333;
  r6.push(['확인요청 답변 — 기타 주차 요금부과 ⓘ(기록용) · 보증금 예치 취소는 「슈퍼관리자만」(감액 취소는 아님) · 세금계산서 항목 감액 줄에 「수정세금계산서 대상」(상세에 홈택스 안내 · 청구 줄은 없음) · 직접 입력 부가세 절사 83,335 → 8,333',
    q8 && q10 && q11 && c3]); }
/* 명세변경 26 — 세금계산서 발행 정보: 건물의 발행 명의(임대인과 따로 · 미입력 표시 · 한 명이면 기본값) · 임차인의 받는 이메일 · 종사업장번호 */
{ const TX = new Function(stub + bare + '; seedJuly(); return {t요약,BUILDINGS,BTAX,beOpen,beSave,nbInit,nbTx,nbTxSet,PRO2,CTR2,ncInit,ncLookup,CTR3,get be(){return be;},get nb(){return nb;},get nc(){return nc;},set tab3c(v){tab3c=v;}};')();
  const bd = id => TX.BUILDINGS.find(b => b.id === id);
  const h1 = TX.t요약(bd('b1')), h2 = TX.t요약(bd('b2'));
  const sum = /105-86-73318/.test(h1) && !/미입력/.test(h1) && !/미입력/.test(h2) && /등록된 세금계산서 정보가 없습니다/.test(h2) && /세금계산서 정보/.test(h1);   /* B-26 · B-35: 미입력 경고 없음 · 카드 이름 세금계산서 정보 */
  const keep = true;
  TX.beOpen('b2', 'tax'); const blank = TX.be.f.biz === '' && !TX.be.f.dflt;
  TX.be.f.n = '뉴진스하우스 공동사업자'; TX.be.f.sub = '12'; TX.beSave(); const subBad = TX.be !== null;
  TX.be.f.sub = '0001'; TX.beSave(); const saved = TX.be === null && TX.BTAX.b2.sub === '0001' && !/세금계산서 발행 명의 미입력/.test(TX.t요약(bd('b2')));
  TX.nbInit(); TX.nb.owners[0].biz = '123-45-67890'; TX.nb.owners[0].n = '홍길동'; TX.nb.owners[0].kind = '개인사업자'; TX.nb.addr = '서울 어딘가 1';
  const d1 = TX.nbTx('biz') === '123-45-67890' && TX.nbTx('ceo') === '홍길동' && TX.nbTx('addr') === '서울 어딘가 1' && /세금계산서 정보/.test(TX.PRO2());
  TX.nb.owners.push({biz: '999-99-99999', n: '둘째', kind: '개인', share: '50'}); const d2 = TX.nbTx('biz') === '';
  TX.nbTxSet('jong', '비주거용 건물 임대업'); TX.nb.owners.pop(); const d3 = TX.nbTx('biz') === '' && TX.nbTx('jong') === '비주거용 건물 임대업';
  TX.ncInit(); TX.nc.biz = '211-86-40519'; TX.ncLookup(); const ct = TX.nc.tm1 === 'account@bcagency.kr' && /세금계산서 이메일/.test(TX.CTR2()) && /종사업장번호/.test(TX.CTR2());
  TX.tab3c = '요약'; const c1 = TX.CTR3('b1본관301호'), c2 = TX.CTR3('b1본관501호');
  const ten = /<dt>세금계산서 이메일<\/dt><dd><span style="color:var\(--warn\)">미입력/.test(c1) && /kw\.tax@kwintl\.com · kw\.fin@kwintl\.com/.test(c2) && /<dt>종사업장번호<\/dt><dd>0002/.test(c2);
  r6.push(['세금계산서 발행 정보(명세변경 26) — 건물 요약에 발행 명의 카드 · 비면 기본 정보에 「세금계산서 발행 명의 미입력」 · 수정 패널(종사업장번호 4자리) · 등록 때 임대인 한 명이면 기본값(공동이면 비움 · 고치면 그대로) · 계약 등록에 받는 이메일 2칸 · 종사업장번호(기존 임차인이면 불러옴) · 계약정보에 받는 이메일 · 미입력 표시',
    sum && keep && blank && subBad && saved && d1 && d2 && d3 && ct && ten]); }
/* 명세변경 27-3 — 청구 감액도 그 달 미납 합계를 줄인다. 감액한 날부터 줄어든 금액으로 센다 */
{ const LC = new Function(stub + bare + '; seedJuly(); return {lateCalc,addCut,BILLS};')();
  const k = 'b1별관301호', r = LC.BILLS.find(i => i.k === k && i.ym === '2026-07' && i.n === '임대료');
  const a = LC.lateCalc(k, '2026-07').fee; LC.addCut(r.id, r.amt, '2026-08-05', '검증'); const P = LC.lateCalc(k, '2026-07');
  r6.push(['연체료 — 청구 감액한 날부터 줄어든 미납 합계로 셈(비씨에이전시 7월분 임대료 8/5 전액 감액 → 16,740 → 8,370 + 2,674 = 11,044)',
    a === 16740 && P.fee === 11044 && P.periods.length === 2 && P.periods[1].bal === 1626998]); }
/* 명세 대조에서 고친 셋 — 연체료 청구도 감액(14-3) · 준비중 보증금을 다 받으면 진행중 안내(13-2) · 퇴거 계약 반환은 청구 전 연체료도 막음(질문 15) */
{ const AU = new Function(stub + bare + '; seedJuly(); return {cutBills,BILLS,CTRS,ckey,ctrDeposit,openDepIn,diHTML,drOwed,feeUntil,ledgerOf,TODAY_S};')();
  const k = 'b1별관301호', c = AU.CTRS.find(x => AU.ckey(x) === k);
  AU.BILLS.push({id: 'fee|' + k + '|t', k, no: c.no, n: '연체료', ym: '2026-08', amt: 5000, fee: true, date: AU.TODAY_S, sq: 99999});
  const fee = AU.cutBills(k).some(i => i.id === 'fee|' + k + '|t'); AU.BILLS.pop();
  const k2 = 'b1본관101호', c2 = AU.CTRS.find(x => AU.ckey(x) === k2), st0 = c2.st, d0 = c2.dep;
  c2.st = '준비중'; c2.dep = AU.ctrDeposit(c2) + 1000000; AU.openDepIn(k2); const ready = /보증금을 모두 받습니다/.test(AU.diHTML()); c2.st = '진행중'; const notReady = !/보증금을 모두 받습니다/.test(AU.diHTML()); c2.st = st0; c2.dep = d0;
  const s0 = c.st; c.st = '종료됨'; const f = AU.feeUntil(k, AU.TODAY_S), ow = AU.drOwed(k); c.st = s0;
  const ret = f > 0 && ow === Math.max(0, AU.ledgerOf(k).bal.매출채권) + f;
  r6.push(['연체료 청구도 청구 감액 대상 · 준비중 계약 보증금 예치로 약정액에 이르면 「보증금을 모두 받습니다」(진행중 계약은 없음) · 종료된 계약의 보증금 반환은 미납 + 청구 전 연체료로 막음',
    fee && ready && notReady && ret]); }
/* 명세서 미리보기 — 보내기 전에 PDF 그대로 본다. 계정마다 시작 잔액 → 거래 → 끝 잔액이 맞아떨어진다 */
{ const SP = new Function(stub + bare + '; seedJuly(); return {stOpen,stSet,stHTML,stLines,stSum,get st(){return st;}};')();
  const k = 'b1별관301호'; SP.stOpen(k); const h0 = SP.stHTML(), h1 = h0;
  const S = SP.stSum(k, SP.st.from, SP.st.to), ok = ['매출채권', '임대보증금'].every(a => { const L = SP.stLines(k, SP.st.from, SP.st.to, a);
    return L.length > 0 && L[L.length - 1].bal === S[a].close && L.reduce((x, l) => x + l.dr - l.cr, 0) === (a === '매출채권' ? 1 : -1) * (S[a].close - S[a].open); });
  r6.push(['명세서 보내기 — 누르면 바로 보낼 PDF 그대로(원장 명세서 · 받을 돈 · 보증금마다 시작 잔액 · 거래 · 끝 잔액 · 청구서 한 줄) · 받는 사람 · 메모 · 아래는 내려받기(PDF · 엑셀) · 메일 보내기뿐(미리보기 · 닫기 버튼 없음) · 줄 잔액이 끝 잔액과 맞음',
    !/미리보기<\/button>|돌아가기|>닫기</.test(h0) && /원장 명세서/.test(h1) && /시작 잔액/.test(h1) && /26\.07월분 청구서/.test(h1) && /내려받기 ▾/.test(h1) && /메일 본문에 붙일 말/.test(h1) && /stSend\(\)">메일 보내기/.test(h1) && ok]); }
/* 청구서 모양 · 미리보기 — 청구서 발행 · 청구서 보기 · 청구 추가 · 해지 처리 · 미납 안내가 같은 청구서 모양을 쓴다 */
{ const PV = new Function(stub + bare + '; seedJuly(); return {pv1Open,billView,ipvHTML,fixOpen,fxSet,pvAdhOpen,termOpen,termSet,pvTermOpen,unbilled,termMode,CTRS,ckey,TERMS,ISS,BILLS,pvDueOpen,f1,get tm(){return tm;},get ipv(){return ipv;}};')();
  const k = 'b1별관301호', c = PV.CTRS.find(x => PV.ckey(x) === k), pay = h => (h.match(/납부하실 금액(?: \(미납액\))?<\/span><span[^>]*>([^<]+)/) || [])[1];
  PV.f1.b = 'b1'; PV.f1.ym = '2026-08'; PV.pv1Open(null); const n8 = PV.ipv.docs().length, h8 = PV.ipvHTML();
  PV.billView(k, '2026-07'); const h7 = PV.ipvHTML();
  const reg = n8 > 1 && /청구서 \d+장/.test(h8) && /이번 청구 합계/.test(h8) && /청구서 보기/.test(h7) && /이월 미납액/.test(h7) && pay(h7) === '10,176,383원' && /국민은행/.test(h7);
  PV.fixOpen(k, 'add'); PV.fxSet('name', '엘리베이터 사용료'); PV.fxSet('amt', '100000'); PV.pvAdhOpen(); const ha = PV.ipvHTML();
  const adh = /비정기/.test(ha) && pay(ha) === '110,000원' && /돌아가기/.test(ha) && /메일 보내고 발행/.test(ha) && PV.ipv.prev === 'fix';
  const nb = PV.BILLS.length, modes = ['2026-08-15', '2026-08-25'].map(out => { PV.termOpen(k); PV.termSet('out', out); const U = PV.unbilled(c, out, PV.termMode(k, out)); if (U[0]) PV.tm.est[U[0].code] = '50000';
    PV.pvTermOpen(); return PV.ipv.docs().map(d => d.label.split(' (')[0] + ':' + (d.html.match(/퇴거 예상분/g) || []).length).join(); });
  const term = modes[0] === '8월분 마지막 청구서:2' && modes[1] === '8월분 정기 청구서:2' && !PV.TERMS[k] && !PV.ISS[k] && PV.BILLS.length === nb;
  PV.pvDueOpen([k]); const hd = PV.ipvHTML(); const due = /미납 안내/.test(hd) && /2026년 7월분/.test(hd) && /연체일수/.test(hd) && /미납 안내 메일 1건/.test(hd) && [h8, h7, ha, hd].every(h => /PDF 다운로드/.test(h));
  r6.push(['청구서 모양 하나로 미리보기 — 청구서 발행(고른 것 · 없으면 전체, 여러 장이면 고름) · 청구서 보기(7월분은 발행한 날 기준 납부하실 금액 10,176,383) · 청구 추가(110,000 · 돌아가기 · 메일 보내고 발행) · 해지 처리(8/15 마지막 청구서 한 장 · 8/25 퇴거 예상분이 실린 정기 청구서, 저장 전에는 아무것도 기록 안 함) · 미납 안내',
    reg && adh && term && due]); }
/* 해지 취소(명세변경 31) — 해지 처리가 기록한 것만 되돌린다. 청구일 전 · 바로 발행 · 발행 뒤 모두 해지 처리 전과 같아진다 · 입금이 들어갔으면 막는다 */
{ const mk = () => new Function(stub + bare + '; seedJuly(); return {issue1,termOpen,termSet,termSave,tcxOpen,tcxConfirm,tcxWhyNot,tcxHTML,ISSUE,ledgerOf,feeUntil,TERMS,ISS,FEE_CUT,PAID,BILLS,CANCELS,CTRS,ckey,MORE,CTR3,get tcx(){return tcx;},get tm(){return tm;},set f1b(v){f1.b=v;},set tab3c(v){tab3c=v;}};')();
  const k = 'b1별관301호';
  const res = [['2026-08-25', 0], ['2026-08-15', 0], ['2026-08-25', 1]].map(([out, pre]) => { const G = mk(); G.f1b = 'b1'; if (pre) G.issue1([k]);
    const sig = () => JSON.stringify([G.ISSUE().find(c => c.k === k).sum, G.ledgerOf(k).bal.매출채권, G.FEE_CUT[k] || null, G.feeUntil(k, '2026-08-10'), !!G.ISS[k]]);
    const a = sig(); G.termOpen(k); G.termSet('out', out); G.termSet('why', '시험'); G.tm.est.elec = '100000'; G.termSave(false); const m = sig();
    G.tcxOpen(k); const h = G.tcxHTML(); G.tcx.why = '잘못 넣음'; G.tcxConfirm(); return a === sig() && a !== m && !G.TERMS[k] && /되돌리는 것/.test(h); });
  const B = mk(); B.f1b = 'b1'; B.termOpen(k); B.termSet('out', '2026-08-15'); B.termSet('why', '시험'); B.termSave(false);
  const ib = B.ISS[k].bills[0]; B.PAID[ib.id] = 1000; const blocked = /입금\(보증금 상계 포함\)이 들어갔습니다/.test(B.tcxWhyNot(k)); B.tcxOpen(k); B.tcx.why = 'x'; B.tcxConfirm(); const kept = !!B.TERMS[k];
  B.PAID[ib.id] = 0; B.tab3c = '요약'; B.MORE.length = 0; B.CTR3(k); const menu = B.MORE.some(m => m.some(i => i.t === '해지 취소' && !i.off));
  const C = mk(); C.tab3c = '요약'; C.MORE.length = 0; C.CTR3(k); const menuOff = C.MORE.some(m => m.some(i => i.t === '해지 취소' && /해지 처리하지 않은/.test(i.off || '')));
  r6.push(['해지 취소 — 계약 ⋮ › 해지 취소(사유 없이) · 8/25(청구일 전) · 8/15(마지막 청구서 바로 발행 → 청구 취소) · 발행 뒤 8/25(해지 청구서 · 일할 감액 취소) 모두 청구 금액 · 원장 잔액 · 연체료 정리일 · 발행 상태가 해지 처리 전과 같음 · 해지 청구에 입금이 있으면 막힘 · 해지 처리 안 한 계약은 흐림',
    res.every(Boolean) && blocked && kept && menu && menuOff]); }
const bad6 = r6.filter(x => !x[1]);
if (bad6.length) fail = 1;
console.log('⑥ 수납 기록 ' + (bad6.length ? '✗ ' + bad6.map(x => x[0]).join(' / ') : 'OK — ' + r6.length + '개 검산'));
process.exit(fail);
