/* 수업 글에서 대회 9개 종목을 각각 얼마나 했는지 계산한다 */
"use strict";
var KS=['run','ski','push','pull','bbj','row','farm','lunge','wb'];
var RACEVOL={run:8000,ski:1000,push:50,pull:50,bbj:80,row:1000,farm:200,lunge:100,wb:100};
var UNIT={run:'m',ski:'m',push:'m',pull:'m',bbj:'m',row:'m',farm:'m',lunge:'m',wb:'개'};
// 수업 동작 → 대회 종목
var MV2ST={run:'run',ski:'ski',row:'row',sledpush:'push',sledpull:'pull',bbj:'bbj',farm:'farm',lunge:'lunge',wb:'wb'};
// 비슷하지만 같은 운동은 아닌 것 → '조금'으로만 친다
var SIMILAR={rope:'pull',burpee:'bbj',devil:'bbj',thr:'wb',split:'lunge',press:'push'};
// 개수나 칼로리로 적힌 분량을 대회 단위로
function toAmount(st,r){
  if(st==='wb') return r.reps||0;
  if(r.dist) return r.dist;
  if(r.cal) return (st==='ski'||st==='row')?r.cal*15:st==='run'?r.cal*12:0;
  if(r.reps) return r.reps*({bbj:1.8,lunge:.8,push:12.5,pull:12.5}[st]||0);
  return 0;
}
// '최대한'이라고 적힌 동작은 남은 시간으로 어림한다
function maxAmount(st,mv,sec){ var R=RATE[mv]||{}; return st==='wb'?sec/(R.r||3.6):R.m?sec/R.m:0; }

function teamSize(t){ var m=t.match(/team\s*(?:of\s*)?(\d)\b/i); return m?Number(m[1]):1; }

