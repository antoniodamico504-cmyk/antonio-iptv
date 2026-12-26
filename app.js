const TH=[
  {id:'skyq',n:'Sky Q',c:'',l:'<span>sky</span><span style="background:#0066cc;border:2px solid #ffd000;color:#ffd000;padding:1px 10px;border-radius:8px;font-size:28px">Q</span>'},
  {id:'glass',n:'Sky Glass',c:'t-glass',l:'<span>sky</span><span style="color:#38bdf8;font-weight:300">glass</span>'},
  {id:'netflix',n:'Netflix',c:'t-netflix',l:'<span style="color:#e50914;letter-spacing:2px">NETFLIX</span>'},
  {id:'prime',n:'Amazon Prime',c:'t-prime',l:'<span>prime</span><span style="color:#00a8e1">video</span>'},
  {id:'paramount',n:'Paramount+',c:'t-paramount',l:'<span>⛰️ Paramount+</span>'},
  {id:'disney',n:'Disney+',c:'t-disney',l:'<span>Disney</span><span style="color:#00a8e1">+</span>'}
];
const FN=[{n:'Piccolo',v:0.88},{n:'Normale',v:1},{n:'Grande',v:1.12},{n:'Extra',v:1.22}];
const ST=['Auto','ts','m3u8'];

const S={
  tab:'home',prev:'live',z:'nav',f:0,
  cfg:JSON.parse(localStorage.getItem('sq11_cfg')||'{"th":0,"lay":0,"st":0,"fn":1}'),
  cr:JSON.parse(localStorage.getItem('sq11_creds')||'null'),
  fav:JSON.parse(localStorage.getItem('sq11_favs')||'[]'),
  rec:JSON.parse(localStorage.getItem('sq11_rec')||'[]'),
  lc:[],ll:[],sc_c:[],sl:[],vc:[],vl:[],erc:[],erl:[],
  cc:[],cl:[],ep:[],ca:[],ai:[],det:null,hub:'all',br:null,sc:0,sch:0,url:'',ps:false,tm:null
};

function applyCfg(ti){
  const t=TH[(typeof ti==='number')?ti:S.cfg.th]||TH[0];
  document.body.className=(t.c+' '+(S.cfg.lay===1?'l-classic':'')).trim();
  document.documentElement.style.setProperty('--scale',FN[S.cfg.fn].v);
  document.getElementById('brand-logo').innerHTML=t.l;
  document.getElementById('v-theme').textContent=TH[S.cfg.th].n;
  document.getElementById('v-layout').textContent=S.cfg.lay===0?'Moderno':'Classico';
  document.getElementById('v-stream').textContent=ST[S.cfg.st].toUpperCase();
  document.getElementById('v-font').textContent=FN[S.cfg.fn].n;
  localStorage.setItem('sq11_cfg',JSON.stringify(S.cfg));
}

function setRect(){
  try{
    if(document.body.classList.contains('fs'))webapis.avplay.setDisplayRect(0,0,1920,1080);
    else webapis.avplay.setDisplayRect(1148,108,640,360);
  }catch(e){}
}

function b64(s){try{return decodeURIComponent(escape(window.atob(s)));}catch(e){return s||'';}}

