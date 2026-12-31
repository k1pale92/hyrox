/* 하이록스훈련 앱에서 가져온 계산 부분: 날짜, 수업 글 읽기, 캡처 읽기, 예상 기록 */
"use strict";
var HX=HX||{}, GYM=GYM||[];
var DAY = 864e5;
function dn(y,m,d){ return Math.round(Date.UTC(y,m,d)/DAY); }
function todayDn(){ var t=new Date(); return dn(t.getFullYear(),t.getMonth(),t.getDate()); }
function dd(n){ return new Date(n*DAY); }
function key(n){ var d=dd(n); return d.getUTCFullYear()+'-'+String(d.getUTCMonth()+1).padStart(2,'0')+'-'+String(d.getUTCDate()).padStart(2,'0'); }
function keyDn(k){ var p=k.split('-').map(Number); return dn(p[0],p[1]-1,p[2]); }
function md(n){ var d=dd(n); return (d.getUTCMonth()+1)+'/'+d.getUTCDate(); }
function dow(n){ return (dd(n).getUTCDay()+6)%7; }
var DOWK=['월','화','수','목','금','토','일'];
function S(kind,title,lines,km,extra){ var o={kind:kind,title:title,lines:lines||[],km:km||0}; if(extra) for(var k in extra) o[k]=extra[k]; return o; }
var MODES={
  full:{n:'풀 시뮬레이션',s:'풀',d:'8km + 스테이션 8개 전체',k:'full'},
  short:{n:'단축 시뮬레이션',s:'단축',d:'모든 거리 · 개수를 같은 비율로 줄여요',k:'half'},
  custom:{n:'임의 시뮬레이션',s:'임의',d:'구간을 고르고 구간마다 러닝 km · 스테이션 m 또는 개수를 정해요',k:'half'}
};
var SEGQ=[{q:1,u:'km'},{q:1000,u:'m'},{q:1,u:'km'},{q:50,u:'m'},{q:1,u:'km'},{q:50,u:'m'},{q:1,u:'km'},{q:80,u:'m'},{q:1,u:'km'},{q:1000,u:'m'},{q:1,u:'km'},{q:200,u:'m'},{q:1,u:'km'},{q:100,u:'m'},{q:1,u:'km'},{q:100,u:'개'}];
var SEGNAME=['Run 1','스키에르그','Run 2','슬레드 푸시','Run 3','슬레드 풀','Run 4','버피 브로드 점프','Run 5','로잉','Run 6','파머스 캐리','Run 7','샌드백 런지','Run 8','월볼'];
var STKEYS=['ski','push','pull','bbj','row','farm','lunge','wb'];
var TESTS=[
  {k:'5k',  l:'5km 러닝',          n:'5km 러닝',     q:5000, u:'m', run:true, t:1440, tl:'24:00 (12월)'},
  {k:'10k', l:'10km 러닝',         n:'10km 러닝',    q:10000,u:'m', run:true, t:2880, tl:'48:00 (3월)'},
  {k:'ski', l:'스키에르그 1000m',  n:'스키에르그',   q:1000, u:'m', t:275, pace:500},
  {k:'push',l:'슬레드 푸시 50m',   n:'슬레드 푸시',  q:50,   u:'m', t:180},
  {k:'pull',l:'슬레드 풀 50m',     n:'슬레드 풀',    q:50,   u:'m', t:285},
  {k:'bbj', l:'버피 브로드 점프 80m',n:'버피 브로드 점프',q:80,u:'m', t:270},
  {k:'row', l:'로잉 1000m',        n:'로잉',         q:1000, u:'m', t:285, pace:500},
  {k:'farm',l:'파머스 캐리 200m',  n:'파머스 캐리',  q:200,  u:'m', t:115},
  {k:'lunge',l:'샌드백 런지 100m', n:'샌드백 런지',  q:100,  u:'m', t:295},
  {k:'wb',  l:'월볼 100개',        n:'월볼',         q:100,  u:'개', t:375},
  {k:'half',l:'단축 · 임의 시뮬레이션',n:'단축 · 임의 시뮬레이션', t:null, tl:'—'},
  {k:'full',l:'풀 시뮬레이션 / 대회',n:'풀 시뮬레이션', t:4980, tl:'1:23:00'}
];
function testMeta(k){ for(var i=0;i<TESTS.length;i++) if(TESTS[i].k===k) return TESTS[i]; return null; }
function parseT(s){ s=String(s||'').trim(); if(!s) return null;
  if(/^\d{3,6}$/.test(s)){ var d6=s.padStart(6,'0'), hh=+d6.slice(0,2), mm=+d6.slice(2,4), ss=+d6.slice(4); if(mm>59||ss>59) return null; var tt=hh*3600+mm*60+ss; return tt>0?tt:null; }
  var p=s.split(':'); var t=0; for(var i=0;i<p.length;i++){ var x=Number(p[i]); if(!isFinite(x)||x<0) return null; t=t*60+x; } return t>0?Math.round(t):null; }
