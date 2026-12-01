(function(){
'use strict';
/* Shared store: anonymous JSON bin (no account). Empty id = local sample file. */
var STORE={id:'',key:''};
var STORE_URL='https://json.extendsclass.com/bin/';
var CACHE_KEY='sd-cache-v2';
var STATUSES=[{k:'open',t:'Open',c:'open'},{k:'prog',t:'In progress',c:'prog'},{k:'done',t:'Closed',c:'done'}];
var SEVS=[{k:'h',t:'High'},{k:'m',t:'Medium'},{k:'l',t:'Low'}];
var SEV={h:'High',m:'Medium',l:'Low'};
var TYPES=['Work at height','Fire protection','Spill and environment','PPE','Electrical work','Lifting operations','Housekeeping','Other'];
var TODAY=new Date();TODAY.setHours(0,0,0,0);
var DATA=[],FILTER='all',QUERY='',cur=null,editing=null;
function $(i){return document.getElementById(i)}
function ar(n){return String(n)}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function pct(a,b){return b?Math.round(a/b*100):0}
function ymd(d){return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2)}
function isoAdd(n){var d=new Date(TODAY);d.setDate(d.getDate()+n);return ymd(d)}
function offset(o){
  if(typeof o.due==='number')return o.due;
  var d=new Date(String(o.due||'')+'T00:00:00');
  if(isNaN(d.getTime()))return 0;
  return Math.round((d-TODAY)/864e5);
}
function dueDate(o){
  if(typeof o.due==='string'&&o.due)return o.due;
  var d=new Date(TODAY);d.setDate(d.getDate()+(o.due||0));return ymd(d);
}
function dateStr(o){var d=new Date(dueDate(o)+'T00:00:00');return new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric'}).format(d)}
function stOf(o){return STATUSES.filter(function(s){return s.k===o.status})[0]||STATUSES[0]}
function dueInfo(o){
  var d=offset(o);
  if(o.status==='done')return {t:'Closed',c:'done'};
  if(d<0)return {t:d===-1?'1 day overdue':ar(-d)+' days overdue',c:'over'};
  if(d===0)return {t:'Due today',c:'due'};
  if(d===1)return {t:'Due tomorrow',c:'due'};
  return {t:'In '+d+' days',c:'prog'};
}
function active(){return DATA.filter(function(o){return o.status!=='done'})}
var IC={
 eye:'<svg viewBox="0 0 24 24"><path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>',
 doc:'<svg viewBox="0 0 24 24"><path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 12h5M10 16h5"/></svg>',
 warn:'<svg viewBox="0 0 24 24"><path d="M12 3 2 20h20z"/><path d="M12 10v5M12 18v.01"/></svg>',
 gauge:'<svg viewBox="0 0 24 24"><path d="M4 18a8 8 0 1 1 16 0"/><path d="m12 18 4-6"/></svg>',
 cal:'<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/></svg>',
 check:'<svg viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"/></svg>'
};

/* ---------- sync status ---------- */
function setSync(t,cls){var el=$('syncState');if(!el)return;el.textContent=t;el.className='sync'+(cls?' '+cls:'')}
function cached(){try{return JSON.parse(localStorage.getItem(CACHE_KEY)||'null')}catch(e){return null}}
function setCache(list){try{localStorage.setItem(CACHE_KEY,JSON.stringify(list))}catch(e){}}

/* ---------- load / save ---------- */
function normalize(o){
  return {
    id:String(o.id||''),title:String(o.title||'Untitled'),loc:String(o.loc||''),
    type:String(o.type||'Other'),sev:(o.sev==='h'||o.sev==='l')?o.sev:'m',
    status:(o.status==='done'||o.status==='prog')?o.status:'open',
    due:dueDate(o),owner:String(o.owner||''),note:String(o.note||'')
  };
}
function parseCsv(t){var rows=[],r=[],f='',q=false,i,c;for(i=0;i<t.length;i++){c=t[i];
  if(q){if(c==='"'){if(t[i+1]==='"'){f+='"';i++}else q=false}else f+=c}
  else if(c==='"')q=true;else if(c===','){r.push(f);f=''}
  else if(c==='\n'){r.push(f);rows.push(r);r=[];f=''}else if(c!=='\r')f+=c}
  if(f||r.length){r.push(f);rows.push(r)}return rows}
function fromSheet(csv){var rows=parseCsv(csv);if(!rows.length)return [];
  var h=rows.shift().map(function(x){return x.trim().toLowerCase()});
  function col(n){return h.indexOf(n)}
  return rows.filter(function(r){return r[col('id')]}).map(function(r){
   function g(n){var i=col(n);return i<0?'':(r[i]||'').trim()}
   var sv=g('severity').toLowerCase()[0]||'m',st=g('status').toLowerCase();
   return {id:g('id'),title:g('title'),loc:g('location'),type:g('type'),
    sev:(sv==='h'||sv==='l')?sv:'m',
    status:/clos|done/.test(st)?'done':/prog/.test(st)?'prog':'open',
    due:g('due date')||isoAdd(7),owner:g('owner'),note:g('description')}})}
function load(){
  if(SHEET){
    return fetch('https://docs.google.com/spreadsheets/d/'+encodeURIComponent(SHEET)+'/gviz/tq?tqx=out:csv',{cache:'no-store'})
      .then(function(r){if(!r.ok)throw new Error('HTTP '+r.status);return r.text()})
      .then(function(txt){
        var rows=fromSheet(txt),c=cached()||[],map={},seen={};
        c.forEach(function(o){map[o.id]=o});
        rows=rows.map(function(o){return map[o.id]||o});
        rows.forEach(function(o){seen[o.id]=1});
        c.forEach(function(o){if(!seen[o.id])rows.push(o)});
        return rows});
  }
  if(STORE.id){
    return fetch(STORE_URL+STORE.id+'?t='+Date.now(),{cache:'no-store'})
      .then(function(r){if(!r.ok)throw new Error('HTTP '+r.status);return r.json()})
      .then(function(j){return Array.isArray(j)?j:((j&&j.observations)||[])});
  }
  var c=cached();
  if(c&&c.length)return Promise.resolve(c);
  return fetch('data.json',{cache:'no-store'}).then(function(r){if(!r.ok)throw new Error('HTTP '+r.status);return r.json()})
    .then(function(j){return (j&&j.observations)||[]});
}
function save(){
  setCache(DATA);
  if(!STORE.id){setSync(SHEET?'Saved on this device (sheet is read-only)':'Saved on this device','ok');return Promise.resolve(true)}
  setSync('Saving...','busy');
  var body=JSON.stringify({version:2,updated:new Date().toISOString(),observations:DATA});
  return fetch(STORE_URL+STORE.id,{method:'PUT',headers:{'Content-Type':'application/json','Security-key':STORE.key},body:body})
    .then(function(r){if(!r.ok)throw new Error('HTTP '+r.status);setSync('Saved for everyone','ok');return true})
    .catch(function(){setSync('Not saved - check connection','err');return false});
}

/* ---------- render ---------- */
function renderStats(){
  var act=active();
  var over=act.filter(function(o){return offset(o)<0}).length;
  var hi=act.filter(function(o){return o.sev==='h'}).length;
  var week=act.filter(function(o){var d=offset(o);return d>=0&&d<=7}).length;
  var today=act.filter(function(o){return offset(o)===0}).length;
  var closed=DATA.length-act.length;
  var cards=[
   {c:'t1',ic:IC.eye,l:'Open observations',n:act.length,s:over?(over===1?'1 overdue':ar(over)+' overdue'):'None overdue',w:over>0},
   {c:'t3',ic:IC.warn,l:'High-risk open',n:hi,s:hi?'Need immediate action':'None open',w:hi>0},
   {c:'t4',ic:IC.cal,l:'Due this week',n:week,s:today?(today===1?'1 due today':ar(today)+' due today'):'None due today',w:today>0},
   {c:'t2',ic:IC.check,l:'Closed',n:closed,s:pct(closed,DATA.length)+'% of register',w:false}
  ];
  $('stats').innerHTML=cards.map(function(c){
   return '<div class="stat '+c.c+'"><div class="stat-top"><span class="stat-lbl">'+c.l+'</span><span class="stat-ic">'+c.ic+'</span></div><div class="stat-num">'+ar(c.n)+'</div><div class="stat-sub'+(c.w?' warn':'')+'">'+c.s+'</div></div>'}).join('');
  $('bellBadge').textContent=ar(Math.min(over+1,9));
}
function renderPrio(){
  var list=active().slice().sort(function(a,b){return offset(a)-offset(b)||(a.sev==='h'?-1:1)}).slice(0,4);
  $('greetCount').textContent=ar(list.length);
  $('prioCount').textContent=ar(list.length)+' items';
  $('prio').innerHTML=list.length?list.map(function(o){var d=dueInfo(o);
   return '<li><div class="prio-main"><b>'+esc(o.title)+'</b><span class="sub">'+esc(o.loc)+' &middot; '+esc(o.type)+'</span><span class="chip '+d.c+'">'+d.t+'</span></div><button class="btn" data-id="'+esc(o.id)+'">Open</button></li>'}).join(''):'<li><div class="prio-main"><b>Nothing open</b></div></li>';
}
function renderPulse(){
  var total=DATA.length,act=active(),closed=total-act.length;
  var over=act.filter(function(o){return offset(o)<0}).length;
  var hiAll=DATA.filter(function(o){return o.sev==='h'});
  var hiDone=hiAll.filter(function(o){return o.status==='done'});
  var prog=act.filter(function(o){return o.status==='prog'}).length;
  var items=[
   {l:'Observation closure',v:pct(closed,total)},
   {l:'On-time follow-up',v:act.length?100-pct(over,act.length):100},
   {l:'High-risk resolved',v:hiAll.length?pct(hiDone.length,hiAll.length):100},
   {l:'Work in progress',v:act.length?pct(prog,act.length):0}
  ];
  var score=Math.round(items.reduce(function(a,b){return a+b.v},0)/items.length);
  var label=score>=85?'Good control':score>=70?'Fair, keep watching':'Needs intervention';
  $('gScore').textContent=ar(score);$('gLabel').textContent=label;
  var C=2*Math.PI*52;
  $('gVal').style.strokeDashoffset=C*(1-score/100);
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
  var q=QUERY.trim().toLowerCase();
  var rows=DATA.filter(function(o){return (FILTER==='all'||o.status===FILTER)&&(!q||(o.title+o.loc+o.type+o.id+o.owner).toLowerCase().indexOf(q)>-1)});
  $('obs').innerHTML=rows.map(function(o){var s=stOf(o);
   return '<li data-row="'+esc(o.id)+'"><button data-id="'+esc(o.id)+'"><span class="sev s-'+o.sev+'"></span><span class="m"><b>'+esc(o.title)+'</b><span>'+esc(o.loc)+'</span></span><span class="r"><span class="chip '+s.c+'">'+s.t+'</span><span style="font-size:11px;color:var(--mut)">'+esc(o.id)+'</span></span></button></li>'}).join('');
  $('empty').hidden=rows.length>0;
}
function renderAll(){renderStats();renderPrio();renderPulse();renderFilters();renderObs()}

/* ---------- detail sheet ---------- */
function openSheet(id){
  cur=DATA.filter(function(o){return o.id===id})[0];if(!cur)return;
  $('dId').textContent=cur.id;$('dTitle').textContent=cur.title;
  var d=dueInfo(cur);
  $('dFields').innerHTML=[['Location',cur.loc],['Type',cur.type],['Severity',SEV[cur.sev]],['Due date',dateStr(cur)],['Owner',cur.owner],['Timing',d.t]].map(function(f){return '<div><dt>'+f[0]+'</dt><dd>'+esc(f[1])+'</dd></div>'}).join('')+'<div class="w"><dt>Description</dt><dd class="n">'+esc(cur.note||'No description')+'</dd></div>';
  paintSeg();
  $('sheetWrap').hidden=false;document.body.style.overflow='hidden';
  $('dClose').focus();
}
function paintSeg(){
  $('dSeg').innerHTML=STATUSES.map(function(s){return '<button data-s="'+s.k+'" class="'+(cur.status===s.k?'on':'')+'">'+s.t+'</button>'}).join('');
}
function closeSheet(){$('sheetWrap').hidden=true;document.body.style.overflow='';cur=null}

/* ---------- add / edit form ---------- */
function segHtml(list,sel){return list.map(function(s){return '<button type="button" data-v="'+s.k+'" class="'+(sel===s.k?'on':'')+'">'+s.t+'</button>'}).join('')}
function segVal(box){var b=$(box).querySelector('button.on');return b?b.dataset.v:''}
function nextId(){
  var max=1000;
  DATA.forEach(function(o){var m=/^OBS-(\d+)$/.exec(o.id);if(m)max=Math.max(max,parseInt(m[1],10))});
  return 'OBS-'+(max+1);
}
function openForm(rec){
  editing=rec||null;
  $('fEyebrow').textContent=rec?'EDIT OBSERVATION':'NEW OBSERVATION';
  $('fHeading').textContent=rec?'Edit observation':'Add observation';
  $('fTitleIn').value=rec?rec.title:'';
  $('fLocIn').value=rec?rec.loc:'';
  $('fOwnerIn').value=rec?rec.owner:'';
  $('fNoteIn').value=rec?(rec.note||''):'';
  $('fDueIn').value=rec?dueDate(rec):isoAdd(7);
  var types=TYPES.slice();
  if(rec&&rec.type&&types.indexOf(rec.type)<0)types.unshift(rec.type);
  $('fTypeIn').innerHTML=types.map(function(t){return '<option'+(rec&&rec.type===t?' selected':'')+'>'+esc(t)+'</option>'}).join('');
  $('fSev').innerHTML=segHtml(SEVS,rec?rec.sev:'m');
  $('fStatus').innerHTML=segHtml(STATUSES.map(function(s){return {k:s.k,t:s.t}}),rec?rec.status:'open');
  $('fDelete').hidden=!rec;
  $('fErr').textContent='';
  $('formWrap').hidden=false;document.body.style.overflow='hidden';
  setTimeout(function(){$('fTitleIn').focus()},60);
}
function closeForm(){$('formWrap').hidden=true;document.body.style.overflow='';editing=null}
function flashRow(id){
  var li=document.querySelector('[data-row="'+id+'"]');
  if(!li)return;
  li.classList.add('fresh');
  li.scrollIntoView({behavior:'smooth',block:'center'});
  setTimeout(function(){li.classList.remove('fresh')},2600);
}

/* ---------- events ---------- */
document.addEventListener('click',function(e){
  var add=e.target.closest('#addBtn,#addBtn2');
  if(add){openForm(null);return}
  if(e.target.closest('#fCancel')||e.target.closest('#fClose')||e.target.id==='formScrim'){closeForm();return}
  var sg=e.target.closest('#fSev button,#fStatus button');
  if(sg){sg.parentNode.querySelectorAll('button').forEach(function(b){b.classList.remove('on')});sg.classList.add('on');return}
  var ed=e.target.closest('#dEdit');
  if(ed&&cur){var r=cur;closeSheet();openForm(r);return}
  var del=e.target.closest('#dDelete');
  if(del&&cur){
    if(!confirm('Delete '+cur.id+' - '+cur.title+'?'))return;
    var id=cur.id;DATA=DATA.filter(function(o){return o.id!==id});closeSheet();renderAll();save();return;
  }
  var t=e.target.closest('[data-id]');if(t&&!$('sheetWrap').contains(t)){openSheet(t.dataset.id);return}
  var f=e.target.closest('[data-f]');if(f){FILTER=f.dataset.f;renderFilters();renderObs();return}
  var s=e.target.closest('[data-s]');if(s&&cur){cur.status=s.dataset.s;
    paintSeg();renderAll();save();return}
  if(e.target.id==='scrim'||e.target.closest('#dClose'))closeSheet();
});
$('fForm').addEventListener('submit',function(e){
  e.preventDefault();
  var title=$('fTitleIn').value.trim(),loc=$('fLocIn').value.trim(),owner=$('fOwnerIn').value.trim();
  if(!title||!loc||!owner){$('fErr').textContent='Title, location and owner are required.';return}
  var wasEdit=!!editing;
  var rec={id:wasEdit?editing.id:nextId(),title:title,loc:loc,type:$('fTypeIn').value,
    sev:segVal('fSev')||'m',status:segVal('fStatus')||'open',
    due:$('fDueIn').value||isoAdd(7),owner:owner,note:$('fNoteIn').value.trim()};
  if(wasEdit){for(var i=0;i<DATA.length;i++){if(DATA[i].id===rec.id){DATA[i]=rec;break}}}
  else{DATA.unshift(rec);FILTER='all';QUERY='';$('search').value=''}
  closeForm();renderAll();save();
  flashRow(rec.id);
});
$('fDelete').addEventListener('click',function(){
  if(!editing)return;
  if(!confirm('Delete '+editing.id+' - '+editing.title+'?'))return;
  var id=editing.id;DATA=DATA.filter(function(o){return o.id!==id});closeForm();renderAll();save();
});
document.addEventListener('keydown',function(e){if(e.key==='Escape'){if(cur)closeSheet();if(editing)closeForm()}});
$('search').addEventListener('input',function(e){QUERY=e.target.value;renderObs()});
$('today').textContent=new Intl.DateTimeFormat('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(TODAY);

/* ---------- boot ---------- */
var SHEET=(new URLSearchParams(location.search).get('sheet'))||'';
function setNotice(){
  var el=$('noticeText');if(!el)return;
  if(STORE.id)el.textContent='Sample data, not real site records. Anyone with this link can add and edit the same register.';
  else if(SHEET)el.textContent='Sample data, not real site records. Rows come from a shared sheet; changes you make are saved on this device.';
  else el.textContent='Sample data, not real site records. Changes you make are saved on this device.';
}
setNotice();
setSync(STORE.id?'Loading shared data...':'Loading...','busy');
load().then(function(list){
  DATA=list.map(normalize);
  renderAll();
  setSync(STORE.id?'Shared data loaded':(SHEET?'Sheet loaded':'Saved on this device'),'ok');
}).catch(function(){
  var c=cached();
  if(c&&c.length){DATA=c.map(normalize);renderAll();setSync('Offline copy - not synced','err')}
  else{renderAll();$('empty').hidden=false;$('empty').textContent='Could not load data';setSync('Could not load data','err')}
});
})();