async function loadEPG(it){
  const nE=document.getElementById('li-now'),dE=document.getElementById('li-desc'),sE=document.getElementById('li-sched');
  if(!it||!it.sid||!S.cr||!S.cr.u){nE.textContent='Adesso: Nessuna guida EPG';dE.textContent='';sE.innerHTML='';return;}
  nE.textContent='Adesso: Caricamento EPG...';
  try{
    const d=await fetch(S.cr.srv+'/player_api.php?username='+S.cr.u+'&password='+S.cr.p+'&action=get_simple_data_table&stream_id='+it.sid).then(r=>r.json());
    const l=(d&&d.epg_listings)?d.epg_listings:[];
    if(l.length>0){
      const now=Math.floor(Date.now()/1000);
      let ix=l.findIndex(x=>Number(x.stop_timestamp)>now);if(ix<0)ix=0;
      const c=l[ix];
      nE.textContent='Adesso ('+(c.start||'').slice(11,16)+'): '+b64(c.title);
      dE.textContent=b64(c.description);
      const sl=[];
      for(let i=ix+1;i<l.length&&sl.length<4;i++){
        const e=l[i],hr=Number((e.start||'00:00:00').slice(11,13));
        const dy=(e.start||'').slice(8,10)!==(c.start||'').slice(8,10)?'Domani ':'';
        const tg=dy?(hr<13?'Domani mattina':hr<19?'Domani pomeriggio':'Domani sera'):(hr>=19?'Stasera':'A seguire');
        sl.push('<div class="epg-r"><span class="epg-b">'+tg+' '+(e.start||'').slice(11,16)+'</span>'+b64(e.title)+'</div>');
      }
      sE.innerHTML=sl.join('');
    }else{nE.textContent='Adesso: Nessun programma EPG';dE.textContent='';sE.innerHTML='';}
  }catch(e){nE.textContent='Adesso: EPG non disponibile';}
}

function pAct(a){
  try{
    if(a==='rw')webapis.avplay.jumpBackward(30000);
    else if(a==='ff')webapis.avplay.jumpForward(30000);
    else if(a==='pp'){if(S.ps){webapis.avplay.play();S.ps=false;}else{webapis.avplay.pause();S.ps=true;}}
    else if(a==='fs'){document.body.classList.add('fs');setRect();showOSD();}
    else if(a==='exit')exitFS();
  }catch(e){}
}

function showOSD(){
  const o=document.getElementById('osd');o.style.display='flex';
  clearTimeout(S.tm);S.tm=setTimeout(()=>{o.style.display='none';},5000);
}

function exitFS(){
  document.body.classList.remove('fs');document.getElementById('osd').style.display='none';
  if(S.prev!=='live'&&S.prev!=='sport')goTab(S.prev);else setRect();
}