function fmtT(t){ if(t==null||!isFinite(t)) return '—'; t=Math.round(t); var h=Math.floor(t/3600), m=Math.floor(t%3600/60), s=t%60; return (h?h+':'+String(m).padStart(2,'0'):m)+':'+String(s).padStart(2,'0'); }
function best(k){ var b=null; store.tests.forEach(function(e){ if(e.k===k && (b===null||e.s<b.s)) b=e; }); return b; }
function latest(k){ var b=null; store.tests.forEach(function(e){ if(e.k===k && (b===null||e.d>b.d)) b=e; }); return b; }
function est10k(){
  var a=latest('10k'), b=latest('5k'), c=null;
  if(a) c={s:a.s,d:a.d,src:'10km '+fmtT(a.s)+' ('+a.d.slice(5).replace('-','/')+')'};
  if(b && (!a || b.d>a.d)) c={s:Math.round(b.s*2.085),d:b.d,src:'5km '+fmtT(b.s)+' 환산 ('+b.d.slice(5).replace('-','/')+')'};
  return c||{s:3120,src:'기본값 10km 52:00'};
}
function bodyKg(){ return Number(store.goal&&store.goal.kg)||78; }
var GOAL0={type:'single',div:'hyrox-open',g:'M',ag:'45-49',pct:25,set:false,est:'group',kg:null};
var col=null;
function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
var ST9=[['run','러닝'],['ski','스키에르그'],['push','슬레드 푸시'],['pull','슬레드 풀'],['bbj','버피 브로드 점프'],['row','로잉'],['farm','파머스 캐리'],['lunge','샌드백 런지'],['wb','월볼']];
var MOVES=[
  {k:'bbj',  n:'버피 브로드 점프', re:/burpee\s*broad\s*jump|\bbbj\b|버피\s*브로드/gi, w:{bbj:1}},
  {k:'sledpush',n:'슬레드 푸시', re:/sled\s*push|슬레드\s*푸시/gi, w:{push:1}},
  {k:'sledpull',n:'슬레드 풀', re:/sled\s*pull|슬레드\s*풀/gi, w:{pull:1}},
  {k:'rope', n:'로프 풀',       re:/rope\s*pull/gi, w:{pull:1,row:.2}},
  {k:'farm', n:'파머스 캐리',   re:/farmer'?s?\s*carry|파머스/gi, w:{farm:1}},
  {k:'wb',   n:'월볼',          re:/wall\s*ball(\s*shot)?s?|\bwbs\b|월볼/gi, w:{wb:1}},
  {k:'lunge',n:'런지',          re:/lunges?|런지/gi, w:{lunge:1}},
  {k:'ski',  n:'스키에르그',    re:/ski\s*erg|\bski\b|스키/gi, w:{ski:1}},
  {k:'rowx', n:'로우(당기기)',  re:/(ring|barbell|dumbbell|db|kb|bent[\s-]*over|seated|cable)\s*rows?/gi, w:{pull:.5,row:.2}},
  {k:'row',  n:'로잉',          re:/rowing|\brow\b|로잉/gi, w:{row:1}},
  {k:'bike', n:'바이크',        re:/bike(\s*erg)?|assault|echo|싸이클|사이클/gi, w:{run:.4}},
  {k:'run',  n:'러닝',          re:/\brun(ning)?\b|러닝|달리기/gi, w:{run:1}},
  {k:'burpee',n:'버피',         re:/burpees?|버피/gi, w:{bbj:.7}},
  {k:'box',  n:'박스 점프·스텝', re:/box\s*(jump|step)(\s*over)?s?/gi, w:{bbj:.3,lunge:.3}},
  {k:'thr',  n:'스러스터',      re:/thrusters?/gi, w:{wb:.7}},
  {k:'ohs',  n:'오버헤드 스쿼트', re:/overhead\s*squats?|\bohs\b/gi, w:{wb:.3,lunge:.2}},
  {k:'coss', n:'코사크 스쿼트', re:/cossack\s*squats?/gi, w:{lunge:.4}},
  {k:'split',n:'스플릿 스쿼트·스텝업', re:/split\s*squats?|step[\s-]*ups?/gi, w:{lunge:.6}},
  {k:'squat',n:'스쿼트',        re:/(back|front|goblet|air|box)?\s*squats?|스쿼트/gi, w:{push:.5,lunge:.3,wb:.4}},
  {k:'press',n:'레그 프레스',   re:/leg\s*press/gi, w:{push:.6}},
  {k:'grip', n:'그립',          re:/plate\s*pinch|pinch\s*hold|dead\s*hang|grip/gi, w:{farm:.7,pull:.2}},
  {k:'dl',   n:'데드리프트',    re:/dead\s*lift+s?|\brdl\b|데드/gi, w:{farm:.3,pull:.4,push:.2}},
  {k:'swing',n:'케틀벨 스윙',   re:/(kettlebell|kb)?\s*swings?/gi, w:{pull:.3,farm:.2,ski:.2}},
  {k:'pullup',n:'풀업',         re:/(strict\s*)?(pull|chin)[\s-]*ups?|풀업/gi, w:{pull:.5,ski:.3,farm:.3}},
  {k:'snatch',n:'스내치·클린',  re:/snatch(es)?|clean(s)?/gi, w:{ski:.3,wb:.2}},
  {k:'du',   n:'줄넘기',        re:/(double|single)\s*unders?|줄넘기/gi, w:{run:.3}},
  {k:'push',n:'푸시업·프레스',  re:/push[\s-]*ups?|bench\s*press|(strict|overhead|shoulder)\s*press/gi, w:{push:.2,wb:.2}},
  {k:'devil',n:'데빌 프레스', re:/devil\s*press/gi, w:{bbj:.4,wb:.3}},
  {k:'pp',   n:'푸시 프레스', re:/push\s*press|shoulder\s*to\s*overhead/gi, w:{wb:.4}}
];
var MOVEMAP={};
function detectMoves(text){
  var s=' '+String(text||'').replace(/no[\s-]*push[\s-]*ups?/gi,' ')+' ', found=[];
  MOVES.forEach(function(m){ m.re.lastIndex=0; if(m.re.test(s)){ found.push(m.k); m.re.lastIndex=0; s=s.replace(m.re,' '); } });
  return found;
}
var RATE={run:{m:.33},bike:{m:.12,cal:3},ski:{m:.27,cal:4},row:{m:.28,cal:4},sledpush:{m:3.6},sledpull:{m:5.6},rope:{r:1.6},farm:{m:.6},lunge:{m:2.9,r:2.4},bbj:{m:3.4,r:4.5},burpee:{r:4},wb:{r:3.6},box:{r:3},thr:{r:3},ohs:{r:3},coss:{r:3.5},split:{r:3},squat:{r:2.5},press:{r:2.5},grip:{r:2},dl:{r:2.5},swing:{r:2},pullup:{r:3},snatch:{r:2.5},du:{r:.5},push:{r:2},custom:{r:3,m:.5}};
function rowSec(r){
  if(r.sec) return r.sec;
  var R=RATE[r.mv]||RATE.custom, n=0;
  if(r.dist) n+=r.dist*(R.m||.5);
  if(r.reps) n+=r.reps*(R.r||3);
  if(r.cal) n+=r.cal*(R.cal||3);
  return n||60;
}
var SKIPLINE=/^\s*(pro|open|scale|beginner|rx|advance|level|record|notes?|time\s*cap|tc\b|rest\b|\*)/i;
function parseRows(text){
  var rows=[];
  String(text||'').split(/\n/).forEach(function(line){
    if(SKIPLINE.test(line)) return;
    // "10 Min: 20 Wall Ball, 15 Pull Up" 같은 블록 시간 머리말은 떼고 동작별 분량으로 나눈다
    line=line.replace(/(\d),(\d{3})/g,'$1$2').replace(/\b\d+\s*min\s*:\s*(?=\d)/i,'').replace(/\b(set|station|round)s?\s*\d+(\s*,\s*\d+)*/gi,' ');
    line.split(/\s\/\s|\s*,\s+|;\s*/).forEach(function(seg){
      var mv=detectMoves(seg)[0]; if(!mv) return;
      var r={mv:mv}, s=seg;
      var mm=s.match(/(\d+(?:\.\d+)?)\s*(?:\/\s*\d+(?:\.\d+)?\s*)?m\b(?!in)/i); if(mm) r.dist=Number(mm[1]);
      var mi=s.match(/(\d+(?:\.\d+)?)\s*min/i); if(mi) r.sec=Number(mi[1])*60;
      var ca=s.match(/(\d+)\s*cal/i); if(ca) r.cal=Number(ca[1]);
      var kg=s.match(/(\d+(?:\.\d+)?)\s*(?:\/\s*\d+(?:\.\d+)?\s*)?kg/i), lb=s.match(/(\d+)\s*(?:\/\s*\d+\s*)?(?:#|lb)/i);
      if(kg) r.kg=Number(kg[1]); else if(lb) r.kg=Math.round(Number(lb[1])/2.2*10)/10;
      var rest=s.replace(/\d+(?:\.\d+)?\s*(?:\/\s*\d+(?:\.\d+)?\s*)?(m\b|min|cal|kg|#|lb|")/gi,' ');
      var rp=rest.match(/(?:^|\s|:)(\d{1,3})\s*(?:reps?\s*)?[A-Za-z가-힣]/), sx=rest.match(/(\d+)\s*sets?\s*[x×*]\s*(\d+)/i);
      if(r.dist && r.dist<10 && rp){ delete r.dist; }   // "Burpee Broad Jump(1M)"의 1m는 거리 조건이 아님
      if(sx) r.reps=Number(sx[1])*Number(sx[2]);
      else if(rp && !r.dist && !r.sec) r.reps=Number(rp[1]);
      rows.push(r);
    });
  });
  return rows;
}
function loadTesseract(){
  if(window.Tesseract) return Promise.resolve(window.Tesseract);
  return new Promise(function(res,rej){ var s=document.createElement('script'); s.src='https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js'; s.onload=function(){ res(window.Tesseract); }; s.onerror=function(){ rej(new Error('load')); }; document.head.appendChild(s); });
}
function parseSets(t){
  var out=[]; String(t||'').split(/[,\n\/;]+/).forEach(function(p){ p=p.trim(); if(!p) return;
    var m=p.match(/(\d+(?:\.\d+)?)\s*(?:kg)?\s*[x×*]\s*(\d+)/i)||p.match(/(\d+(?:\.\d+)?)\s*kg\D{0,4}(\d+)\s*회?/i);
    if(m){ out.push([Number(m[1]),Number(m[2])]); return; }
    var r=p.match(/^(\d+)\s*회?$/); if(r) out.push([0,Number(r[1])]); });
  return out;
}
function runParse(lines){
  var km=null, pace=null, hr=null, nd=null, ts=[], m, P=/(\d{1,2})\s*[:'’′]\s*(\d{2})\s*(?:["”″]|'')?\s*\/\s*km/i, P2=/(\d{1,2})\s*['’′]\s*(\d{2})\s*(?:["”″]|'')/;
  lines.forEach(function(l){
    var t=l.t.replace(/[“”]/g,'"').replace(/[‘’]/g,"'");
    if((m=t.match(P)||t.match(P2))){ if(!pace&&+m[2]<60) pace=+m[1]*60+ +m[2]; t=t.replace(m[0],' '); }
    if((m=t.match(/(\d{2,3})\s*[b6]pm/i))&&!hr) hr=+m[1];
    if((m=t.match(/(?:^|[^\d.,])((?:\d\s?){1,3}[.,]\s?\d(?:\s?\d)?|\d{3,5}|\d{1,2})\s*km\b(?!\s*\/)/i))){ var k=parseFloat(m[1].replace(/\s/g,'').replace(',','.')); if(/^\d{3,5}$/.test(m[1])){ nd=k/100; k=0; } if(k>0&&k<200&&(km==null||k>km)) km=k; }
    if(l.top||/@|[ap]\.?m\b/i.test(t)) return;   // 상단 시계 · 시작 시각
    var re=/(^|[^\d:.])(\d{1,2}:\d{2}(?::\d{2})?)(?![\d:])/g; while((m=re.exec(t))){ var s=parseT(m[2]); if(s) ts.push(s); }
    if((m=t.match(/(?:(\d{1,2})\s*h\w*\s*)?(\d{1,2})\s*m(?:in)?\s*(\d{1,2})\s*s\b/i))) ts.push((+m[1]||0)*3600+ +m[2]*60+ +m[3]);
  });
  // 소수점을 놓친 거리(750km)는 시간과 맞을 때만 7.50으로 쓴다
  if(!km&&nd) ts.forEach(function(s){ var q=s/nd; if(pace?Math.abs(q/pace-1)<.06:(q>=165&&q<=780)) km=nd; });
  var o={km:km,sec:null,hr:hr,pace:pace,calc:null}, near=null;
  if(km&&pace){ ts.forEach(function(s){ var e=Math.abs(s/(km*pace)-1); if(e<.06&&(near==null||e<near)){ near=e; o.sec=s; } }); if(o.sec==null&&!ts.length){ o.sec=Math.round(km*pace); o.calc='sec'; } }
  else if(km){ ts.forEach(function(s){ var q=s/km; if(q>=165&&q<=780&&(o.sec==null||s>o.sec)) o.sec=s; }); }
  else if(ts.length){ var a=ts.filter(function(s){ return pace?s>=pace:ts.length===1&&s>=600; }); o.sec=a.length?Math.max.apply(null,a):null; if(o.sec&&pace){ o.km=Math.round(o.sec/pace*100)/100; o.calc='km'; } }
  return o;
}
function runShot(L){
  var T=L.map(function(l){ return l.t; }), o={kind:'sum'}, m, laps=[], tot=null, axis=[], spd=0;
  T.forEach(function(t){
    if((m=t.match(/(\d{1,2}:\d{2}(?::\d{2})?)[.,]\d\s+(\d{1,3}[.,]\d{2})\s+(\d{1,2}:\d{2})\b/))){ var x={sec:Math.round(parseT(m[1])+Number('0.'+t.charAt(t.indexOf(m[1])+m[1].length+1))),km:parseFloat(m[2].replace(',','.')),p:parseT(m[3])}, sum=laps.reduce(function(a,b){ return a+b.km; },0); if(laps.length>1&&Math.abs(x.km-sum)<.06) tot=x; else laps.push(x); }
    var tk=t.match(/\d{1,3}[:.]\d{2}\b/g)||[]; if(tk.length>=4&&!/%/.test(t)) axis.push(tk[tk.length-1]);
    if(/\d\s*(\/\s*km|km\s*\/\s*h)/i.test(t)) spd++;
  });
  if(laps.length>1){ o.kind='lap'; o.laps=laps.map(function(x){ return x.p; }); if(!tot&&laps.length>2) tot={km:Math.round(laps.reduce(function(a,b){ return a+b.km; },0)*100)/100,sec:laps.reduce(function(a,b){ return a+b.sec; },0)}; if(tot){ o.km=tot.km; o.sec=tot.sec; } return o; }
  var duo=T.filter(function(t){ return /^\D{0,3}\d[\d\s]*(bpm|spm)\D+\d[\d\s]*(bpm|spm)/i.test(t); }).length;
  if(axis.length>2||duo>1){ o.kind='chart'; pairs(T,o);
    var c={}, b=null; axis.forEach(function(x){ var v=/:/.test(x)?parseT(x):null; if(v){ c[v]=(c[v]||0)+1; if(!b||c[v]>c[b]) b=v; } }); if(b&&c[b]>1) o.sec=+b;
    // 심박존별 시간: 5영역 → 1영역 순서의 % 다섯 개
    var z=[], z0=-1; T.forEach(function(t,i){ if(z.length<5&&(m=t.match(/\d{1,2}:\d{2}(?::\d{2})?\s+(\d{1,3})\s*%/))){ if(z0<0) z0=i; z.push(+m[1]); } });
    if(z.length===5&&T.slice(Math.max(0,z0-3),z0+12).some(function(t){ return /bpm/i.test(t); })){ var q=z.reduce(function(a,b){ return a+b; },0); if(q>=95&&q<=105) o.low=z[3]+z[4]; }
    return o; }
  if(spd>=4){ o.kind='stat'; return o; }
  return o;
}
function pairs(T,o){
  [['bpm','hr','hrm',60,220],['spm','cad',null,100,230]].forEach(function(u){
    var v=[]; T.forEach(function(t){ if(/[-–>%]/.test(t)&&/\d\s*[-–]\s*\d|>/.test(t)) return; var re=new RegExp('((?:\\d\\s?){2,3})'+u[0],'gi'), m; while((m=re.exec(t))){ var n=+m[1].replace(/\s/g,''); if(n>=u[3]&&n<=u[4]) v.push(n); } });
    v=v.slice(0,2); if(v.length===2){ o[u[1]]=Math.min(v[0],v[1]); if(u[2]) o[u[2]]=Math.max(v[0],v[1]); } else if(v.length&&u[2]) o.bpm1=v[0];
  });
}
function statRead(L){
  var T=L.map(function(l){ return l.t; }), o={kind:'stat'}, m, ts=[], ms=-1; pairs(T,o);
  T.forEach(function(t,i){ if(!o.pace&&(m=t.match(/(\d{1,2}):(\d{2})\s*\/\s*km/i))) o.pace=+m[1]*60+ +m[2]; else if((m=t.match(/^\D{0,2}(\d{1,2}:\d{2}(?::\d{2})?)\D{0,2}$/))&&!/km/i.test(t)) ts.push(parseT(m[1])); if(/\d\s*ms\b/i.test(t)) ms=i; });
  if(ts[0]&&(!ts[1]||Math.abs(ts[1]/ts[0]-1)<.25)) o.sec=ts[0];
  if(ms>=0) for(var i=ms+1;i<Math.min(T.length,ms+4);i++) if((m=T[i].match(/^\D{0,1}(\d{1,4})\s*m$/i))){ o.up=+m[1]; break; }
  return o;
}
function runImage(file){ return new Promise(function(res,rej){ var url=URL.createObjectURL(file), im=new Image(); im.onload=function(){ res({im:im,free:function(){ URL.revokeObjectURL(url); }}); }; im.onerror=function(){ URL.revokeObjectURL(url); rej(new Error('image')); }; im.src=url; }); }
function runLines(w,im,W,x0,say){
  x0=x0||0; var k=W/im.width, H=Math.round(im.height*k), cw=Math.round(W*(1-x0)), S=2400, O=90, out=[], tall=H>W*1.7, n=Math.max(1,Math.ceil((H-O)/(S-O))), p=Promise.resolve();
  for(var i=0;i<n;i++)(function(i){ p=p.then(function(){ if(say&&n>1) say(i+1,n); var y=i*(S-O), h=Math.min(S,H-y), c=document.createElement('canvas'); c.width=cw; c.height=h; var g=c.getContext('2d'); g.imageSmoothingQuality='high'; if(n===1&&!x0) g.drawImage(im,0,0,cw,h); else g.drawImage(im,x0*im.width,y/k,im.width*(1-x0),h/k,0,0,cw,h); return w.recognize(c).then(function(r){ (r.data.lines||[]).forEach(function(l){ var mid=(l.bbox.y0+l.bbox.y1)/2; if((i>0&&mid<O/2)||(i<n-1&&mid>=S-O/2)) return; out.push({t:l.text.trim(),top:tall&&y+l.bbox.y1<W*.09}); }); }); }); })(i);
  return p.then(function(){ return out; });
}
var RUNF=['km','sec','hr','hrm','cad','up','low','laps'];
function recognizeRunOCR(files,say){
  return loadTesseract().then(function(T){ return T.createWorker('eng'); }).then(function(w){
    var all=[];
    function one(f,n){ var tell=function(i,k){ say&&say((files.length>1?(n+1)+'/'+files.length+'장 ':'')+(k>1?i+'/'+k+' ':'')+'읽는 중…'); }; tell(1,1);
      return runImage(f).then(function(I){
        return runLines(w,I.im,720,0,tell).then(function(L){
          var o=runShot(L); if(o.kind==='lap'||o.kind==='chart') return o;
          if(o.kind==='stat') return runLines(w,I.im,900,.58,tell).then(statRead);
          // 큰 숫자는 줄여야, 작은 숫자는 키워야 잘 읽혀서 크기를 바꿔 가며 읽는다. 다 읽으면 멈춘다
          var best=runParse(L), ok=function(x){ return x.km&&x.sec&&!x.calc; };
          var far=I.im.height>I.im.width*4;
          return [540,1080].reduce(function(p,W){ return p.then(function(){ if(ok(best)||far) return; return runLines(w,I.im,W,0).then(function(L2){ var x=runParse(L2); if(ok(x)){ x.hr=x.hr||best.hr; best=x; } else { ['km','sec','hr'].forEach(function(k){ if(best[k]==null&&x[k]!=null){ best[k]=x[k]; if(x.calc===k) best.calc=k; } }); } }); }); },Promise.resolve()).then(function(){ best.kind='sum'; return best; });
        }).then(function(o){ I.free(); all.push(o); },function(e){ I.free(); throw e; });
      });
    }
    return files.reduce(function(p,f,n){ return p.then(function(){ return one(f,n); }); },Promise.resolve()).then(function(){ w.terminate();
      var rank={sum:0,lap:1,stat:2,chart:3}, o={calc:null}, pace=null, b1=null; all.sort(function(a,b){ return rank[a.kind]-rank[b.kind]; });
      all.forEach(function(x){ RUNF.forEach(function(k){ if(o[k]==null&&x[k]!=null&&x.calc!==k) o[k]=x[k]; }); pace=pace||x.pace; b1=b1||x.bpm1; });
      if(!o.hrm&&b1&&o.hr&&b1>o.hr) o.hrm=b1;
      if(!o.km&&o.sec&&pace){ o.km=Math.round(o.sec/pace*100)/100; o.calc='km'; } else if(!o.sec&&o.km&&pace){ o.sec=Math.round(o.km*pace); o.calc='sec'; }
      return {type:'run',exercises:[],cardio:{name:null,distance_km:o.km,duration_sec:o.sec,avg_hr:o.hr},more:o,calc:o.calc};
    },function(e){ w.terminate(); throw e; });
  });
}
var DIVS={single:[['hyrox-open','오픈'],['hyrox-pro','프로'],['hyrox-adaptive','어댑티브']],doubles:[['hyrox-doubles','오픈'],['hyrox-pro-doubles','프로']]};
function quant(arr,p){ if(!arr||!arr.length) return null; var x=(arr.length-1)*p, i=Math.floor(x), f=x-i; return arr[i]+(arr[Math.min(i+1,arr.length-1)]-arr[i])*f; }
function splitAt(G,T){
  var pool=(G&&G.pool)||[]; if(!pool.length||!T) return null;
  var near=pool.map(function(s){ return {s:s,d:Math.abs(s.t-T)}; }).sort(function(a,b){ return a.d-b.d; }).slice(0,Math.min(8,pool.length));
  var acc={run:0,rox:0,runs:[0,0,0,0,0,0,0,0]}, wsum=0; ST9.forEach(function(x){ if(x[0]!=='run') acc[x[0]]=0; });
  near.forEach(function(n){ var wt=1/(1+n.d/60), s=n.s; wsum+=wt; acc.run+=wt*s.run/s.t; acc.rox+=wt*s.rox/s.t; for(var k in s.st) acc[k]+=wt*s.st[k]/s.t; s.runs.forEach(function(r,i){ acc.runs[i]+=wt*r/s.t; }); });
  var o={n:near.length,spread:Math.round(near[near.length-1].d)}, sum=0, k;
  for(k in acc){ if(k==='runs') continue; o[k]=acc[k]/wsum; sum+=o[k]; }
  // 합이 1이 되도록 정규화 후 초로 환산 (러닝 = run, 스테이션 8개, 록스존)
  for(k in o){ if(k!=='n'&&k!=='spread') o[k]=o[k]/sum*T; }
  var rs=acc.runs.reduce(function(a,b){ return a+b; },0); o.runs=acc.runs.map(function(r){ return r/rs*o.run; });
  o.stations=0; ['ski','push','pull','bbj','row','farm','lunge','wb'].forEach(function(k2){ o.stations+=o[k2]; });
  return o;
}
function pctRank(arr,T){ if(!arr||!arr.length) return null; var c=0; for(var i=0;i<arr.length;i++){ if(arr[i]<=T) c++; else break; } return Math.max(1,Math.round(c/arr.length*100)); }
function goalInfo(){ var g=store.goal, G=HX.groups&&HX.groups[g.div+'|'+g.g]; if(!G) return null; var A=G.ags[g.ag]||G.ags.ALL; return {g:g,G:G,A:A,T:quant(A.t,g.pct/100)}; }
function newId(){ return Date.now().toString(36)+Math.random().toString(36).slice(2,6); }
function mdK(k){ return (+k.slice(5,7))+'/'+(+k.slice(8)); }
var LVRE=/^(pro|rxd?|open|advance|ad|scale|beginner|s|b)((?:\s*[,&\/]\s*(?:pro|rxd?|open|advance|scale|beginner))*)\s*[:\-]\s*(.*)$/i;
var LVN={pro:'Pro',rx:'RX',rxd:'RX',open:'Open',advance:'Advance',ad:'Advance',scale:'Scale',s:'Scale',beginner:'Beginner',b:'Beginner'};
var MACH=[['run','러닝','Run'],['row','로잉','Row'],['ski','스키','Ski Erg'],['bike','바이크','Bike Erg']];
function sexI(){ return store.goal.g==='W'?1:0; }
function pickSex(s){
  var i=sexI(), n='(\\d[\\d,.~]*)';
  return String(s||'')
    .replace(new RegExp(n+'\\s*(kg|#|lb|m|%)\\s*\\/\\s*'+n+'\\s*(kg|#|lb|m\\b|%)','g'),function(_,a,u,b,u2){ return i?b+u2:a+u; })
    .replace(new RegExp(n+'\\s*\\/\\s*'+n+'(\\s*(?:kg|#|lb|%|m\\b|"|reps|cal\\w*))','gi'),function(_,a,b,u){ return (i?b:a)+u; })
    .replace(/(\d[\d.~]*(?:kg|#) [A-Za-z ]+?)\s*\/\s*((?:\d[\d.~]*(?:kg|#) )?[A-Za-z][A-Za-z ]*?)(?=,|\(|$)/g,function(_,a,b){ return i?b:a; })
    .replace(/M\s*-\s*(\d+min)\s*\/\s*F\s*-\s*(\d+min)/,function(_,a,b){ return i?b:a; });
}
function lbKg(v){ return Math.round(Number(v)/2.2046); }
function wtList(s){
  var out=[], m, re=/(\d[\d.]*)(~\d[\d.]*)?\s*(kg|#|lb|%)/g;
  while((m=re.exec(s))){ var a=m[1], b=m[2]||''; if(m[3]==='kg') out.push(a+b+'kg'); else if(m[3]==='%'){ var kg=bodyKg(); out.push(Math.round(kg*Number(a)/100)+'kg(체중 '+a+'%)'); } else out.push(lbKg(a)+(b?'~'+lbKg(b.slice(1)):'')+'kg('+a+b+'lb)'); }
  return out;
}
function splitLv(x){
  var body=[], lv=[], cur={};
  String(x||'').split('\n').forEach(function(l){
    l=l.trim(); if(!l) return; var m=l.match(LVRE);
    if(m){ var names=(m[1]+m[2]).split(/[,&\/]/).map(function(n){ return LVN[n.trim().toLowerCase()]; }); names.forEach(function(n){ if(!n) return; if(!cur[n]){ cur[n]={n:n,d:[]}; lv.push(cur[n]); } if(m[3]) cur[n].d.push(m[3]); }); }
    else body.push(l);
  });
  return {body:body,lv:lv};
}
var LVORD=['Pro','RX','Open','Advance','Scale','Beginner'];
function partLevels(p,cls){
  var s=splitLv(p.x), have={}; s.lv.forEach(function(l){ have[l.n]=l; }); if(!s.lv.length) return [];
  var rx=(have.RX||have.Advance)||(!have.Pro&&!have.Open&&/strength|level|community/i.test(cls||''));
  (rx?['RX','Advance']:['Pro','Open']).concat(['Scale','Beginner']).forEach(function(n){ if(!have[n]) have[n]={n:n,d:[]}; });
  return LVORD.filter(function(n){ return have[n]; }).map(function(n){ var d=pickSex(have[n].d.join(' / ')); return {n:n,d:d,w:wtList(d)}; });
}
function defLevel(levels){
  var pro=/pro/.test(store.goal.div||''), want=pro?['Pro','RX']:['Open','Advance','RX'];
  for(var i=0;i<want.length;i++) if(levels.some(function(l){ return l.n===want[i]; })) return want[i];
  return levels.length?levels[0].n:'';
}
function isKgPart(t){ return /\dRM\b|build\s*up\s*weight/i.test(t); }
function partFmt(p){
  var t=splitLv(p.x).body.join('\n'), mx=(t.match(/^.*\bmax\b.*$/gim)||[]);
  if(isKgPart(t)) return 'kg';
  if(mx.length>1) return 'text';
  if(/for time/i.test(t)) return 'time';
  if(/max[^\n]*distance/i.test(t)) return 'dist';
  if(/max[^\n]*cal/i.test(t)) return 'cal';
  if(/max[^\n]*hold/i.test(t)) return 'time';
  if(/max|total reps|death by/i.test(t)) return 'reps';
  if(/amrap/i.test(t)) return 'rounds';
  return 'none';
}
function partMin(p){
  var t=pickSex(p.x), m, st=(t.match(/^station\s*\d/gim)||[]).length, rd=(m=t.match(/(\d+)\s*rounds/i))?+m[1]:1;
  if(/In 5min/.test(t)&&/AMRAP 5min/.test(t)) return {m:15};
  if((m=t.match(/time\s*cap\s*:?\s*(\d+)\s*min/i))) return {m:+m[1]};
  if((m=t.match(/AMRAP\s*(\d+)\s*min\s*x\s*(\d+)/i))) return {m:m[1]*m[2]};
  if((m=t.match(/AMRAP\s*(\d+)\s*min/i))) return {m:+m[1]};
  if((m=t.match(/^In (\d+)\s*min/im))) return {m:+m[1]};
  if((m=t.match(/Every\s*(\d+)(?:\s*min|'(\d+)?"?)\s*x\s*(\d+)/i))) return {m:Math.round((+m[1]+(+m[2]||0)/60)*m[3])};
  if((m=t.match(/EMOM\s*x\s*(\d+)/i))) return {m:+m[1]};
  if((m=t.match(/(\d+)\s*min\s*Work,\s*(\d+)\s*min\s*Rest\s*x\s*(\d+)/i))) return {m:(+m[1]+ +m[2])*m[3]};
  if((m=t.match(/(\d+)"\s*Work,\s*(\d+)"\s*Rest\s*x\s*(\d+)/i))) return {m:Math.max(1,Math.round((+m[1]+ +m[2])*m[3]/60))};
  if(st&&(m=t.match(/(\d+)\s*min\s*:?\s*(?:on|work)\s*[,\/]\s*(\d+)\s*min\s*:?\s*(?:off|rest)/i))) return {m:(+m[1]+ +m[2])*st*rd};
  if((m=t.match(/\(Station ([\d-]+)\)/i))){ var n=m[1].split('-').length, w=(t.match(/(\d+)'(\d+)"\s*Work/i)), w2=t.match(/(\d+)\s*min\s*Work/i), mm=w?+w[1]+w[2]/60:w2?+w2[1]:0; if(mm) return {m:Math.round(n*(mm+1)),ap:true}; }
  if((m=t.match(/(\d+)\s*sets/i))) return {m:Math.min(20,m[1]*2+2),ap:true};
  return {m:st?25:10,ap:true};
}
function hasMach(p){ return /\bmachine\b|\bski or row\b|(^|[^a-z ] ?)erg\b|\dm erg\b/im.test(splitLv(p.x).body.join('\n')); }
function partRows(p,mach){
  var M=MACH.filter(function(x){ return x[0]===mach; })[0]||MACH[1], rows=[];
  splitLv(p.x).body.forEach(function(l){
    if(/^\(/.test(l)||/^\*|^\(?time cap|^rest\b|^record/i.test(l)) return;
    l=pickSex(l).replace(/(\d),(\d{3})/g,'$1$2').replace(/\((?:x2|\d)[^)]*(?:bike|treadmill)[^)]*\)/ig,' ').replace(/renegade row/i,'Dumbbell Row').replace(/^station\s*\d+\s*:\s*/i,'');
    var mc=/machine|\bski or row\b/i.test(l)||(/\berg\b/i.test(l)&&!/(ski|bike|row)\s*erg/i.test(l));
    if(mc) l=l.replace(/machine or run|calories? machine|cal machine|machine calories!?|machine|ski or row|\berg\b/i,function(x){ return (/cal/i.test(x)?'cal ':'')+M[2]; });
    l=l.replace(/treadmill\s*run|run\s*\(treadmill\)|treadmill/i,'Run').replace(/(\d+)\s*calories/i,'$1 cal');
    l.split(/\s\+\s/).forEach(function(seg){ var r=parseRows(seg)[0]; if(!r) return; if(mc&&r.mv==='bike'&&r.dist) r.dist*=2; if(/max/i.test(seg)&&!r.dist&&!r.reps) r.sec=150; rows.push(r); });
  });
  return rows;
}
function gyPartMin(q){ if(q.fmt==='time'){ var t=parseT(q.score); if(t) return t/60; } return partMin(q).m; }
function partDesc(p){
  var t=pickSex(p.x), m;
  if((m=t.match(/["'“”‘’]([A-Za-z ]+\d+RM)["'“”‘’]/))) return m[1];
  if((m=t.match(/["“]([^"”]*OPEN[^"”]*)["”]/i))) return m[1];
  if((m=t.match(/time\s*cap\s*:?\s*(\d+)\s*min/i))) return 'For Time · '+m[1]+'분 안에';
  if((m=t.match(/AMRAP\s*(\d+)\s*min(?:\s*x\s*(\d+))?/i))) return 'AMRAP '+m[1]+'분'+(m[2]?' × '+m[2]:'');
  if((m=t.match(/EMOM\s*x\s*(\d+)/i))) return 'EMOM '+m[1]+'분';
  if((m=t.match(/(\d+)\s*min\s*:?\s*(?:work|on)/i))) return m[1]+'분 인터벌';
  return p.t||'';
}
function partRounds(p){ var t=splitLv(p.x).body.join('\n'), m=t.match(/(?:^|\s)(\d{1,2})\s*(rounds?|sets?)\b/i); return m?m[1]+(/^r/i.test(m[2])?'라운드':'세트'):''; }
function clsName(c){ return String(c||'').replace('Strength & Conditioning','S&C').replace(/community class/i,'Community'); }
function clsMoves(cls){ var o=[]; cls.p.forEach(function(p){ partRows(p,'row').forEach(function(r){ var n=/^(row|ski|run|bike)$/.test(r.mv)&&hasMach(p)&&!new RegExp({row:'\\brow\\b',ski:'ski',run:'run|treadmill',bike:'bike erg$'}[r.mv],'im').test(splitLv(p.x).body.join('\n').replace(/\([^)]*\)|machine or run|ski or row/ig,''))?'머신':(MOVEMAP[r.mv]||{}).n; if(n&&o.indexOf(n)<0) o.push(n); }); }); return o; }
function lvWeight(q,c){ var l=partLevels(q,c).filter(function(x){ return x.n===q.lv; })[0]; return l&&!isKgPart(q.x)?l.w.map(function(x){ return x.replace(/\(.*\)/,''); }).join(', '):''; }
var CLSRE=/(h[yv]rox\s*\((?:basic|race)\)|strength\s*&\s*conditioning|community\s*class|leveling|h[yv]rox)/i;
function clsFix(s){ var m=String(s).match(CLSRE); if(!m) return null; var x=m[1].toLowerCase(); return /basic/.test(x)?'HYROX(Basic)':/race/.test(x)?'HYROX(Race)':/strength/.test(x)?'Strength & Conditioning':/community/.test(x)?'Community class':/level/.test(x)?'Leveling':'HYROX'; }
function loadCanvas(file){
  return new Promise(function(res,rej){ var url=URL.createObjectURL(file), im=new Image(); im.onload=function(){ var s=im.width<1000?1000/im.width:1, c=document.createElement('canvas'); c.width=Math.round(im.width*s); c.height=Math.round(im.height*s); c.getContext('2d').drawImage(im,0,0,c.width,c.height); URL.revokeObjectURL(url); res(c); }; im.onerror=function(){ URL.revokeObjectURL(url); rej(new Error('image')); }; im.src=url; });
}
function dayRow(c,lines){
  var W=c.width, best=null; lines.forEach(function(l){ var v={}, n=0; (l.words||[]).forEach(function(w){ var m=w.text.match(/^\D{0,1}(\d{1,2})\D{0,1}$/), cx=(w.bbox.x0+w.bbox.x1)/2/W; if(m&&+m[1]>0&&+m[1]<32){ v[Math.round((cx-.096)/.135)]=+m[1]; n++; } }); if(n>=3&&l.bbox.y0<W*.7&&(!best||n>best.n)) best={v:v,n:n,y:(l.bbox.y0+l.bbox.y1)/2}; });
  return best;
}
function greenCol(c,y){
  var W=c.width, r=Math.round(W*.05), y0=Math.max(0,Math.round(y-r)), d=c.getContext('2d').getImageData(0,y0,W,2*r).data, sx=0, n=0;
  for(var i=0;i<d.length;i+=12) if(d[i+1]>140&&d[i+1]>d[i]+90&&d[i+1]>d[i+2]+30){ sx+=(i/4)%W; n++; }
  if(n*3<W*W*.002) return -1; var col=Math.round((sx/n/W-.096)/.135); return col<0||col>6?-1:col;
}
function capDate(c,lines){
  var R=dayRow(c,lines); if(!R) return null; var g=greenCol(c,R.y); if(g<0) return null;
  // 가까운 날짜 가운데 요일이 같고 옆 날짜 숫자가 가장 많이 맞는 날
  var best=null, bs=0; for(var n=TODAY+6;n>TODAY-60;n--){ if((dow(n)+1)%7!==g) continue; var s=0; for(var k in R.v) if(dd(n-g+ +k).getUTCDate()===R.v[k]) s++; if(s>bs){ bs=s; best=n; } }
  return bs>=3?key(best):null;
}
function bodyX(data,W){ var m={}, b=.243, n=0; (data.lines||[]).forEach(function(l){ if(l.confidence<60) return; (l.words||[]).slice(0,2).forEach(function(w){ var x=w.bbox.x0/W; if(x<.1||x>.3) return; var k=Math.round(x*100); m[k]=(m[k]||0)+1; }); }); for(var k in m){ var v=(m[k]||0)+(m[+k+1]||0); if(v>n){ n=v; b=(+k*(m[k]||0)+(+k+1)*(m[+k+1]||0))/v/100; } } return n>=4?b:.243; }
function weakWord(t){ var m=String(t).match(/^\d{1,4}(?:min|m|kg|reps?|rounds?)$/i); if(m) return m[0]; if(/^up$/i.test(t)) return 'Up'; m=String(t).match(/^['"(]?(([A-Za-z]{3,})(?:'s)?)/); return m&&vocab()[m[2].toLowerCase()]?m[1]:''; }
function capLines(data,W){
  var bx=bodyX(data,W);
  return (data.lines||[]).map(function(l){
    var ws=(l.words||[]).map(function(w){ if(w.confidence>20) return w; var k=weakWord(w.text); return k?{text:k,bbox:w.bbox,confidence:86}:{text:''}; }).filter(function(w){ return w.text.trim(); }); if(!ws.length) return null;
    var hdr=ws[0].bbox.x0/W<bx-.11&&clsFix(ws.map(function(w){ return w.text; }).join(' '));
    if(!hdr) ws=ws.filter(function(w){ return w.bbox.x0/W>=bx-.065; });      // 왼쪽 A · B 동그라미는 버림
    if(!ws.length) return null;
    var t=ws.map(function(w){ return w.confidence<85?fixWord(w.text):w.text; }).join(' ').replace(/[“”]/g,'"').replace(/[‘’]/g,"'").replace(/\bTmin\b/g,'1min').replace(/\bI'?go\b/g,'I go').replace(/\bSRM\b/g,'5RM').replace(/^wop$/i,'WOD').replace(/(\d)\s*[iI]b\b/g,'$1lb').replace(/(:\s*\d{2}\/\d{2})4$/,'$1#').replace(/^kk$/,'').trim();
    return {t:t,x:ws[0].bbox.x0/W-bx+.243,x1:ws[ws.length-1].bbox.x1/W,fw:(ws[0].bbox.x1-ws[0].bbox.x0)/W,y:l.bbox.y0,h:ws[0].bbox.y1-ws[0].bbox.y0,conf:l.confidence<45&&ws.filter(function(w){ return weakWord(w.text)&&/[a-z]{4}/i.test(w.text); }).length>1?50:l.confidence,hdr:hdr};
  }).filter(function(l){ return l&&l.t; });
}
function capParse(data,W,yMin){
  var L=capLines(data,W), out=[], cls=null, part=null, prev=null, inLv=false;
  L.forEach(function(l){
    if(l.y<yMin) return;
    if(l.hdr){ cls={c:l.hdr,p:[]}; out.push(cls); part=null; prev=null; inLv=false; return; }
    if(l.x<.228&&/[A-Za-z]{3}/.test(l.t)&&l.conf>45){ if(!cls){ cls={c:null,p:[]}; out.push(cls); } part={p:'ABCDEF'[cls.p.length]||'A',t:l.t,L:[]}; cls.p.push(part); prev=null; inLv=false; return; }
    var isLv=LVRE.test(l.t); if(l.x>.32||l.conf<(isLv?20:45)||!/[A-Za-z0-9]/.test(l.t)||/https?:|games\.crossfit/i.test(l.t)) return;
    if(!isLv&&!/\d|[A-Za-z]{3}|^up$/i.test(l.t)) return;
    if(!part){ if(!cls){ cls={c:null,p:[]}; out.push(cls); } part={p:'ABCDEF'[cls.p.length]||'A',t:'',L:[]}; cls.p.push(part); }
    // 줄바꿈으로 잘린 문장 잇기: 앞줄 끝에 이 줄 첫 단어가 들어갈 자리가 없었으면 이어진 줄
    // 숫자로 시작하는 새 동작 · 괄호 · Station은 새 줄, 숫자 없이 이어지는 짧은 말은 앞줄에 붙인다
    var open=prev&&prev.t.split('(').length>prev.t.split(')').length, fresh=/^(\d[\d,.\/m]*\s*(m|cals?|calories|reps?|min)?\s+[A-Z]|max\b|\d+[LR]?\/\d+[LR]?\s|\(|\*|station\b|rest\b|record\b|time\s*cap)/i.test(l.t);
    var wrap=prev&&(l.y-prev.y)<W*.085&&!isLv&&(open||(!fresh&&prev.x1+l.fw+.012>(/\d/.test(l.t)?.875:.8)));
    if(!isLv&&inLv&&(l.y-prev.y)<W*.085) wrap=true; if(isLv) inLv=true; else if(!wrap) inLv=false;
    if(wrap) part.L[part.L.length-1]+=(/[\/]$/.test(prev.t)?'':inLv&&!open&&prev.x1<.6&&/\d$|[a-z)#]$/i.test(prev.t)&&!LVRE.test(prev.t+' x')?', ':' ')+l.t; else part.L.push(l.t);
    prev=l;
  });
  out.forEach(function(c){ var bt=c.p[0]&&clsFix(c.p[0].t); if(/\(/.test(bt||'')) c.c=bt; c.p=c.p.filter(function(p){ return p.L.length; }); c.p.forEach(function(p,i){ p.p='ABCDEF'[i]; p.x=dedupeTail(p.L).join('\n'); delete p.L; }); });
  return out.filter(function(c){ var x=c.p.map(function(p){ return p.x; }).join('\n'); return x.split('\n').length>=3&&/\d\s*(m|min|rounds?|sets?|reps?|kg|#|lb|cal)\b|amrap|emom|for time|^(pro|scale)\b/im.test(x); });
}
function dedupeTail(L){
  var k=function(s){ return s.toLowerCase().replace(/[^a-z0-9]/g,''); };
  for(var i=0;i<L.length;i++){ if(!/^(advance|scale|beginner)/i.test(L[i])) continue; for(var j=i+1;j<L.length;j++){ if(k(L[j])===k(L[i])&&(j===L.length-1||k(L[j+1]||'')===k(L[i+1]||'#'))){ var e=i; while(j+e-i<L.length&&k(L[e])===k(L[j+e-i])) e++; return L.slice(0,Math.max(e,i+1)).concat(L.slice(j+(e-i))); } } }
  return L;
}
function toks(s){ return String(s).toLowerCase().match(/[a-z]{2,}|\d+/g)||[]; }
function simil(a,b){ var A=toks(a), B=toks(b), m={}, n=0; A.forEach(function(x){ m[x]=(m[x]||0)+1; }); B.forEach(function(x){ if(m[x]>0){ m[x]--; n++; } }); return A.length&&B.length?2*n/(A.length+B.length):0; }
function clsText(c){ return c.p.map(function(p){ return p.t+' '+p.x; }).join(' '); }
function matchGym(c,d){ var b=null, s=0; GYM.forEach(function(g){ if(d&&g.d!==d) return; var v=simil(clsText(c),clsText(g)); if(v>s){ s=v; b=g; } }); return s>(d?.8:.95)?b:null; }
var GVOC=null;
function vocab(){ if(GVOC) return GVOC; GVOC={}; GYM.forEach(function(g){ (clsText(g).match(/[A-Za-z]{3,}/g)||[]).forEach(function(w){ var k=w.toLowerCase(), e=GVOC[k]=GVOC[k]||{n:0,w:w}; e.n++; }); }); return GVOC; }
function edist(a,b){ var p=[], i, j; for(j=0;j<=b.length;j++) p[j]=j; for(i=1;i<=a.length;i++){ var q=[i]; for(j=1;j<=b.length;j++) q[j]=Math.min(p[j]+1,q[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1)); p=q; } return p[b.length]; }
function fixWord(w){
  return w.replace(/[A-Za-z]{4,}/g,function(x){ var V=vocab(), k=x.toLowerCase(), b=null, bd=9, tie=false; if(V[k]) return x; var lim=k.length>=7?2:1;
    for(var v in V){ if(Math.abs(v.length-k.length)>lim||v.length<4) continue; var d=edist(k,v); if(d<bd){ bd=d; b=v; tie=false; } else if(d===bd) tie=true; }
    return b&&bd<=lim&&!tie?V[b].w:x; });
}
function mergeCaps(pages){
  pages.sort(function(a,b){ return (b.d?1:0)-(a.d?1:0); });     // 달력이 보이는 첫 화면을 앞으로
  var out=[], d=null; pages.forEach(function(pg){ d=d||pg.d; pg.cls.forEach(function(c){
    if(!c.c&&out.length){ var last=out[out.length-1]; c.p.forEach(function(p){ if(!last.p.some(function(q){ return simil(q.x,p.x)>.85; })){ p.p='ABCDEF'[last.p.length]; last.p.push(p); } }); return; }
    c.c=c.c||'HYROX'; if(!out.some(function(o){ return o.c===c.c&&simil(clsText(o),clsText(c))>.85; })) out.push(c);
  }); });
  return {d:d,cls:out};
}
var OWNER_PROF={height:null,squat:{kg:90,reps:15},dl:{kg:80,reps:12},bench:{kg:70,reps:12},pullup:9,run:{km:10,sec:3120,race:true}};
var EASY_F=0.85;
function getProf(){ return store.goal.prof||(store.goal.est==='owner'?OWNER_PROF:{}); }
function e1rm(kg,reps){ kg=Number(kg); reps=Number(reps); if(!(kg>0)||!(reps>0)) return null; return kg*(1+Math.min(reps,20)/30); }
function bestFromRecords(after,old){
  var o={squat:null,dl:null,bench:null,pullup:null,run10:null,runSrc:''};
  store.events.forEach(function(e){
    if(!e.done||!e.card) return; var c=e.card;
    (c.ex||[]).forEach(function(x){ var n=String(x.n||''), k=/스플릿|불가리안|브이|런지/.test(n)?null:/스쿼트|squat/i.test(n)?'squat':/데드|루마니안|rdl|dead/i.test(n)?'dl':/벤치|체스트|bench|chest/i.test(n)?'bench':/풀업|턱걸이|pull\s*-?up|chin/i.test(n)?'pullup':null; if(!k) return;
      (x.s||[]).forEach(function(st){ if(k==='pullup'){ if(!st[0]&&st[1]>(o.pullup||0)) o.pullup=st[1]; return; } var r=e1rm(st[0],st[1]); if(r&&r>(o[k]||0)) o[k]=r; }); });
    if(e.tag==='lsd'&&c.km>=3&&c.sec&&!(after&&e.d<=after)){ var ef=old?EASY_F:runEffort(c), t10=c.sec*Math.pow(10/c.km,1.06)*ef; if(!o.run10||t10<o.run10){ o.run10=t10; o.runSrc='러닝 '+c.km+'km '+fmtT(c.sec)+' ('+(+e.d.slice(5,7))+'/'+(+e.d.slice(8))+')'+(ef<1?' ×'+ef:' 전력'); } }
  });
  return o;
}
function simSegs(e){
  var sp=e.splits, i;
  if(!sp||!sp.length) return null;
  if(Array.isArray(e.q)&&e.q.length===sp.length) return sp.map(function(t,j){ return {i:e.q[j][0],a:e.q[j][1],t:t}; });
  if(e.mode==='full'&&sp.length===16) return sp.map(function(t,j){ return {i:j,a:SEGQ[j].q,t:t}; });
  // 예전 단축 · 임의 기록: 함께 저장된 운동기록의 구간 이름에서 분량을 되찾는다
  var ev=store.events.filter(function(x){ return x.d===e.d&&x.card&&x.card.score===fmtT(e.s)&&String(x.card.text||'').split(' / ').length===sp.length&&MODES[e.mode]&&x.title===MODES[e.mode].n; })[0]; if(!ev) return null;
  var out=[], nm=ev.card.text.split(' / ');
  for(var j=0;j<nm.length;j++){ for(i=0;i<16;i++) if(nm[j].indexOf(SEGNAME[i]+' ')===0) break; if(i===16) return null; var a=parseFloat(nm[j].slice(SEGNAME[i].length+1).replace(/,/g,'')); if(!(a>0)) return null; out.push({i:i,a:a,t:sp[j]}); }
  return out;
}
function simNorm(e,base){
  var segs=simSegs(e), r=base.rox/16, all=base.run, share=0, fat, o={st:{},run:null,bad:0,full:false,total:null}, net=0, km=0, ok=0, gi;
  STKEYS.forEach(function(k){ all+=base[k]; });
  if(!segs){
    if(e.k!=='full'||e.splits||!(gi=goalInfo())) return null;            // 풀 시뮬 · 대회 총시간만 있으면 비슷한 기록대의 배분으로 나눈다
    var s=splitAt(gi.G,e.s); if(!s||e.s<2400||e.s>14400) return null; var f=(e.s-base.rox)/(e.s-s.rox);
    STKEYS.forEach(function(k){ o.st[k]={v:s[k]*f,w:1}; }); o.run={v:s.run*f,w:1}; o.full=true; o.total=e.s; o.split=true; return o;
  }
  function bt(i){ return i%2?base[STKEYS[(i-1)/2]]:base.run/8; }
  segs.forEach(function(g){ share+=bt(g.i)*Math.min(1,g.a/SEGQ[g.i].q)/all; });
  fat=share>=.985?1:Math.min(1.1,Math.pow(share,-.06));
  var skip=false;
  segs.forEach(function(g){
    var f=g.a/SEGQ[g.i].q, n=Math.max(g.t*.5,g.t-r*Math.min(1,f)), v=n/f, low=v<bt(g.i)*.4;
    if(low||skip||v>bt(g.i)*3){ o.bad++; skip=low; return; }             // 버튼을 잘못 누른 너무 짧은 구간과 그 바로 다음 구간, 너무 긴 구간은 뺀다
    ok++; if(g.i%2===0){ net+=n; km+=g.a; } else if(f>=.2) o.st[STKEYS[(g.i-1)/2]]={v:v*fat,w:Math.min(1,f)};
  });
  if(o.bad>segs.length/4||!ok) return null;
  if(km>=1) o.run={v:net/km*8*fat,w:Math.min(1,km/8)};
  o.full=segs.length===16&&!o.bad&&segs.every(function(g){ return g.a>=SEGQ[g.i].q*.985; });
  if(o.full) o.run.v+=e.s-segs.reduce(function(x,g){ return x+g.t; },0);  // 반올림 차이를 없애 총시간과 같게
  if(o.run&&STKEYS.every(function(k){ return o.st[k]; })){ o.total=o.run.v+base.rox; STKEYS.forEach(function(k){ o.total+=o.st[k].v; }); }
  return o;
}
function simModel(base){
  var L=[]; store.tests.forEach(function(e,ix){ if(e.k!=='full'&&e.k!=='half') return; var n=simNorm(e,base); if(n) L.push({e:e,n:n,ix:ix}); });
  if(!L.length) return null;
  L.sort(function(a,b){ return a.e.d<b.e.d?-1:a.e.d>b.e.d?1:a.ix-b.ix; });
  for(var i=L.length-1;i>0;i--) if(L[i].n.full) break; L=L.slice(i);
  var o={}, last=keyDn(L[L.length-1].e.d);
  ['run'].concat(STKEYS).forEach(function(k){
    var s=0, w=0, d='', c=0, full=false; L.forEach(function(x){ var v=k==='run'?x.n.run:x.n.st[k]; if(!v) return; var ww=v.w*Math.pow(.5,(last-keyDn(x.e.d))/28); s+=v.v*ww; w+=ww; d=x.e.d; c++; full=x.n.full; });
    if(w) o[k]={v:s/w,d:d,why:(c>1?'최근 시뮬 '+c+'번을 섞은 값':full?'풀 시뮬 구간 기록':'시뮬 기록을 대회 분량으로 환산')+' ('+mdK(d)+')'+' · 록스존 이동 제외'};
  });
  return o;
}
function runEffort(c){
  var a=/^(\d+)-(\d+)/.exec(store.goal.ag||''), mx=a?208-.7*((+a[1]+ +a[2])/2):180, h=c.hr?c.hr/mx:0, r=Number(c.rpe)||0;
  return r>=9||h>=.88?1:r>=8||h>=.8?.92:EASY_F;
}
var ESTN={run:'러닝',ski:'스키에르그',push:'슬레드 푸시',pull:'슬레드 풀',bbj:'버피 브로드 점프',row:'로잉',farm:'파머스 캐리',lunge:'샌드백 런지',wb:'월볼',rox:'록스존 이동'};
function estSnap(old){
  try{ var gi=goalInfo(), m=estModel(old), o={t:Math.round(m.total),v:{}}; Object.keys(ESTN).forEach(function(k){ o.v[k]=m[k]; });
    if(gi){ o.p=pctRank(gi.A.t,m.total); o.n=gi.A.n; o.r=Math.min(gi.A.n,gi.A.t.filter(function(t){ return t<=m.total; }).length+1); o.g=gi.g.ag==='ALL'?'전체':gi.g.ag.replace('-','~')+(/^\d/.test(gi.g.ag)?'세':''); } return o; }catch(e){ return null; }
}
function dT(d){ return d<0?'−'+fmtT(-d):'+'+fmtT(d); }
var CL=function(x){ return Math.max(.8,Math.min(1.25,x)); };
function estBase(){ var gi=goalInfo(), m=gi?splitAt(gi.G,quant(gi.A.t,.5)):null; return m||{run:2700,ski:280,push:195,pull:315,bbj:315,row:290,farm:125,lunge:310,wb:410,rox:420}; }
function estModel(old){
  var gi=goalInfo(), m=gi?splitAt(gi.G,quant(gi.A.t,.5)):null, P=getProf(), R=bestFromRecords(null,old), bw=bodyKg();
  var fallback={run:2700,ski:280,push:195,pull:315,bbj:315,row:290,farm:125,lunge:310,wb:410,rox:420};
  var base=m||fallback, why={}, src={}, S=old?null:simModel(base);
  // 러닝
  var z=est10k(), run, rsrc, rd=null;
  if(S&&S.run&&(!z.d||S.run.d>=z.d)){ run=S.run.v; rsrc='시뮬'; rd=S.run.d; why.run=S.run.why; }
  else if(z.src.indexOf('기본값')!==0){ run=(z.s/10+35)*8; rsrc='측정'; rd=z.d; why.run='10km 기준 '+fmtT(z.s)+' ('+z.src+') → km당 +35초 × 8'; }
  else { var pr=P.run&&P.run.km>=3&&P.run.sec?P.run.sec*Math.pow(10/P.run.km,1.06)*(P.run.race===false?EASY_F:1):null, t10=R.run10&&(!pr||R.run10<pr)?R.run10:pr;
    if(t10){ run=(t10/10+35)*8; rsrc='추정'; why.run=(t10===R.run10?R.runSrc:(P.run.race===false?'최근 러닝 ':'전력 러닝 ')+P.run.km+'km '+fmtT(P.run.sec)+(P.run.race===false?' ×0.85':''))+' → 10km '+fmtT(t10)+' 환산 → +35초/km'; }
    else { run=base.run; rsrc='추정'; why.run='러닝 기록 없음 → 같은 그룹 중간 기록'; } }
  if(rd&&!old){ var R2=bestFromRecords(rd), r2=R2.run10?(R2.run10/10+35)*8:null; if(r2&&r2<run){ run=(run+r2)/2; why.run+=' · 그 뒤 '+R2.runSrc+'이 더 빨라 절반만 반영'; } }
  src.run=rsrc;
  // 보정 인자
  var rc=run/base.run;
  var sq=Math.max(e1rm(P.squat&&P.squat.kg,P.squat&&P.squat.reps)||0,R.squat||0)||null, dl=Math.max(e1rm(P.dl&&P.dl.kg,P.dl&&P.dl.reps)||0,R.dl||0)||null, pu=Math.max(Number(P.pullup)||0,R.pullup||0)||null, ht=Number(P.height)||null;
  var relSq=sq?sq/bw:null, relDl=dl?dl/bw:null;
  function f(v,ref,ex){ return v?Math.pow(ref/v,ex):1; }
  var F={
    ski:[CL(Math.pow(rc,.5)*f(pu,8,.1)),'심폐(러닝 '+(rc<1?'빠름':'느림')+')'+(pu?' · 풀업 '+pu+'회':'')],
    push:[CL(f(relSq,1.4,.35)*Math.pow(80/bw,.25)),(sq?'스쿼트 1RM '+Math.round(sq)+'kg ('+relSq.toFixed(2)+'×체중)':'스쿼트 기록 없음')+' · 체중 '+bw+'kg'],
    pull:[CL(f(pu,8,.2)*f(relDl,1.7,.15)),(pu?'풀업 '+pu+'회':'풀업 기록 없음')+(dl?' · 데드 '+relDl.toFixed(2)+'×체중':'')],
    bbj:[CL(Math.pow(rc,.6)*Math.pow(bw/80,.3)*(ht?Math.pow(175/ht,.3):1)),'심폐 · 체중 '+bw+'kg'+(ht?' · 키 '+ht+'cm':'')],
    row:[CL(Math.pow(rc,.5)*f(relDl,1.7,.1)),'심폐'+(dl?' · 데드 '+relDl.toFixed(2)+'×체중':'')],
    farm:[CL(f(relDl,1.7,.25)*Math.pow(80/bw,.15)),(dl?'데드 1RM '+Math.round(dl)+'kg ('+relDl.toFixed(2)+'×체중)':'데드리프트 기록 없음')],
    lunge:[CL(f(relSq,1.4,.25)*Math.pow(rc,.3)),(sq?'스쿼트 '+relSq.toFixed(2)+'×체중':'스쿼트 기록 없음')+' · 심폐'],
    wb:[CL(f(relSq,1.4,.2)*Math.pow(rc,.4)),(sq?'스쿼트 '+relSq.toFixed(2)+'×체중':'스쿼트 기록 없음')+' · 심폐']
  };
  var o={run:run,src:src,why:why}, k;
  for(k in F){ var b=best(k), sm=S&&S[k]; if(sm&&(!b||sm.d>=b.d)){ o[k]=sm.v; src[k]='시뮬'; why[k]=sm.why; } else if(b){ o[k]=b.s; src[k]='측정'; why[k]='측정 '+fmtT(b.s)+' ('+b.d.slice(5).replace('-','/')+')'; } else { o[k]=base[k]*F[k][0]; src[k]='추정'; why[k]=(m?'그룹 중간 '+fmtT(base[k]):'기본값')+' × '+F[k][0].toFixed(2)+' · '+F[k][1]; } }
  o.rox=base.rox*CL(Math.pow(rc,.5)); src.rox='추정'; why.rox=(m?'그룹 중간 '+fmtT(base.rox):'기본값')+' × 심폐 보정 '+CL(Math.pow(rc,.5)).toFixed(2);
  if(rsrc==='시뮬'){ o.rox=base.rox; why.rox=m?'그룹 중간 '+fmtT(base.rox)+' (시뮬 구간에서 뺀 이동 시간)':'기본값'; }
  o.stations=0; ['ski','push','pull','bbj','row','farm','lunge','wb'].forEach(function(x){ o.stations+=o[x]; });
  o.total=o.run+o.stations+o.rox;
  return o;
}
MOVES.forEach(function(m){ MOVEMAP[m.k]=m; });
