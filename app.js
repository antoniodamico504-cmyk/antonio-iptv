const THEMES=[
  {id:'skyq',name:'Sky Q',cls:'',logo:'<span style="letter-spacing:-1px">sky</span><span style="background:linear-gradient(135deg,#00b4ff,#0066cc);border:2px solid #ffd000;color:#ffd000;padding:1px 12px;border-radius:10px;font-size:30px">Q</span>'},
  {id:'glass',name:'Sky Glass',cls:'t-glass',logo:'<span style="letter-spacing:-1px">sky</span><span style="color:#38bdf8;font-weight:300">glass</span>'},
  {id:'netflix',name:'Netflix',cls:'t-netflix',logo:'<span style="color:#e50914;letter-spacing:2px;font-weight:900">NETFLIX</span>'},
  {id:'prime',name:'Amazon Prime',cls:'t-prime',logo:'<span style="color:#fff">prime</span><span style="color:#00a8e1">video</span>'},
  {id:'paramount',name:'Paramount+',cls:'t-paramount',logo:'<span style="color:#fff">⛰️ Paramount+</span>'},
  {id:'disney',name:'Disney+',cls:'t-disney',logo:'<span style="color:#fff">Disney</span><span style="color:#00a8e1">+</span>'}
];
const FONTS=[{n:'Piccolo',v:0.88},{n:'Normale',v:1},{n:'Grande',v:1.12},{n:'Extra Grande',v:1.22}];
const STREAMS=['Auto','ts','m3u8'];

const S={
  tab:'home',prevTab:'live',zone:'settings',f:0,
  cfg:JSON.parse(localStorage.getItem('sq11_cfg')||'{"th":0,"lay":0,"st":0,"fn":1}'),
  creds:JSON.parse(localStorage.getItem('sq11_creds')||'null'),
  favs:JSON.parse(localStorage.getItem('sq11_favs')||'[]'),
  recents:JSON.parse(localStorage.getItem('sq11_rec')||'[]'),
  liveCats:new Array(),liveList:new Array(),sportCats:new Array(),sportList:new Array(),
  vodCats:new Array(),vodList:new Array(),serCats:new Array(),serList:new Array(),
  curCats:new Array(),curList:new Array(),epList:new Array(),castList:new Array(),actorItems:new Array(),
  detItem:null,hub:'all',activeBrand:null,sc:0,sch:0,curUrl:'',paused:false,osdTimer:null
};

function applyCfg(tempThemeIdx){
  const idx=(typeof tempThemeIdx==='number')?tempThemeIdx:S.cfg.th;
  const t=THEMES[idx]||THEMES[0];
  document.body.className=(t.cls+' '+(S.cfg.lay===1?'l-classic':'')).trim();
  document.documentElement.style.setProperty('--scale',FONTS[S.cfg.fn].v);
  document.getElementById('brand-logo').innerHTML=t.logo;
  document.getElementById('v-theme').textContent=THEMES[S.cfg.th].name;
  document.getElementById('v-layout').textContent=S.cfg.lay===0?'Moderno':'Classico';
  document.getElementById('v-stream').textContent=STREAMS[S.cfg.st].toUpperCase();
  document.getElementById('v-font').textContent=FONTS[S.cfg.fn].n;
  localStorage.setItem('sq11_cfg',JSON.stringify(S.cfg));
}

function setRect(){
  try{
    if(document.body.classList.contains('fs'))webapis.avplay.setDisplayRect(0,0,1920,1080);
    else webapis.avplay.setDisplayRect(1148,108,640,360);
  }catch(e){}
}

function decB64(s){try{return decodeURIComponent(escape(window.atob(s)));}catch(e){return s||'';}}