function partVolume(p,o){
  var s=splitLv(p.x), body=s.body.map(pickSex), all=body.join('\n'), n=o.team||1, i, m;
  var lvd=''; s.lv.forEach(function(l){ if(l.n===o.lv) lvd=pickSex(l.d.join(' / ')); });
  // 전체 반복: x 8 · x 5Sets · EMOM x 12 · Station 1-1-2-2
  var rep=1, work=0;
  if((m=all.match(/\(Station ([\d-]+)\)/i))){ var a=m[1].split('-'); rep=a.filter(function(x){ return x===a[0]; }).length; }
  else if((m=all.match(/^EMOM\s*x\s*(\d+)/im))) { rep=+m[1]; work=60; }
  else if((m=all.match(/^(?=.*(?:work|amrap|every|"|min)).*\bx\s*(\d+)\s*(?:sets?)?\s*$/im))) rep=+m[1];
  if((m=all.match(/(\d+)'(\d+)"\s*Work/i))) work=+m[1]*60+ +m[2];
  else if((m=all.match(/(\d+)\s*min\s*:?\s*(?:work|on)\b/i))) work=+m[1]*60;
  else if((m=all.match(/AMRAP\s*(\d+)\s*min/i))) work=+m[1]*60;
  else if((m=all.match(/(\d+)"\s*Work/i))) work=+m[1];
  var amrap=/AMRAP/i.test(all), stations=/^\s*station\s*\d/im.test(all), slots=/\(Station [\d-]+\)/i.test(all);
  // 구역으로 나누기: 라운드, Station, 남은 시간
  var blocks=[], cur={mul:1,rows:[]}, rounds=1, seenRounds=false; blocks.push(cur);
  function open(mul){ cur={mul:mul,rows:[]}; blocks.push(cur); }
  body.forEach(function(l){
    if(/^\*(?!.*every)|^record|^rest\b(?!.*then)|^\(?time\s*cap|^for time|^calories for/i.test(l)&&!/rounds?\b/i.test(l)) return;
    if((m=l.match(/(?:complete\s*)?(\d{1,2})\s*(?:rounds?|sets?)\b(?!\s*of\s*rest)/i))&&!/amrap|\bx\s*\d/i.test(l)){ if(slots) return; rounds=+m[1]; seenRounds=true; open(rounds); return; }
    if(/remaining\s*time/i.test(l)){ open(1); cur.rest=true; return; }
    if(/then\s*,?$/i.test(l)&&/rest/i.test(l)){ rounds=1; open(1); return; }
    if((m=l.match(/^station\s*\d+\s*:?\s*(.*)$/i))){ open(rounds); cur.st=true; l=m[1]; if(!l) return; }
    var f=1; if((m=l.match(/^(odd|even)\s*-\s*(.*)$/i))){ f=.5; l=m[2]; }
    var one=lineRows(l,p,o,lvd); one.forEach(function(r){ r.f=f; cur.rows.push(r); });
  });
  // 라운드 수가 없는 AMRAP은 시간 안에 몇 바퀴인지 어림
  var out={v:{},sim:{},mach:false}, spent=0;
  blocks.forEach(function(b){
    var fix=b.rows.filter(function(r){ return !r.max; }).reduce(function(t,r){ return t+(r.mv?rowSec(r)*r.f:0); },0), hasMax=b.rows.some(function(r){ return r.max; }), mul=b.mul;
    if(amrap&&!seenRounds&&!hasMax&&fix&&work) mul=Math.max(1,Math.floor(work/(fix*1.25)));
    var left=0; if(hasMax){ var cap=work||150; left=b.rest?Math.max(120,cap-spent):Math.max(30,cap-fix); left/=b.rows.filter(function(r){ return r.max; }).reduce(function(t,r){ return t+r.f; },0)||1; }
    spent+=fix*mul;
    b.rows.forEach(function(r){
      if(r.mach) out.mach=true; var st=MV2ST[r.mv], sm=SIMILAR[r.mv];
      if(!st){ if(sm) out.sim[sm]=true; return; }
      var amt=(r.max?maxAmount(st,r.mv,left*r.f):toAmount(st,r)*r.f)*mul*rep/n;
      out.v[st]=(out.v[st]||0)+amt; if(!amt) out.sim[st]=true;
    });
  });
  return out;
}
// 한 줄을 동작과 분량으로
function lineRows(l,p,o,lvd){
  if(/^[^(]*(treadmill|bike)[^(]*\)\s*$/i.test(l)) return [];   // 캡처에서 줄이 끊겨 남은 괄호 뒷부분
  var out=[], back=/왕복/.test(l), l0=l.replace(/\([^)]*\)/g,' '), mg=/machine|\bski or row\b/i.test(l0)||(/\berg\b/i.test(l0)&&!/(ski|bike|row)\s*erg/i.test(l0));
  var src={p:p.p,t:p.t,x:l.replace(/burpee\s*jump\s*\(\s*1\s*m\s*\)/i,function(){ return 'Burpee Broad Jump'; })};
  var bj=/burpee\s*jump\s*\(\s*1\s*m\s*\)/i.test(l), rows=partRows(src,o.mach||'row');
  if(/^\s*\d+\s*step\b/i.test(l)&&/lunge/i.test(l)) rows=parseRows(l.replace(/\bstep\b/i,''));
  if(/(\d+)\s*L\s*\/\s*(\d+)\s*R/.test(l)){ var q=l.match(/(\d+)\s*L\s*\/\s*(\d+)\s*R/); rows=parseRows((+q[1]+ +q[2])+' '+l.replace(q[0],'')); }
  if(/every\s*2\s*min/i.test(l)) rows=parseRows(l.replace(/^.*?,/,''));
  rows.forEach(function(r){
    r=Object.assign({},r); r.max=/\bmax\b/i.test(l); if(r.max){ delete r.reps; delete r.dist; delete r.cal; delete r.sec; }
    if(mg&&/^(run|ski|row|bike)$/.test(r.mv)){ r.mach=true; if(r.dist&&r.mv==='run') r.dist*=.8; }
    if(bj&&r.mv==='bbj'&&r.reps){ r.dist=r.reps; delete r.reps; }
    // 거리가 레벨 줄에만 적혀 있을 때 (예: Open : 400m Treadmill)
    if(!r.max&&!r.dist&&!r.reps&&!r.cal&&lvd){
      var re={run:/(\d[\d,]*)\s*m\s*(?:treadmill|run)/i,ski:/(\d[\d,]*)\s*m\s*(?:machine|ski|erg)/i,row:/(\d[\d,]*)\s*m\s*(?:machine|row|erg)/i,bike:/(\d[\d,]*)\s*m\s*bike/i}[r.mv], m=re&&lvd.match(re), c=lvd.match(/(\d+)\s*cal/i);
      if(m){ r.dist=+m[1].replace(',',''); delete r.sec; } else if(c&&r.mv in {run:1,ski:1,row:1,bike:1}){ r.cal=+c[1]; delete r.sec; }
    }
    if(back&&(r.mv==='sledpush'||r.mv==='sledpull')&&r.reps) r.reps*=2;
    if(r.reps&&/each\s*leg/i.test(l)) r.reps*=2;
    out.push(r);
  });
  return out;
}
// 기계를 여러 개 섞어 썼으면 고르게 나눠 계산한다
function classVolume(cls,o){
  o=o||{}; var M=o.machs&&o.machs.length?o.machs:[o.mach||'row'], R=M.map(function(m){ return classVol1(cls,Object.assign({},o,{mach:m})); });
  if(R.length===1) return R[0]; var out={v:{},sim:{},mach:R[0].mach};
  R.forEach(function(r){ KS.forEach(function(k){ if(r.v[k]) out.v[k]=(out.v[k]||0)+r.v[k]/R.length; if(r.sim[k]) out.sim[k]=true; }); }); KS.forEach(function(k){ if(out.v[k]) out.v[k]=roundVol(k,out.v[k]); }); return out;
}
// 수업 전체 → {v:{종목:분량}, sim:{종목:true}, mach:기계 고르는 수업인지}
function classVol1(cls,o){
  var out={v:{},sim:{},mach:false};
  cls.p.forEach(function(p,i){
    if(o.on&&o.on[i]===false) return;
    var t=teamSize(p.x); if(o.team===false) t=1; else if(o.team===true&&t===1&&i===cls.p.length-1) t=2;
    var lv=o.lvs&&o.lvs[i]||defLevel(partLevels(p,cls.c)), r=partVolume(p,{mach:o.mach,lv:lv,team:t});
    KS.forEach(function(k){ if(r.v[k]) out.v[k]=(out.v[k]||0)+r.v[k]; if(r.sim[k]) out.sim[k]=true; }); out.mach=out.mach||r.mach;
  });
  KS.forEach(function(k){ if(out.v[k]) out.v[k]=roundVol(k,out.v[k]); });
  return out;
}
function roundVol(k,v){ return k==='run'||k==='ski'||k==='row'?Math.round(v/50)*50||Math.round(v):Math.round(v); }