function playIt(it){
  let u=it.url;
  if(S.cfg.st===1)u=u.replace(/\.m3u8$/i,'.ts');
  else if(S.cfg.st===2)u=u.replace(/\.ts$/i,'.m3u8');
  S.url=u;S.ps=false;
  if(!S.rec.some(x=>x.name===it.name)){S.rec.unshift(it);if(S.rec.length>24)S.rec.pop();localStorage.setItem('sq11_rec',JSON.stringify(S.rec));}
  const fl=(S.tab!=='live'&&S.tab!=='sport');
  if(fl)S.prev=S.tab;
  document.getElementById('detail-view').style.display='none';
  document.getElementById('actor-view').style.display='none';
  if(fl)goTab('live',true);
  if(fl){document.body.classList.add('fs');document.getElementById('osd-title').textContent=it.name;}
  document.getElementById('li-title').textContent=it.name;
  loadEPG(it);
  try{
    try{webapis.avplay.stop();webapis.avplay.close();}catch(e){}
    webapis.avplay.open(u);setRect();
    webapis.avplay.setDisplayMethod('PLAYER_DISPLAY_MODE_FULL_SCREEN');
    webapis.avplay.prepareAsync(()=>{document.body.classList.add('playing');webapis.avplay.play();if(fl)showOSD();});
  }catch(e){}
}
async function conn(srv,u,p){
  const m=document.getElementById('s-msg');m.textContent='Caricamento lista...';
  try{
    srv=srv.replace(/\/$/,'');
    if(srv.includes('get.php')&&srv.includes('username=')){const o=new URL(srv);srv=o.origin;u=o.searchParams.get('username')||u;p=o.searchParams.get('password')||p;}
    const a=srv+'/player_api.php?username='+u+'&password='+p+'&action=';
    const r=await Promise.all([
      fetch(a+'get_live_categories').then(x=>x.json()),fetch(a+'get_live_streams').then(x=>x.json()),
      fetch(a+'get_vod_categories').then(x=>x.json()),fetch(a+'get_vod_streams').then(x=>x.json()),
      fetch(a+'get_series_categories').then(x=>x.json()),fetch(a+'get_series').then(x=>x.json())
    ]);
    const isS=n=>/sport|calcio|dazn|sky sport|formula|motogp|tennis|nba|serie a|champions/i.test(n||'');
    const alc=r[0]||[];
    S.sc_c=[{category_id:'all',category_name:'Tutto lo Sport'}].concat(alc.filter(c=>isS(c.category_name)));
    S.lc=[{category_id:'all',category_name:'Tutti i canali'}].concat(alc.filter(c=>!isS(c.category_name)));
    const sIds=new Set(S.sc_c.map(c=>String(c.category_id)));
    const all=(r[1]||[]).map(s=>({name:s.name,cat:String(s.category_id),img:s.stream_icon||'',sid:s.stream_id,url:srv+'/live/'+u+'/'+p+'/'+s.stream_id+'.ts'}));
    S.sl=all.filter(s=>sIds.has(s.cat)||isS(s.name));
    S.ll=all.filter(s=>!sIds.has(s.cat)&&!isS(s.name));
    const vm={};(r[2]||[]).forEach(c=>vm[String(c.category_id)]=c.category_name);
    S.vc=[{category_id:'all',category_name:'Tutti i film'}].concat(r[2]||[]);
    S.vl=(r[3]||[]).map(s=>({name:s.name,cat:String(s.category_id),cn:vm[String(s.category_id)]||'',img:s.stream_icon||'',vid:s.stream_id,ad:Number(s.added||0),url:srv+'/movie/'+u+'/'+p+'/'+s.stream_id+'.'+(s.container_extension||'mp4')})).sort((x,y)=>y.ad-x.ad);
    const sm={};(r[4]||[]).forEach(c=>sm[String(c.category_id)]=c.category_name);
    S.erc=[{category_id:'all',category_name:'Tutte le serie'}].concat(r[4]||[]);
    S.erl=(r[5]||[]).map(s=>({name:s.name,cat:String(s.category_id),cn:sm[String(s.category_id)]||'',img:s.cover||'',serid:s.series_id,ad:Number(s.last_modified||0),isS:true})).sort((x,y)=>y.ad-x.ad);
    S.cr={srv:srv,u:u,p:p};localStorage.setItem('sq11_creds',JSON.stringify(S.cr));
    document.getElementById('cnt-live').textContent=S.ll.length+' canali';
    document.getElementById('cnt-vod').textContent=S.vl.length+' film';
    document.getElementById('cnt-ser').textContent=S.erl.length+' serie';
    document.getElementById('cnt-spo').textContent=S.sl.length+' canali';
    document.getElementById('user-badge').textContent='🟢 '+u+' • Attivo';
    initH();
  }catch(e){m.textContent='Errore connessione. Controlla i dati.';}
}

function initH(){
  document.getElementById('settings-view').style.display='none';
  if(S.vl[0]){
    document.getElementById('hero-t').textContent=S.vl[0].name;
    document.getElementById('hero-d').textContent=S.ll.length+' Canali • '+S.vl.length+' Film • '+S.erl.length+' Serie • '+S.sl.length+' Sport';
    if(S.vl[0].img){const b=document.getElementById('hero-bg');b.src=S.vl[0].img;b.style.display='block';}
  }
  const mx=S.vl.slice(0,4).concat(S.erl.slice(0,4));
  document.getElementById('sh-home').innerHTML=mx.map(m=>'<div class="card"><img src="'+m.img+'" onerror="this.style.opacity=0.2"><div class="card-t">'+m.name+'</div></div>').join('');
  goTab('home');
}