async function loadEPG(item){
  const nowE=document.getElementById('li-now'),descE=document.getElementById('li-desc'),scE=document.getElementById('li-sched');
  if(!item||!item.stream_id||!S.creds||!S.creds.u){nowE.textContent='Adesso: Nessuna guida EPG';descE.textContent='';scE.innerHTML='';return;}
  nowE.textContent='Adesso: Caricamento guida TV...';
  try{
    const u=S.creds.srv+'/player_api.php?username='+S.creds.u+'&password='+S.creds.p+'&action=get_simple_data_table&stream_id='+item.stream_id;
    const d=await fetch(u).then(function(r){return r.json();});
    const l=(d&&d.epg_listings)?d.epg_listings:new Array();
    if(l.length>0){
      const nowSec=Math.floor(Date.now()/1000);
      let idx=l.findIndex(function(x){return Number(x.stop_timestamp)>nowSec;});
      if(idx<0)idx=0;
      const cur=l[idx];
      nowE.textContent='Adesso ('+(cur.start||'').slice(11,16)+'): '+decB64(cur.title);
      descE.textContent=decB64(cur.description);
      const slots=new Array();
      for(let i=idx+1;i<l.length&&slots.length<4;i++){
        const ep=l[i],hr=Number((ep.start||'00:00:00').slice(11,13));
        const day=(ep.start||'').slice(8,10)!==(cur.start||'').slice(8,10)?'Domani ':'';
        const tag=day?(hr<13?'Domani mattina':hr<19?'Domani pomeriggio':'Domani sera'):(hr>=19?'Stasera':'A seguire');
        slots.push('<div class="epg-r"><span class="epg-b">'+tag+' '+(ep.start||'').slice(11,16)+'</span>'+decB64(ep.title)+'</div>');
      }
      scE.innerHTML=slots.join('');
    }else{nowE.textContent='Adesso: Nessun programma EPG';descE.textContent='';scE.innerHTML='';}
  }catch(e){nowE.textContent='Adesso: EPG non disponibile';}
}

function playerAct(act){
  try{
    if(act==='rw')webapis.avplay.jumpBackward(30000);
    else if(act==='ff')webapis.avplay.jumpForward(30000);
    else if(act==='pp'){if(S.paused){webapis.avplay.play();S.paused=false;}else{webapis.avplay.pause();S.paused=true;}}
    else if(act==='fs'){document.body.classList.add('fs');setRect();showOSD();}
    else if(act==='exit'){exitFS();}
  }catch(e){}
}

function showOSD(){
  const o=document.getElementById('osd');o.style.display='flex';
  clearTimeout(S.osdTimer);S.osdTimer=setTimeout(function(){o.style.display='none';},5000);
}

function exitFS(){
  document.body.classList.remove('fs');
  document.getElementById('osd').style.display='none';
  if(S.prevTab!=='live'&&S.prevTab!=='sport')switchTab(S.prevTab);
  else setRect();
}

