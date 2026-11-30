(function(){
'use strict';
var KEY='sd-status-v1';
var STATUSES=[{k:'open',t:'Open',c:'open'},{k:'prog',t:'In progress',c:'prog'},{k:'done',t:'Closed',c:'done'}];
var SEV={h:'High',m:'Medium',l:'Low'};
var TODAY=new Date();
function addDays(n){var d=new Date(TODAY);d.setDate(d.getDate()+n);d.setHours(0,0,0,0);return d}
// Sample data
var DATA=[
 {id:'OBS-1042',title:'Scaffold without side guardrails',loc:'Tenth of Ramadan plant, Building B',type:'Work at height',sev:'h',status:'open',due:-3,owner:'Eng. Ahmed Fathy',note:'Third-floor scaffold has no side guardrails or toe board. Work above it has been stopped for now.'},
 {id:'OBS-1038',title:'Expired fire extinguisher',loc:'New Cairo warehouse',type:'Fire protection',sev:'m',status:'open',due:0,owner:'Mona Saeed',note:'6 kg dry powder unit is past its inspection date. Replace and update the register.'},
 {id:'OBS-1035',title:'Oil leak under pump 3',loc:'Alexandria station, pump room',type:'Spill and environment',sev:'h',status:'prog',due:2,owner:'Eng. Karim Adel',note:'Minor leak at the flange. Containment tray in place, gasket replacement under way.'},
 {id:'OBS-1031',title:'Contractor working without a harness',loc:'Mansoura expansion site',type:'PPE',sev:'h',status:'open',due:1,owner:'Eng. Hany Ramadan',note:'Subcontractor worker seen at height without a harness. Warned on site and a violation was logged.'},
 {id:'OBS-1027',title:'Emergency exit blocked by pallets',loc:'6th of October depot',type:'Evacuation and emergency',sev:'m',status:'prog',due:4,owner:'Sara Hussein',note:'Some pallets moved. The storage area layout still needs to be redone.'},
 {id:'OBS-1022',title:'Hot work permit without fire watch',loc:'Welding workshop, Suez',type:'Permit to work',sev:'h',status:'open',due:5,owner:'Eng. Tarek Mansour',note:'Permit is active but no fire watcher was assigned. Complete the permit details before work resumes.'},
 {id:'OBS-1019',title:'Electrical panel missing protective cover',loc:'Tenth of Ramadan plant, Building A',type:'Electrical safety',sev:'m',status:'done',due:-6,owner:'Eng. Ahmed Fathy',note:'Cover installed and final inspection completed.'},
 {id:'OBS-1015',title:'Missing signage in chemicals area',loc:'New Cairo warehouse',type:'Hazardous materials',sev:'l',status:'prog',due:7,owner:'Mona Saeed',note:'New signs ordered from the supplier, waiting for delivery.'},
 {id:'OBS-1011',title:'Noise above permitted limit',loc:'Packing line, Borg El Arab',type:'Environmental measurement',sev:'m',status:'open',due:9,owner:'Eng. Karim Adel',note:'91 dB measured at point 4. Review insulation or reduce exposure time.'},
 {id:'OBS-1006',title:'First aid cabinet understocked',loc:'Head office, Tanta',type:'First aid',sev:'l',status:'done',due:-10,owner:'Sara Hussein',note:'Restocked and contents checked.'}
];
var FILTER='all',QUERY='';
var saved={};try{saved=JSON.parse(localStorage.getItem(KEY)||'{}')}catch(e){}
DATA.forEach(function(o){if(saved[o.id])o.status=saved[o.id]});
var $=function(i){return document.getElementById(i)};
function ar(n){return String(n)}
function stOf(o){return STATUSES.filter(function(s){return s.k===o.status})[0]}
function dueInfo(o){
  if(o.status==='done')return {t:'Closed',c:'done'};
  if(o.due<0)return {t:o.due===-1?'1 day overdue':ar(-o.due)+' days overdue',c:'over'};
  if(o.due===0)return {t:'Due today',c:'due'};
  if(o.due===1)return {t:'Due tomorrow',c:'due'};
  return {t:'In '+o.due+' days',c:'prog'};
}
function dateStr(n){return new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric'}).format(addDays(n))}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
var IC={
 eye:'<svg viewBox="0 0 24 24"><path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>',
 doc:'<svg viewBox="0 0 24 24"><path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 12h5M10 16h5"/></svg>',
 warn:'<svg viewBox="0 0 24 24"><path d="M12 3 2 20h20z"/><path d="M12 10v5M12 18v.01"/></svg>',
 gauge:'<svg viewBox="0 0 24 24"><path d="M4 18a8 8 0 1 1 16 0"/><path d="m12 18 4-6"/></svg>'
};
function active(){return DATA.filter(function(o){return o.status!=='done'})}
function renderStats(){
  var act=active(),over=act.filter(function(o){return o.due<0}).length;
  var hi=act.filter(function(o){return o.sev==='h'}).length;
  var cards=[
   {c:'t1',ic:IC.eye,l:'Open observations',n:act.length,s:over?(over===1?'1 overdue':ar(over)+' overdue'):'None overdue',w:over>0},
   {c:'t2',ic:IC.doc,l:'Active permits',n:14,s:'3 expire today'},
   {c:'t3',ic:IC.warn,l:'High-risk items',n:hi,s:'Need immediate action',w:hi>0},
   {c:'t4',ic:IC.gauge,l:'Non-compliant measurements',n:6,s:'of 48 readings this month'}
  ];
  $('stats').innerHTML=cards.map(function(c){
   return '<div class="stat '+c.c+'"><div class="stat-top"><span class="stat-lbl">'+c.l+'</span><span class="stat-ic">'+c.ic+'</span></div><div class="stat-num">'+ar(c.n)+'</div><div class="stat-sub'+(c.w?' warn':'')+'">'+c.s+'</div></div>'}).join('');
  $('bellBadge').textContent=ar(Math.min(over+1,9));
}
function renderPrio(){
  var list=active().slice().sort(function(a,b){return a.due-b.due||(a.sev==='h'?-1:1)}).slice(0,4);
  $('greetCount').textContent=ar(list.length);
  $('prioCount').textContent=ar(list.length)+' items';
  $('prio').innerHTML=list.length?list.map(function(o){var d=dueInfo(o);
   return '<li><div class="prio-main"><b>'+esc(o.title)+'</b><span class="sub">'+esc(o.loc)+' &middot; '+esc(o.type)+'</span><span class="chip '+d.c+'">'+d.t+'</span></div><button class="btn" data-id="'+o.id+'">Open</button></li>'}).join(''):'<li><div class="prio-main"><b>Nothing open</b></div></li>';
}
function renderPulse(){
  var total=DATA.length,done=DATA.length-active().length;
  var close=Math.round(done/total*100);
  var over=active().filter(function(o){return o.due<0}).length;
  var items=[
   {l:'Observation closure',v:Math.min(100,60+close)},
   {l:'Permit compliance',v:92},
   {l:'Measurement compliance',v:88},
   {l:'On-time closure',v:Math.max(40,100-over*9)}
  ];
  var score=Math.round(items.reduce(function(a,b){return a+b.v},0)/items.length);
  var label=score>=85?'Good control':score>=70?'Fair, keep watching':'Needs intervention';
  $('gScore').textContent=ar(score);$('gLabel').textContent=label;
  var C=2*Math.PI*52;
  requestAnimationFrame(function(){$('gVal').style.strokeDashoffset=C*(1-score/100)});
  $('bars').innerHTML=items.map(function(i){return '<div class="bar-row"><div class="bar-top"><span>'+i.l+'</span><span>'+ar(i.v)+'%</span></div><div class="bar"><i class="'+(i.v<80?'lo':'')+'" data-w="'+i.v+'"></i></div></div>'}).join('');
  requestAnimationFrame(function(){requestAnimationFrame(function(){document.querySelectorAll('.bar i').forEach(function(b){b.style.width=b.dataset.w+'%'})})});
}
function renderFilters(){
  var opts=[{k:'all',t:'All'}].concat(STATUSES.map(function(s){return {k:s.k,t:s.t}}));
  $('filters').innerHTML=opts.map(function(o){
   var n=o.k==='all'?DATA.length:DATA.filter(function(x){return x.status===o.k}).length;
   return '<button class="f'+(FILTER===o.k?' on':'')+'" data-f="'+o.k+'">'+o.t+'<em>'+ar(n)+'</em></button>'}).join('');
}
function renderObs(){
  var q=QUERY.trim();
  var rows=DATA.filter(function(o){return (FILTER==='all'||o.status===FILTER)&&(!q||(o.title+o.loc+o.type+o.id).indexOf(q)>-1)});
  $('obs').innerHTML=rows.map(function(o){var s=stOf(o);
   return '<li><button data-id="'+o.id+'"><span class="sev s-'+o.sev+'"></span><span class="m"><b>'+esc(o.title)+'</b><span>'+esc(o.loc)+'</span></span><span class="r"><span class="chip '+s.c+'">'+s.t+'</span><span style="font-size:11px;color:var(--mut)">'+o.id+'</span></span></button></li>'}).join('');
  $('empty').hidden=rows.length>0;
}
function renderAll(){renderStats();renderPrio();renderPulse();renderFilters();renderObs()}
var cur=null;
function openSheet(id){
  cur=DATA.filter(function(o){return o.id===id})[0];if(!cur)return;
  $('dId').textContent=cur.id;$('dTitle').textContent=cur.title;
  var d=dueInfo(cur);
  $('dFields').innerHTML=[['Location',cur.loc],['Type',cur.type],['Severity',SEV[cur.sev]],['Due date',dateStr(cur.due)],['Owner',cur.owner],['Timing',d.t]].map(function(f){return '<div><dt>'+f[0]+'</dt><dd>'+esc(f[1])+'</dd></div>'}).join('')+'<div class="w"><dt>Description</dt><dd class="n">'+esc(cur.note)+'</dd></div>';
  paintSeg();
  $('sheetWrap').hidden=false;document.body.style.overflow='hidden';
  $('dClose').focus();
}
function paintSeg(){
  $('dSeg').innerHTML=STATUSES.map(function(s){return '<button data-s="'+s.k+'" class="'+(cur.status===s.k?'on':'')+'">'+s.t+'</button>'}).join('');
}
function closeSheet(){$('sheetWrap').hidden=true;document.body.style.overflow='';cur=null}
document.addEventListener('click',function(e){
  var t=e.target.closest('[data-id]');if(t&&!$('sheetWrap').contains(t)){openSheet(t.dataset.id);return}
  var f=e.target.closest('[data-f]');if(f){FILTER=f.dataset.f;renderFilters();renderObs();return}
  var s=e.target.closest('[data-s]');if(s&&cur){cur.status=s.dataset.s;saved[cur.id]=cur.status;
    try{localStorage.setItem(KEY,JSON.stringify(saved))}catch(x){}
    paintSeg();renderAll();return}
  if(e.target.id==='scrim'||e.target.closest('#dClose'))closeSheet();
});
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&cur)closeSheet()});
$('search').addEventListener('input',function(e){QUERY=e.target.value;renderObs();if(QUERY)$('obsCard').scrollIntoView({behavior:'smooth',block:'start'})});
$('today').textContent=new Intl.DateTimeFormat('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(TODAY);
renderAll();
})();