function openBrand(bk){
  const mp={
    netflix:{th:2,t:'<span style="color:#e50914">NETFLIX</span> • Film & Serie'},
    prime:{th:3,t:'<span>prime</span><span style="color:#00a8e1">video</span>'},
    disney:{th:5,t:'<span>Disney</span><span style="color:#00a8e1">+</span>'},
    paramount:{th:4,t:'<span>⛰️ Paramount+</span>'},
    recent:{th:S.cfg.th,t:'★ Smart Picks • Aggiunti di recente'}
  };
  const nf=mp[bk]||mp.recent;S.br=bk;applyCfg(nf.th);
  document.querySelectorAll('.nav-item').forEach(p=>p.classList.remove('active'));
  document.getElementById('home-view').style.display='none';
  document.getElementById('live-view').style.display='none';
  document.getElementById('grid-view').style.display='flex';
  document.getElementById('hub-header').style.display='flex';
  document.getElementById('hub-brand').innerHTML=nf.t;
  document.getElementById('search-w').style.display='none';
  document.getElementById('sub-row').innerHTML='';
  document.getElementById('cat-row').innerHTML='';
  const am=S.vl.concat(S.erl);
  S.cl=bk==='recent'?am.slice(0,30):am.filter(x=>(x.cn+' '+x.name).toLowerCase().includes(bk));
  if(S.cl.length===0)S.cl=am.slice(0,30);
  S.sch=0;S.z='ch';rGrid();upd();
}

function goTab(tb,kp){
  S.tab=tb;S.sc=0;S.sch=0;S.hub='all';S.br=null;applyCfg(S.cfg.th);
  document.querySelectorAll('.nav-item').forEach(p=>p.classList.toggle('active',p.dataset.tab===tb));
  document.getElementById('detail-view').style.display='none';
  document.getElementById('actor-view').style.display='none';
  document.getElementById('settings-view').style.display=tb==='settings'?'flex':'none';
  document.getElementById('hub-header').style.display='none';
  if(!kp){document.body.classList.remove('playing','fs');try{webapis.avplay.stop();}catch(e){}}
  document.getElementById('home-view').style.display=tb==='home'?'flex':'none';
  document.getElementById('live-view').style.display=(tb==='live'||tb==='sport')?'flex':'none';
  document.getElementById('grid-view').style.display=(tb==='vod'||tb==='series'||tb==='search'||tb==='fav')?'flex':'none';
  document.getElementById('search-w').style.display=tb==='search'?'block':'none';
  if(tb==='settings'){S.z='settings';S.f=0;upd();return;}
  if(tb==='live'||tb==='sport'){S.cc=tb==='sport'?S.sc_c:S.lc;fLive();rLive();}
  else if(tb==='vod'||tb==='series'){rSub();S.cc=tb==='vod'?S.vc:S.erc;fGrid();rGrid();}
  else if(tb==='fav'){document.getElementById('sub-row').innerHTML='';S.cc=[{category_id:'all',category_name:'Preferiti'}];S.cl=S.fav;rGrid();}
  else if(tb==='search'){document.getElementById('sub-row').innerHTML='';S.cc=[{category_id:'all',category_name:'Risultati'}];S.cl=S.vl.concat(S.erl).slice(0,25);rGrid();}
  S.z='nav';upd();
}

function rSub(){
  const hb=[{id:'all',t:'Tutti'},{id:'recent',t:'🆕 Aggiunti di recente'},{id:'watched',t:'🕒 Visti di recente'},{id:'netflix',t:'🔴 Netflix'},{id:'disney',t:'🔵 Disney+'},{id:'prime',t:'💠 Prime'},{id:'paramount',t:'⛰️ Paramount+'}];
  if(S.tab==='series')hb.splice(2,0,{id:'newep',t:'✨ Nuovi Episodi'});
  document.getElementById('sub-row').innerHTML=hb.map(h=>'<div class="hub '+(S.hub===h.id?'selected':'')+'" data-h="'+h.id+'">'+h.t+'</div>').join('');
}

function fLive(){const b=S.tab==='sport'?S.sl:S.ll;const c=S.cc[S.sc];const id=c?String(c.category_id):'all';S.cl=id==='all'?b:b.filter(x=>x.cat===id);}
function fGrid(){
  let b=S.tab==='vod'?S.vl:S.erl;
  if(S.hub==='recent'||S.hub==='newep')b=b.slice(0,60);
  else if(S.hub==='watched')b=S.rec;
  else if(S.hub!=='all')b=b.filter(x=>(x.cn+' '+x.name).toLowerCase().includes(S.hub));
  const c=S.cc[S.sc];const id=c?String(c.category_id):'all';
  S.cl=(id==='all'||S.hub!=='all')?b:b.filter(x=>x.cat===id);
}