function playItem(item){
  let url=item.url;
  if(S.cfg.st===1)url=url.replace(/\.m3u8$/i,'.ts');
  else if(S.cfg.st===2)url=url.replace(/\.ts$/i,'.m3u8');
  S.curUrl=url;S.paused=false;
  if(!S.recents.some(function(x){return x.name===item.name;})){S.recents.unshift(item);if(S.recents.length>24)S.recents.pop();localStorage.setItem('sq11_rec',JSON.stringify(S.recents));}
  const full=(S.tab!=='live'&&S.tab!=='sport');
  if(full)S.prevTab=S.tab;
  document.getElementById('detail-view').style.display='none';
  document.getElementById('actor-view').style.display='none';
  if(full)switchTab('live',true);
  if(full){document.body.classList.add('fs');document.getElementById('osd-title').textContent=item.name;}
  document.getElementById('li-title').textContent=item.name;
  loadEPG(item);
  try{
    try{webapis.avplay.stop();webapis.avplay.close();}catch(e){}
    webapis.avplay.open(url);setRect();
    webapis.avplay.setDisplayMethod('PLAYER_DISPLAY_MODE_FULL_SCREEN');
    webapis.avplay.prepareAsync(function(){document.body.classList.add('playing');webapis.avplay.play();if(full)showOSD();});
  }catch(e){}
}
async function connect(srv,u,p){
  const msg=document.getElementById('s-msg');msg.textContent='Caricamento canali, sport, film e serie...';
  try{
    srv=srv.replace(/\/$/,'');
    if(srv.includes('get.php')&&srv.includes('username=')){const o=new URL(srv);srv=o.origin;u=o.searchParams.get('username')||u;p=o.searchParams.get('password')||p;}
    const api=srv+'/player_api.php?username='+u+'&password='+p+'&action=';
    const res=await Promise.all([
      fetch(api+'get_live_categories').then(function(r){return r.json();}),
      fetch(api+'get_live_streams').then(function(r){return r.json();}),
      fetch(api+'get_vod_categories').then(function(r){return r.json();}),
      fetch(api+'get_vod_streams').then(function(r){return r.json();}),
      fetch(api+'get_series_categories').then(function(r){return r.json();}),
      fetch(api+'get_series').then(function(r){return r.json();})
    ]);
    const isSp=function(n){return /sport|calcio|dazn|sky sport|formula|motogp|tennis|nba|serie a|champions/i.test(n||'');};
    const allLiveCats=res[0]||new Array();
    S.sportCats=[{category_id:'all',category_name:'Tutto lo Sport'}].concat(allLiveCats.filter(function(c){return isSp(c.category_name);}));
    S.liveCats=[{category_id:'all',category_name:'Tutti i canali'}].concat(allLiveCats.filter(function(c){return !isSp(c.category_name);}));
    const spIds=new Set(S.sportCats.map(function(c){return String(c.category_id);}));
    const allLive=(res[1]||new Array()).map(function(s){return{name:s.name,cat:String(s.category_id),img:s.stream_icon||'',stream_id:s.stream_id,url:srv+'/live/'+u+'/'+p+'/'+s.stream_id+'.ts'};});
    S.sportList=allLive.filter(function(s){return spIds.has(s.cat)||isSp(s.name);});
    S.liveList=allLive.filter(function(s){return !spIds.has(s.cat)&&!isSp(s.name);});
    const vCatMap={};(res[2]||new Array()).forEach(function(c){vCatMap[String(c.category_id)]=c.category_name;});
    S.vodCats=[{category_id:'all',category_name:'Tutti i film'}].concat(res[2]||new Array());
    S.vodList=(res[3]||new Array()).map(function(s){return{name:s.name,cat:String(s.category_id),catName:vCatMap[String(s.category_id)]||'',img:s.stream_icon||'',vod_id:s.stream_id,added:Number(s.added||0),url:srv+'/movie/'+u+'/'+p+'/'+s.stream_id+'.'+(s.container_extension||'mp4')};}).sort(function(a,b){return b.added-a.added;});
    const sCatMap={};(res[4]||new Array()).forEach(function(c){sCatMap[String(c.category_id)]=c.category_name;});
    S.serCats=[{category_id:'all',category_name:'Tutte le serie'}].concat(res[4]||new Array());
    S.serList=(res[5]||new Array()).map(function(s){return{name:s.name,cat:String(s.category_id),catName:sCatMap[String(s.category_id)]||'',img:s.cover||'',series_id:s.series_id,added:Number(s.last_modified||0),isSeries:true};}).sort(function(a,b){return b.added-a.added;});
    S.creds={srv:srv,u:u,p:p};localStorage.setItem('sq11_creds',JSON.stringify(S.creds));
    document.getElementById('cnt-live').textContent=S.liveList.length+' canali';
    document.getElementById('cnt-vod').textContent=S.vodList.length+' film';
    document.getElementById('cnt-ser').textContent=S.serList.length+' serie';
    document.getElementById('cnt-spo').textContent=S.sportList.length+' canali';
    document.getElementById('user-badge').textContent='🟢 '+u+' • Attivo';
    initHome();
  }catch(e){msg.textContent='Errore di connessione. Verifica Server, Username e Password.';}
}

function initHome(){
  document.getElementById('settings-view').style.display='none';
  if(S.vodList[0]){
    document.getElementById('hero-t').textContent=S.vodList[0].name;
    document.getElementById('hero-d').textContent='Ultimi arrivi su Sky Q Hub • '+S.vodList.length+' Film • '+S.serList.length+' Serie TV • '+S.sportList.length+' Canali Sport';
    if(S.vodList[0].img){const b=document.getElementById('hero-bg');b.src=S.vodList[0].img;b.style.display='block';}
  }
  const mix=S.vodList.slice(0,4).concat(S.serList.slice(0,4));
  document.getElementById('sh-home').innerHTML=mix.map(function(m){
    return'<div class="card"><img src="'+m.img+'" onerror="this.style.opacity=0.2"><div class="card-t">'+m.name+'</div></div>';
  }).join('');
  switchTab('home');
}

function openBrandHub(brandKey){
  const map={
    netflix:{th:2,title:'<span style="color:#e50914;letter-spacing:2px">NETFLIX</span> • Film & Serie'},
    prime:{th:3,title:'<span style="color:#fff">prime</span><span style="color:#00a8e1">video</span> • Catalogo'},
    disney:{th:5,title:'<span style="color:#fff">Disney</span><span style="color:#00a8e1">+</span> • Catalogo'},
    paramount:{th:4,title:'<span style="color:#fff">⛰️ Paramount+</span> • Catalogo'},
    recent:{th:S.cfg.th,title:'★ Smart Picks • Aggiunti di recente'}
  };
  const info=map[brandKey]||map.recent;
  S.activeBrand=brandKey;
  applyCfg(info.th);
  document.querySelectorAll('.nav-item').forEach(function(p){p.classList.remove('active');});
  document.getElementById('home-view').style.display='none';
  document.getElementById('live-view').style.display='none';
  document.getElementById('grid-view').style.display='flex';
  document.getElementById('hub-header').style.display='flex';
  document.getElementById('hub-brand').innerHTML=info.title;
  document.getElementById('search-w').style.display='none';
  document.getElementById('sub-row').innerHTML='';
  document.getElementById('cat-row').innerHTML='';
  const allMedia=S.vodList.concat(S.serList);
  S.curList=brandKey==='recent'?allMedia.slice(0,30):allMedia.filter(function(x){return(x.catName+' '+x.name).toLowerCase().includes(brandKey);});
  if(S.curList.length===0)S.curList=allMedia.slice(0,30);
  S.sch=0;S.zone='ch';renderGrid();upd();
}

function switchTab(tab,keep){
  S.tab=tab;S.sc=0;S.sch=0;S.hub='all';S.activeBrand=null;
  applyCfg(S.cfg.th);
  document.querySelectorAll('.nav-item').forEach(function(p){p.classList.toggle('active',p.dataset.tab===tab);});
  document.getElementById('detail-view').style.display='none';
  document.getElementById('actor-view').style.display='none';
  document.getElementById('settings-view').style.display=tab==='settings'?'flex':'none';
  document.getElementById('hub-header').style.display='none';
  if(!keep){document.body.classList.remove('playing','fs');try{webapis.avplay.stop();}catch(e){}}
  document.getElementById('home-view').style.display=tab==='home'?'flex':'none';
  document.getElementById('live-view').style.display=(tab==='live'||tab==='sport')?'flex':'none';
  document.getElementById('grid-view').style.display=(tab==='vod'||tab==='series'||tab==='search'||tab==='fav')?'flex':'none';
  document.getElementById('search-w').style.display=tab==='search'?'block':'none';
  if(tab==='settings'){S.zone='settings';S.f=0;upd();return;}
  if(tab==='live'||tab==='sport'){S.curCats=tab==='sport'?S.sportCats:S.liveCats;filterLive();renderLive();}
  else if(tab==='vod'||tab==='series'){renderSubHubs();S.curCats=tab==='vod'?S.vodCats:S.serCats;filterGrid();renderGrid();}
  else if(tab==='fav'){document.getElementById('sub-row').innerHTML='';S.curCats=[{category_id:'all',category_name:'Preferiti'}];S.curList=S.favs;renderGrid();}
  else if(tab==='search'){document.getElementById('sub-row').innerHTML='';S.curCats=[{category_id:'all',category_name:'Risultati'}];S.curList=S.vodList.concat(S.serList).slice(0,25);renderGrid();}
  S.zone='nav';upd();
}

function renderSubHubs(){
  const hubs=[{id:'all',t:'Tutti'},{id:'recent',t:'🆕 Aggiunti di recente'},{id:'watched',t:'🕒 Visti di recente'},{id:'netflix',t:'🔴 Netflix'},{id:'disney',t:'🔵 Disney+'},{id:'prime',t:'💠 Amazon Prime'},{id:'paramount',t:'⛰️ Paramount+'}];
  if(S.tab==='series')hubs.splice(2,0,{id:'newep',t:'✨ Nuovi Episodi'});
  document.getElementById('sub-row').innerHTML=hubs.map(function(h){return'<div class="hub '+(S.hub===h.id?'selected':'')+'" data-h="'+h.id+'">'+h.t+'</div>';}).join('');
}

function filterLive(){
  const b=S.tab==='sport'?S.sportList:S.liveList;
  const c=S.curCats[S.sc];const id=c?String(c.category_id):'all';
  S.curList=id==='all'?b:b.filter(function(x){return x.cat===id;});
}