function rLive(){
  const sC=Math.max(0,S.sc-5);
  document.getElementById('cat-list').innerHTML=S.cc.slice(sC,sC+10).map((c,i)=>'<div class="row '+((sC+i)===S.sc?'selected':'')+'"><div class="c-txt">'+c.category_name+'</div></div>').join('');
  const sH=Math.max(0,S.sch-4);
  document.getElementById('ch-list').innerHTML=S.cl.slice(sH,sH+10).map((c,i)=>{const r=sH+i,ic=c.img?'<img class="c-ico" src="'+c.img+'" onerror="this.style.display=\'none\'">':'';return'<div class="row '+(r===S.sch?'selected':'')+'">'+ic+'<div class="c-txt">'+(r+1)+'. '+c.name+'</div></div>';}).join('');
}

function rGrid(){
  if(!S.br){const sC=Math.max(0,S.sc-2);document.getElementById('cat-row').innerHTML=S.cc.slice(sC,sC+6).map((c,i)=>'<div class="pill '+((sC+i)===S.sc?'selected':'')+'">'+c.category_name+'</div>').join('');}
  const pg=Math.floor(S.sch/10)*10;
  document.getElementById('v-grid').innerHTML=S.cl.slice(pg,pg+10).map(m=>'<div class="card" style="width:100%;height:345px"><img src="'+m.img+'" style="height:292px" onerror="this.style.opacity=0.2"><div class="card-t">'+m.name+'</div></div>').join('');
}

async function openDet(it){
  if(!it)return;S.det=it;S.ep=[];S.ca=[];
  document.getElementById('detail-view').style.display='flex';
  document.getElementById('det-img').src=it.img||'';
  document.getElementById('det-t').textContent=it.name;
  document.getElementById('det-p').textContent='Caricamento...';
  document.getElementById('cast-row').innerHTML='';document.getElementById('ep-box').innerHTML='';
  S.z='detail';S.f=0;upd();
  if(!S.cr||!S.cr.u){document.getElementById('det-p').textContent='Pronto per la riproduzione.';return;}
  try{
    const ac=it.isS?'get_series_info&series_id='+it.serid:'get_vod_info&vod_id='+it.vid;
    const nf=await fetch(S.cr.srv+'/player_api.php?username='+S.cr.u+'&password='+S.cr.p+'&action='+ac).then(r=>r.json());
    const mt=nf.info||{};document.getElementById('det-p').textContent=mt.plot||'Pronto.';
    const cs=mt.cast||mt.actors||'';
    if(cs){S.ca=cs.split(',').map(x=>x.trim()).filter(Boolean).slice(0,6);document.getElementById('cast-row').innerHTML=S.ca.map(n=>'<div class="cast-c"><img src="https://ui-avatars.com"><div class="cast-n">'+n+'</div></div>').join('');}
    if(it.isS&&nf.episodes){
      Object.keys(nf.episodes).forEach(k=>{(Array.isArray(nf.episodes[k])?nf.episodes[k]:Object.values(nf.episodes[k]||{})).forEach(ep=>{S.ep.push({name:it.name+' S'+k+'E'+(ep.episode_num||''),img:it.img,url:S.cr.srv+'/series/'+S.cr.u+'/'+S.cr.p+'/'+ep.id+'.'+(ep.container_extension||'mp4')});});});
      document.getElementById('ep-box').innerHTML=S.ep.slice(0,16).map((e,i)=>'<div class="ep-b">Ep '+(i+1)+'</div>').join('');
    }
  }catch(e){document.getElementById('det-p').textContent='Pronto.';}
}

function openAct(an){
  document.getElementById('actor-view').style.display='flex';
  document.getElementById('act-title').textContent='Film con '+an;S.z='actor';S.f=0;
  const q=an.toLowerCase(),m=S.vl.concat(S.erl).filter(function(x){return x.name.toLowerCase().includes(q);});
  S.ai=m.length>0?m:S.vl.slice(0,10);
  document.getElementById('act-grid').innerHTML=S.ai.slice(0,10).map(function(x){return'<div class="card" style="width:100%;height:345px"><img src="'+x.img+'" style="height:292px"><div class="card-t">'+x.name+'</div></div>';}).join('');
  upd();
}