function filterGrid(){
  let b=S.tab==='vod'?S.vodList:S.serList;
  if(S.hub==='recent'||S.hub==='newep')b=b.slice(0,60);
  else if(S.hub==='watched')b=S.recents;
  else if(S.hub!=='all')b=b.filter(function(x){return(x.catName+' '+x.name).toLowerCase().includes(S.hub);});
  const c=S.curCats[S.sc];const id=c?String(c.category_id):'all';
  S.curList=(id==='all'||S.hub!=='all')?b:b.filter(function(x){return x.cat===id;});
}

function renderLive(){
  const stC=Math.max(0,S.sc-5);
  document.getElementById('cat-list').innerHTML=S.curCats.slice(stC,stC+10).map(function(c,i){return'<div class="row '+((stC+i)===S.sc?'selected':'')+'"><div class="c-txt">'+c.category_name+'</div></div>';}).join('');
  const stH=Math.max(0,S.sch-4);
  document.getElementById('ch-list').innerHTML=S.curList.slice(stH,stH+10).map(function(c,i){
    const r=stH+i,ic=c.img?'<img class="c-ico" src="'+c.img+'" onerror="this.style.display=\'none\'">':'';
    return'<div class="row '+(r===S.sch?'selected':'')+'">'+ic+'<div class="c-txt">'+(r+1)+'. '+c.name+'</div></div>';
  }).join('');
}

function renderGrid(){
  if(!S.activeBrand){
    const stC=Math.max(0,S.sc-2);
    document.getElementById('cat-row').innerHTML=S.curCats.slice(stC,stC+6).map(function(c,i){return'<div class="pill '+((stC+i)===S.sc?'selected':'')+'">'+c.category_name+'</div>';}).join('');
  }
  const pg=Math.floor(S.sch/10)*10;
  document.getElementById('v-grid').innerHTML=S.curList.slice(pg,pg+10).map(function(m){return'<div class="card" style="width:100%;height:345px"><img src="'+m.img+'" style="height:292px" onerror="this.style.opacity=0.2"><div class="card-t">'+m.name+'</div></div>';}).join('');
}

async function openDetail(item){
  if(!item)return;
  S.detItem=item;S.epList=new Array();S.castList=new Array();
  document.getElementById('detail-view').style.display='flex';
  document.getElementById('det-img').src=item.img||'';
  document.getElementById('det-t').textContent=item.name;
  document.getElementById('det-p').textContent='Caricamento trama e cast...';
  document.getElementById('cast-row').innerHTML='';
  document.getElementById('ep-box').innerHTML='';
  S.zone='detail';S.f=0;upd();
  if(!S.creds||!S.creds.u){document.getElementById('det-p').textContent='Pronto per la riproduzione.';return;}
  try{
    const act=item.isSeries?'get_series_info&series_id='+item.series_id:'get_vod_info&vod_id='+item.vod_id;
    const info=await fetch(S.creds.srv+'/player_api.php?username='+S.creds.u+'&password='+S.creds.p+'&action='+act).then(function(r){return r.json();});
    const meta=info.info||{};
    document.getElementById('det-p').textContent=meta.plot||'Pronto per la riproduzione.';
    const castStr=meta.cast||meta.actors||'';
    if(castStr){
      S.castList=castStr.split(',').map(function(x){return x.trim();}).filter(Boolean).slice(0,6);
      document.getElementById('cast-row').innerHTML=S.castList.map(function(n){
        return'<div class="cast-c"><img src="https://ui-avatars.com/api/?name='+encodeURIComponent(n)+'&background=0044aa&color=ffd000&size=128"><div class="cast-n">'+n+'</div></div>';
      }).join('');
    }
    if(item.isSeries&&info.episodes){
      Object.keys(info.episodes).forEach(function(k){
        (Array.isArray(info.episodes[k])?info.episodes[k]:Object.values(info.episodes[k]||{})).forEach(function(ep){
          S.epList.push({name:item.name+' S'+k+'E'+(ep.episode_num||''),img:item.img,url:S.creds.srv+'/series/'+S.creds.u+'/'+S.creds.p+'/'+ep.id+'.'+(ep.container_extension||'mp4')});
        });
      });
      document.getElementById('ep-box').innerHTML=S.epList.slice(0,16).map(function(e,i){
        return'<div class="ep-b">Ep '+(i+1)+'</div>';
      }).join('');
    }
  }catch(e){document.getElementById('det-p').textContent='Pronto per la riproduzione.';}
}