function upd(){
  document.querySelectorAll('.focused').forEach(function(e){e.classList.remove('focused');});
  if(document.body.classList.contains('fs')){const b=document.querySelectorAll('#osd .pb');if(b[S.f])b[S.f].classList.add('focused');return;}
  if(S.z==='settings'){const it=document.querySelectorAll('#settings-view .s-opt,#settings-view .in-f,#settings-view .btn-x');if(it[S.f]){it[S.f].classList.add('focused');if(it[S.f].tagName==='INPUT')it[S.f].focus();}}
  else if(S.z==='nav'){const n=document.querySelectorAll('.nav-item');if(n[S.f])n[S.f].classList.add('focused');}
  else if(S.z==='home'){const h=document.querySelectorAll('#home-view .btn-x,#hubs-bar .hub-box,#sh-home .card');if(h[S.f])h[S.f].classList.add('focused');}
  else if(S.z==='hub'){const h=document.querySelectorAll('#sub-row .hub');if(h[S.f])h[S.f].classList.add('focused');}
  else if(S.z==='cat'){if(S.tab==='live'||S.tab==='sport'){const st=Math.max(0,S.sc-5);const c=document.querySelectorAll('#cat-list .row');if(c[S.sc-st])c[S.sc-st].classList.add('focused');}else{const st=Math.max(0,S.sc-2);const p=document.querySelectorAll('#cat-row .pill');if(p[S.sc-st])p[S.sc-st].classList.add('focused');}}
  else if(S.z==='ch'){if(S.tab==='live'||S.tab==='sport'){const st=Math.max(0,S.sch-4);const c=document.querySelectorAll('#ch-list .row');if(c[S.sch-st])c[S.sch-st].classList.add('focused');}else{const c=document.querySelectorAll('#v-grid .card');if(c[S.sch%10])c[S.sch%10].classList.add('focused');}}
  else if(S.z==='pbar'){const b=document.querySelectorAll('#live-info .pb');if(b[S.f])b[S.f].classList.add('focused');}
  else if(S.z==='detail'){const b=document.querySelectorAll('#det-btns .btn-x,#cast-row .cast-c,#ep-box .ep-b');if(b[S.f])b[S.f].classList.add('focused');}
  else if(S.z==='actor'){const b=document.querySelectorAll('#act-back,#act-grid .card');if(b[S.f])b[S.f].classList.add('focused');}
}

document.getElementById('search-in').oninput=function(e){const q=e.target.value.toLowerCase();S.cl=S.vl.concat(S.erl).concat(S.ll).filter(function(x){return x.name.toLowerCase().includes(q);});S.sch=0;rGrid();};
document.getElementById('s-save').onclick=function(){conn(document.getElementById('inp-srv').value.trim(),document.getElementById('inp-usr').value.trim(),document.getElementById('inp-pwd').value.trim());};
document.getElementById('s-demo').onclick=function(){S.lc=[{category_id:'all',category_name:'Tutti'}];S.ll=[{name:'Sky Uno HD',cat:'all',img:'',url:'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8'}];S.sc_c=[{category_id:'all',category_name:'Sport'}];S.sl=[{name:'Sky Sport HD',cat:'all',img:'',url:'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8'}];S.vc=[{category_id:'all',category_name:'Film'}];S.vl=[{name:'Demo 4K',cat:'all',img:'',url:'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4'}];initH();};