function openActor(actorName){
  document.getElementById('actor-view').style.display='flex';
  document.getElementById('act-title').textContent='Film & Serie con '+actorName;
  S.zone='actor';S.f=0;
  const q=actorName.toLowerCase();
  const matches=S.vodList.concat(S.serList).filter(function(x){return x.name.toLowerCase().includes(q);});
  S.actorItems=matches.length>0?matches:S.vodList.slice(0,10);
  document.getElementById('act-grid').innerHTML=S.actorItems.slice(0,10).map(function(m){
    return'<div class="card" style="width:100%;height:345px"><img src="'+m.img+'" style="height:292px"><div class="card-t">'+m.name+'</div></div>';
  }).join('');
  upd();
}

function upd(){
  document.querySelectorAll('.focused').forEach(function(e){e.classList.remove('focused');});
  if(document.body.classList.contains('fs')){const b=document.querySelectorAll('#osd .pb');if(b[S.f])b[S.f].classList.add('focused');return;}
  if(S.zone==='settings'){const it=document.querySelectorAll('#settings-view .s-opt,#settings-view .in-f,#settings-view .btn-x');if(it[S.f]){it[S.f].classList.add('focused');if(it[S.f].tagName==='INPUT')it[S.f].focus();}}
  else if(S.zone==='nav'){const n=document.querySelectorAll('.nav-item');if(n[S.f])n[S.f].classList.add('focused');}
  else if(S.zone==='home'){const h=document.querySelectorAll('#home-view .btn-x,#hubs-bar .hub-box,#sh-home .card');if(h[S.f])h[S.f].classList.add('focused');}
  else if(S.zone==='hub'){const h=document.querySelectorAll('#sub-row .hub');if(h[S.f])h[S.f].classList.add('focused');}
  else if(S.zone==='cat'){
    if(S.tab==='live'||S.tab==='sport'){const st=Math.max(0,S.sc-5);const c=document.querySelectorAll('#cat-list .row');if(c[S.sc-st])c[S.sc-st].classList.add('focused');}
    else{const st=Math.max(0,S.sc-2);const p=document.querySelectorAll('#cat-row .pill');if(p[S.sc-st])p[S.sc-st].classList.add('focused');}
  }else if(S.zone==='ch'){
    if(S.tab==='live'||S.tab==='sport'){const st=Math.max(0,S.sch-4);const c=document.querySelectorAll('#ch-list .row');if(c[S.sch-st])c[S.sch-st].classList.add('focused');}
    else{const c=document.querySelectorAll('#v-grid .card');if(c[S.sch%10])c[S.sch%10].classList.add('focused');}
  }else if(S.zone==='pbar'){const b=document.querySelectorAll('#live-info .pb');if(b[S.f])b[S.f].classList.add('focused');}
  else if(S.zone==='detail'){const b=document.querySelectorAll('#det-btns .btn-x,#cast-row .cast-c,#ep-box .ep-b');if(b[S.f])b[S.f].classList.add('focused');}
  else if(S.zone==='actor'){const b=document.querySelectorAll('#act-back,#act-grid .card');if(b[S.f])b[S.f].classList.add('focused');}
}

document.getElementById('search-in').oninput=function(e){const q=e.target.value.toLowerCase();S.curList=S.vodList.concat(S.serList).concat(S.liveList).filter(function(x){return x.name.toLowerCase().includes(q);});S.sch=0;renderGrid();};
document.getElementById('s-save').onclick=function(){connect(document.getElementById('inp-srv').value.trim(),document.getElementById('inp-usr').value.trim(),document.getElementById('inp-pwd').value.trim());};
document.getElementById('s-demo').onclick=function(){S.liveCats=[{category_id:'all',category_name:'Tutti'}];S.liveList=[{name:'Sky Uno HD',cat:'all',img:'',url:'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8'}];S.sportCats=[{category_id:'all',category_name:'Sport'}];S.sportList=[{name:'Sky Sport Uno HD',cat:'all',img:'',url:'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8'}];S.vodCats=[{category_id:'all',category_name:'Film'}];S.vodList=[{name:'Demo Movie 4K',cat:'all',img:'',url:'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4'}];initHome();};