document.addEventListener('keydown',function(e){
  if(e.keyCode===415||e.keyCode===19)pAct('pp');
  if(e.keyCode===412)pAct('rw');
  if(e.keyCode===417)pAct('ff');
  if(e.keyCode===10009||e.key==='Escape'||e.key==='Backspace'){
    if(document.activeElement&&document.activeElement.tagName==='INPUT')return;
    e.preventDefault();
    if(document.body.classList.contains('fs')){exitFS();return;}
    if(S.z==='actor'){document.getElementById('actor-view').style.display='none';S.z='detail';S.f=0;upd();return;}
    if(S.z==='detail'){document.getElementById('detail-view').style.display='none';S.z='ch';upd();return;}
    if(S.br){goTab('home');return;}
    if(S.z!=='nav'){S.z='nav';S.f=0;upd();return;}
  }
  if(document.body.classList.contains('fs')){showOSD();if(e.key==='ArrowRight')S.f=(S.f+1)%4;if(e.key==='ArrowLeft')S.f=(S.f+3)%4;if(e.key==='Enter')pAct(document.querySelectorAll('#osd .pb')[S.f].dataset.act);upd();return;}
  if(S.z==='settings'){
    const it=document.querySelectorAll('#settings-view .s-opt,#settings-view .in-f,#settings-view .btn-x');
    if(e.key==='ArrowDown')S.f=(S.f+1)%it.length;if(e.key==='ArrowUp')S.f=(S.f-1+it.length)%it.length;
    if(e.key==='Enter'){const el=it[S.f];if(el.dataset.s==='theme'){S.cfg.th=(S.cfg.th+1)%TH.length;applyCfg();}else if(el.dataset.s==='layout'){S.cfg.lay=(S.cfg.lay+1)%2;applyCfg();}else if(el.dataset.s==='stream'){S.cfg.st=(S.cfg.st+1)%ST.length;applyCfg();}else if(el.dataset.s==='font'){S.cfg.fn=(S.cfg.fn+1)%FN.length;applyCfg();}else el.click();}
    upd();return;
  }
  if(S.z==='detail'){
    const b=document.querySelectorAll('#det-btns .btn-x,#cast-row .cast-c,#ep-box .ep-b');
    if(e.key==='ArrowRight')S.f=(S.f+1)%b.length;if(e.key==='ArrowLeft')S.f=(S.f-1+b.length)%b.length;if(e.key==='ArrowDown')S.f=Math.min(b.length-1,S.f+3);if(e.key==='ArrowUp')S.f=Math.max(0,S.f-3);
    if(e.key==='Enter'){if(S.f===0){if(S.det.url)playIt(S.det);else if(S.ep[0])playIt(S.ep[0]);}else if(S.f===1){if(!S.fav.some(function(x){return x.name===S.det.name;})){S.fav.push(S.det);localStorage.setItem('sq11_favs',JSON.stringify(S.fav));}}else if(S.f===2){document.getElementById('detail-view').style.display='none';S.z='ch';}else if(S.f<3+S.ca.length)openAct(S.ca[S.f-3]);else{const ep=S.ep[S.f-3-S.ca.length];if(ep)playIt(ep);}}
    upd();return;
  }
  if(S.z==='actor'){
    const b=document.querySelectorAll('#act-back,#act-grid .card');
    if(e.key==='ArrowRight')S.f=Math.min(b.length-1,S.f+1);if(e.key==='ArrowLeft')S.f=Math.max(0,S.f-1);
    if(e.key==='Enter'){if(S.f===0){document.getElementById('actor-view').style.display='none';S.z='detail';S.f=0;}else{document.getElementById('actor-view').style.display='none';openDet(S.ai[S.f-1]);}}
    upd();return;
  }
  if(e.key==='ArrowRight'){
    if(S.z==='nav'){S.z=S.tab==='home'?'home':(S.tab==='vod'||S.tab==='series')?'hub':'cat';S.f=0;}
    else if(S.z==='home')S.f=Math.min(14,S.f+1);
    else if(S.z==='hub')S.f=(S.f+1)%document.querySelectorAll('#sub-row .hub').length;
    else if(S.z==='cat'){if(S.tab==='live'||S.tab==='sport')S.z='ch';else{S.sc=Math.min(S.cc.length-1,S.sc+1);S.sch=0;fGrid();rGrid();}}
    else if(S.z==='ch'){if(S.tab==='live'||S.tab==='sport'){S.z='pbar';S.f=0;}else{S.sch=Math.min(S.cl.length-1,S.sch+1);rGrid();}}
    else if(S.z==='pbar')S.f=(S.f+1)%4;
  }else if(e.key==='ArrowLeft'){
    if(S.z==='home'){if(S.f===0||S.f===2||S.f===7)S.z='nav';else S.f--;}
    else if(S.z==='hub'){if(S.f===0)S.z='nav';else S.f--;}
    else if(S.z==='pbar')S.z='ch';
    else if(S.z==='ch'){if(S.tab==='live'||S.tab==='sport')S.z='cat';else if(S.sch%5===0)S.z='nav';else{S.sch--;rGrid();}}
    else if(S.z==='cat'){if(S.tab==='live'||S.tab==='sport'||S.sc===0)S.z='nav';else{S.sc--;S.sch=0;fGrid();rGrid();}}
  }else if(e.key==='ArrowDown'){
    if(S.z==='nav'){S.f=(S.f+1)%8;const t=document.querySelectorAll('.nav-item')[S.f].dataset.tab;if(t!=='settings')goTab(t);}
    else if(S.z==='home')S.f=Math.min(14,S.f<2?2:S.f<7?7:S.f);
    else if(S.z==='hub')S.z='cat';
    else if(S.z==='cat'&&(S.tab==='live'||S.tab==='sport')){S.sc=Math.min(S.cc.length-1,S.sc+1);S.sch=0;fLive();rLive();}
    else if(S.z==='cat')S.z='ch';
    else if(S.z==='ch'){S.sch=Math.min(S.cl.length-1,S.sch+((S.tab==='live'||S.tab==='sport')?1:5));(S.tab==='live'||S.tab==='sport')?rLive():rGrid();}
  }else if(e.key==='ArrowUp'){
    if(S.z==='nav'){S.f=(S.f+7)%8;const t=document.querySelectorAll('.nav-item')[S.f].dataset.tab;if(t!=='settings')goTab(t);}
    else if(S.z==='home')S.f=S.f>=7?2:0;
    else if(S.z==='cat'&&(S.tab==='live'||S.tab==='sport')){S.sc=Math.max(0,S.sc-1);S.sch=0;fLive();rLive();}
    else if(S.z==='cat'&&(S.tab==='vod'||S.tab==='series')){S.z='hub';S.f=0;}
    else if(S.z==='ch'){if(S.tab==='live'||S.tab==='sport'){S.sch=Math.max(0,S.sch-1);rLive();}else{if(S.sch<5)S.z=S.br?'nav':'cat';else{S.sch-=5;rGrid();}}}
  }else if(e.key==='Enter'){
    if(S.z==='nav')goTab(document.querySelectorAll('.nav-item')[S.f].dataset.tab);
    else if(S.z==='home'){if(S.f===0&&S.vl[0])playIt(S.vl[0]);else if(S.f===1&&S.vl[0])openDet(S.vl[0]);else if(S.f>=2&&S.f<=6){const hb=document.querySelectorAll('#hubs-bar .hub-box')[S.f-2];if(hb)openBrand(hb.dataset.hub);}else if(S.f>=7){const mx=S.vl.slice(0,4).concat(S.erl.slice(0,4));openDet(mx[S.f-7]);}}
    else if(S.z==='hub'){const h=document.querySelectorAll('#sub-row .hub')[S.f];S.hub=h.dataset.h;S.sc=0;S.sch=0;rSub();fGrid();rGrid();}
    else if(S.z==='pbar')pAct(document.querySelectorAll('#live-info .pb')[S.f].dataset.act);
    else if(S.z==='ch'){const it=S.cl[S.sch];if(it){if(S.tab==='live'||S.tab==='sport'){if(S.url===it.url)pAct('fs');else playIt(it);}else openDet(it);}}
  }
  upd();
});

applyCfg();
if(S.cr&&S.cr.srv){document.getElementById('inp-srv').value=S.cr.srv;document.getElementById('inp-usr').value=S.cr.u||'';document.getElementById('inp-pwd').value=S.cr.p||'';conn(S.cr.srv,S.cr.u,S.cr.p);}else{upd();}