document.addEventListener('keydown',function(e){
  if(e.keyCode===415||e.keyCode===19)playerAct('pp');
  if(e.keyCode===412)playerAct('rw');
  if(e.keyCode===417)playerAct('ff');
  if(e.keyCode===10009||e.key==='Escape'||e.key==='Backspace'){
    if(document.activeElement&&document.activeElement.tagName==='INPUT')return;
    e.preventDefault();
    if(document.body.classList.contains('fs')){exitFS();return;}
    if(S.zone==='actor'){document.getElementById('actor-view').style.display='none';S.zone='detail';S.f=0;upd();return;}
    if(S.zone==='detail'){document.getElementById('detail-view').style.display='none';S.zone='ch';upd();return;}
    if(S.activeBrand){switchTab('home');return;}
    if(S.zone!=='nav'){S.zone='nav';S.f=0;upd();return;}
  }
  if(document.body.classList.contains('fs')){
    showOSD();
    if(e.key==='ArrowRight')S.f=(S.f+1)%4;
    if(e.key==='ArrowLeft')S.f=(S.f+3)%4;
    if(e.key==='Enter')playerAct(document.querySelectorAll('#osd .pb')[S.f].dataset.act);
    upd();return;
  }
  if(S.zone==='settings'){
    const it=document.querySelectorAll('#settings-view .s-opt,#settings-view .in-f,#settings-view .btn-x');
    if(e.key==='ArrowDown')S.f=(S.f+1)%it.length;
    if(e.key==='ArrowUp')S.f=(S.f-1+it.length)%it.length;
    if(e.key==='Enter'){
      const el=it[S.f];
      if(el.dataset.s==='theme'){S.cfg.th=(S.cfg.th+1)%THEMES.length;applyCfg();}
      else if(el.dataset.s==='layout'){S.cfg.lay=(S.cfg.lay+1)%2;applyCfg();}
      else if(el.dataset.s==='stream'){S.cfg.st=(S.cfg.st+1)%STREAMS.length;applyCfg();}
      else if(el.dataset.s==='font'){S.cfg.fn=(S.cfg.fn+1)%FONTS.length;applyCfg();}
      else el.click();
    }
    upd();return;
  }
  if(S.zone==='detail'){
    const b=document.querySelectorAll('#det-btns .btn-x,#cast-row .cast-c,#ep-box .ep-b');
    if(e.key==='ArrowRight')S.f=(S.f+1)%b.length;
    if(e.key==='ArrowLeft')S.f=(S.f-1+b.length)%b.length;
    if(e.key==='ArrowDown')S.f=Math.min(b.length-1,S.f+3);
    if(e.key==='ArrowUp')S.f=Math.max(0,S.f-3);
    if(e.key==='Enter'){
      if(S.f===0){if(S.detItem.url)playItem(S.detItem);else if(S.epList[0])playItem(S.epList[0]);}
      else if(S.f===1){if(!S.favs.some(function(x){return x.name===S.detItem.name;})){S.favs.push(S.detItem);localStorage.setItem('sq11_favs',JSON.stringify(S.favs));}}
      else if(S.f===2){document.getElementById('detail-view').style.display='none';S.zone='ch';}
      else if(S.f<3+S.castList.length)openActor(S.castList[S.f-3]);
      else{const ep=S.epList[S.f-3-S.castList.length];if(ep)playItem(ep);}
    }
    upd();return;
  }
  if(S.zone==='actor'){
    const b=document.querySelectorAll('#act-back,#act-grid .card');
    if(e.key==='ArrowRight')S.f=Math.min(b.length-1,S.f+1);
    if(e.key==='ArrowLeft')S.f=Math.max(0,S.f-1);
    if(e.key==='ArrowDown')S.f=Math.min(b.length-1,S.f+5);
    if(e.key==='ArrowUp')S.f=Math.max(0,S.f-5);
    if(e.key==='Enter'){
      if(S.f===0){document.getElementById('actor-view').style.display='none';S.zone='detail';S.f=0;}
      else{document.getElementById('actor-view').style.display='none';openDetail(S.actorItems[S.f-1]);}
    }
    upd();return;
  }
  if(e.key==='ArrowRight'){
    if(S.zone==='nav'){S.zone=S.tab==='home'?'home':(S.tab==='vod'||S.tab==='series')?'hub':'cat';S.f=0;}
    else if(S.zone==='home')S.f=Math.min(14,S.f+1);
    else if(S.zone==='hub')S.f=(S.f+1)%document.querySelectorAll('#sub-row .hub').length;
    else if(S.zone==='cat'){if(S.tab==='live'||S.tab==='sport')S.zone='ch';else{S.sc=Math.min(S.curCats.length-1,S.sc+1);S.sch=0;filterGrid();renderGrid();}}
    else if(S.zone==='ch'){if(S.tab==='live'||S.tab==='sport'){S.zone='pbar';S.f=0;}else{S.sch=Math.min(S.curList.length-1,S.sch+1);renderGrid();}}
    else if(S.zone==='pbar')S.f=(S.f+1)%4;
  }else if(e.key==='ArrowLeft'){
    if(S.zone==='home'){if(S.f===0||S.f===2||S.f===7)S.zone='nav';else S.f--;}
    else if(S.zone==='hub'){if(S.f===0)S.zone='nav';else S.f--;}
    else if(S.zone==='pbar')S.zone='ch';
    else if(S.zone==='ch'){if(S.tab==='live'||S.tab==='sport')S.zone='cat';else if(S.sch%5===0)S.zone='nav';else{S.sch--;renderGrid();}}
    else if(S.zone==='cat'){if(S.tab==='live'||S.tab==='sport'||S.sc===0)S.zone='nav';else{S.sc--;S.sch=0;filterGrid();renderGrid();}}
  }else if(e.key==='ArrowDown'){
    if(S.zone==='nav'){S.f=(S.f+1)%8;const t=document.querySelectorAll('.nav-item')[S.f].dataset.tab;if(t!=='settings')switchTab(t);}
else if(S.zone==='home')S.f=Math.min(14,S.f<2?2:S.f<7?7:S.f);
else if(S.zone==='hub')S.zone='cat';
else if(S.zone==='cat'&&(S.tab==='live'||S.tab==='sport')){S.sc=Math.min(S.curCats.length-1,S.sc+1);S.sch=0;filterLive();renderLive();}
else if(S.zone==='cat')S.zone='ch';
else if(S.zone==='ch'){S.sch=Math.min(S.curList.length-1,S.sch+((S.tab==='live'||S.tab==='sport')?1:5));(S.tab==='live'||S.tab==='sport')?renderLive():renderGrid();}
}else if(e.key==='ArrowUp'){
if(S.zone==='nav'){S.f=(S.f+7)%8;const t=document.querySelectorAll('.nav-item')[S.f].dataset.tab;if(t!=='settings')switchTab(t);}
else if(S.zone==='home')S.f=S.f>=7?2:0;
else if(S.zone==='cat'&&(S.tab==='live'||S.tab==='sport')){S.sc=Math.max(0,S.sc-1);S.sch=0;filterLive();renderLive();}
else if(S.zone==='cat'&&(S.tab==='vod'||S.tab==='series')){S.zone='hub';S.f=0;}
else if(S.zone==='ch'){if(S.tab==='live'||S.tab==='sport'){S.sch=Math.max(0,S.sch-1);renderLive();}else{if(S.sch<5)S.zone=S.activeBrand?'nav':'cat';else{S.sch-=5;renderGrid();}}}
}else if(e.key==='Enter'){
if(S.zone==='nav')switchTab(document.querySelectorAll('.nav-item')[S.f].dataset.tab);
else if(S.zone==='home'){
if(S.f===0&&S.vodList[0])playItem(S.vodList[0]);
else if(S.f===1&&S.vodList[0])openDetail(S.vodList[0]);
else if(S.f>=2&&S.f<=6){const hb=document.querySelectorAll('#hubs-bar .hub-box')[S.f-2];if(hb)openBrandHub(hb.dataset.hub);}
else if(S.f>=7){const mix=S.vodList.slice(0,4).concat(S.serList.slice(0,4));openDetail(mix[S.f-7]);}
}else if(S.zone==='hub'){const h=document.querySelectorAll('#sub-row .hub')[S.f];S.hub=h.dataset.h;S.sc=0;S.sch=0;renderSubHubs();filterGrid();renderGrid();}
else if(S.zone==='pbar')playerAct(document.querySelectorAll('#live-info .pb')[S.f].dataset.act);
else if(S.zone==='ch'){
const item=S.curList[S.sch];
if(item){if(S.tab==='live'||S.tab==='sport'){if(S.curUrl===item.url)playerAct('fs');else playItem(item);}else openDetail(item);}
}
}
upd();
});

applyCfg();
if(S.creds&&S.creds.srv){document.getElementById('inp-srv').value=S.creds.srv;document.getElementById('inp-usr').value=S.creds.u||'';document.getElementById('inp-pwd').value=S.creds.p||'';connect(S.creds.srv,S.creds.u,S.creds.p);}else{upd();}
