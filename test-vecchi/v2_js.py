"""Applica la nuova interfaccia (Pop sera) a v2/app.js sostituendo le funzioni di vista."""
import sys
p = sys.argv[1]
s = open(p, encoding='utf8').read()

def between(start, end, new):
    global s
    a = s.index(start); b = s.index(end, a)
    s = s[:a] + new + s[b:]

def rep(old, new, count=1):
    global s
    assert s.count(old) == count, (old[:80], s.count(old))
    s = s.replace(old, new)

# ---------- schede: cinque voci, Gusti e Livello in "Tu" ----------
between('var ICONS={', 'function seg(act,items,cur,attrs){', r'''var ICONS={
 oggi:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 settimana:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
 spesa:'<path d="M5 7h14l-1.5 11a2 2 0 0 1-2 1.7H8.5a2 2 0 0 1-2-1.7L5 7zM9 7a3 3 0 0 1 6 0"/>',
 ricette:'<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5zM4 19a2 2 0 0 1 2-2h13"/>',
 tu:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>'};
var TABS=[["oggi","Oggi"],["settimana","Settimana"],["spesa","Spesa"],["ricette","Ricette"],["tu","Tu"]];
var HASHES=["oggi","settimana","spesa","ricette","tu","gusti","livello"];
var tuSec="gusti",selDay=null,shopTrip=null;
function goHash(h){if(h==="gusti"||h==="livello"){tab="tu";tuSec=h}else tab=h}
/* disegni semplici per tipo di piatto, al posto delle foto */
var BASEART={
 pasta:["y",'<path d="M8 6c0 4 8 4 8 8s-8 4-8 8M12 4c0 4 8 4 8 8M4 8c0 4 8 4 8 8" fill="none" stroke-width="2.2" stroke-linecap="round"/>'],
 riso:["l",'<path d="M5 14h22a11 9 0 0 1-22 0z" fill="none" stroke-width="2.2"/><circle cx="12" cy="10" r="1.6" stroke="none"/><circle cx="17" cy="8" r="1.6" stroke="none"/><circle cx="21" cy="11" r="1.6" stroke="none"/>'],
 zuppa:["c",'<path d="M4 14h24a12 10 0 0 1-24 0zM12 5c-2 2 2 3 0 6M18 5c-2 2 2 3 0 6" fill="none" stroke-width="2.2" stroke-linecap="round"/>'],
 uova:["m",'<ellipse cx="16" cy="17" rx="9" ry="11" fill="none" stroke-width="2.2"/><circle cx="16" cy="19" r="4" stroke="none"/>'],
 altro:["n",'<circle cx="16" cy="16" r="11" fill="none" stroke-width="2.2"/><path d="M10 16h12M16 10v12" fill="none" stroke-width="2.2" stroke-linecap="round"/>'],
 bf:["l",'<path d="M6 12h16v7a6 6 0 0 1-6 6h-4a6 6 0 0 1-6-6zM22 14h2a3 3 0 0 1 0 6h-2M11 4c-1.5 1.5 1.5 3 0 5M16 4c-1.5 1.5 1.5 3 0 5" fill="none" stroke-width="2.2" stroke-linecap="round"/>'],
 out:["c",'<path d="M9 4v10M6 4v6a3 3 0 0 0 6 0V4M9 14v14M21 4c-3 2-4 6-4 10h4v14" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>'],
 free:["n",'<path d="M7 25l3-1 14-14-2-2L8 22l-1 3zM19 8l2 2" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>']};
function art(b){var a=BASEART[b]||BASEART.altro;return'<svg viewBox="0 0 32 32" aria-hidden="true">'+a[1]+'</svg>'}
function tile(b,cls){var a=BASEART[b]||BASEART.altro;return'<span class="tile t-'+a[0]+(cls?" "+cls:"")+'">'+art(b)+'</span>'}
function slotTile(x){if(x.mode==="out"||x.mode==="delivery")return tile("out","sm");var r=recipe(x.rid);return tile(x.mode==="cook"&&r?r.base:"free","sm")}
''')

# ---------- Oggi ----------
between('function viewToday(){', 'function viewWeek(){', r'''function dayStrip(sel){
  var w=state.week,ti=iso(new Date()),h='<div class="days" role="group" aria-label="Giorni della settimana">';
  for(var i=0;i<7;i++){var d=addDays(parseIso(w.start),i),off=i>4,k=iso(d),x=off?null:w.dinners[i];
    var dot=off?"":state.cooked[k]?" ok":(x.mode!=="cook"?" away":x.rid?"":" no");
    h+='<button type="button" class="day'+(i===sel?" on":"")+(off?" off":"")+(k===ti?" now":"")+'"'+(off?' disabled aria-label="'+DAYS[d.getDay()]+', libero"':' data-act="day" data-v="'+i+'" aria-pressed="'+(i===sel)+'" aria-label="'+DAYS[d.getDay()]+' '+d.getDate()+'"')+'>'+DAYS[d.getDay()].slice(0,2)+'<b>'+d.getDate()+'</b>'+(off?"":'<span class="dot'+dot+'"></span>')+'</button>'}
  return h+'</div>'}
function dinnerHero(i,isT){
  var w=state.week,d=w.dinners[i],r=recipe(d.rid),dt=dateOfDinner(i),a='data-i="'+i+'"',h='<section class="card hero stack">';
  h+='<div class="row sb"><span class="lab">'+(isT?"Cena di stasera":"Cena di "+DAYS[dt.getDay()].toLowerCase()+" "+dt.getDate())+'</span>'+(d.mode==="cook"&&r?'<span class="row" style="gap:6px">'+tagsHtml(r)+'</span>':"")+'</div>';
  if(d.mode==="cook"){
    if(r){
      h+='<p class="dish">'+esc(r.name)+'</p><div class="row"><span class="pill">'+r.t+' min</span><span class="pill">≈ '+eur(rcost(r))+'</span>'+(avgStar(r.id)?'<span class="pill tk">★ '+avgStar(r.id).avg.toFixed(1).replace(".",",")+'</span>':"")+'</div>';
      h+='<div class="row sb" style="align-items:flex-end"><div><div class="lab">Inizia alle</div><div class="big-time">'+startTime(r)+'</div></div><label class="f" style="width:130px">Cena alle<input type="time" id="dtime" value="'+esc(state.dinnerTime)+'" data-chg="dtime"></label></div>';
      h+='<button class="btn p big" data-act="cook" data-rid="'+r.id+'">Cucina ora</button>';
      if(isT){var dn=state.cooked[iso(new Date())];h+=dn?'<div class="row"><span class="pill tk">✓ Cucinata oggi</span><button class="btn sm g" data-act="undone">Annulla</button></div>':'<button class="btn sm" data-act="markdone">Segna come cucinata</button>'}
      h+='<div class="row"><button class="btn sm" data-act="swap" '+a+'>Cambia piatto</button><button class="btn sm" data-act="pick" '+a+'>Scegli tu</button><button class="btn sm" data-act="ingr" data-rid="'+r.id+'">Ingredienti</button></div>';
    }else{h+='<p class="muted" style="margin:0">Nessun piatto scelto per '+(isT?"stasera":"questa sera")+'.</p><div class="row"><button class="btn p" data-act="swap" '+a+'>Proponi un piatto</button><button class="btn" data-act="pick" '+a+'>Scegli tu</button></div>'}
    h+='<div><div class="lab" style="margin-bottom:6px">Com\'è la serata?</div>'+seg("energy",[["n","Normale"],["s","Corta"],["z","Zero voglia"]],d.energy,a)+'<p class="hint" style="margin:6px 0 0">Normale fino a 45 min, corta fino a 25, zero voglia fino a 15.</p></div>';
  }else{
    h+='<p class="muted" style="margin:0">'+(isT?"Stasera non cucini":"Quella sera non cucini")+': il piatto sparisce dalla lista della spesa. Ricordati di segnare quanto spendi.</p><button class="btn" data-act="logopen" data-kind="'+d.mode+'">Segna la spesa</button>'}
  h+='<div>'+seg("mode",[["cook","Cucino"],["out","Fuori"],["delivery","Delivery"]],d.mode,a)+'</div></section>';
  return h}
function viewToday(){
  var now=new Date(),wd=now.getDay(),w=state.week,h="";
  var tdi=wd<=4?wd:-1,sel=selDay!=null?selDay:(tdi>-1?tdi:(wd===6?0:-1));
  h+=dayStrip(sel);
  if(wd>=5&&(selDay==null||wd===5&&sel<0))h+='<section class="card stack"><h2 style="margin:0">'+(wd===5?"Fine del piano":"Giorno di pianificazione")+'</h2><p class="muted" style="margin:0">'+(wd===5?"Il piano finisce dopo pranzo: cena e weekend sono liberi. Domani puoi preparare la settimana nuova.":"Il piano della settimana che parte domani è già pronto. Controllalo e fai la spesa grande.")+'</p><div class="row"><button class="btn p" data-act="tab" data-v="settimana">Vedi la settimana</button><button class="btn" data-act="tab" data-v="spesa">Lista della spesa</button></div></section>';
  if(sel>-1)h+=dinnerHero(sel,sel===tdi);
  if(wd>=1&&wd<=5){
    var li=wd-1,lp=w.lunchPlan[li],lr=recipe(lp.rid),la='data-i="'+li+'" data-k="l"',bb=w.breakfasts[li];
    h+='<section class="card stack"><div class="mini">'+slotTile(lp)+'<div class="t"><span class="lab">Pranzo di oggi · '+esc(state.lunchTime)+'</span><b>'+(lp.mode==="cook"&&lr?esc(lr.name):lp.mode==="free"?esc(w.lunches[li]||"Lo scrivi tu"):lp.mode==="out"?"Fuori":"Delivery")+'</b></div></div>'+seg("mode",LMODES,lp.mode,la)+lunchBlock(li);
    if(lp.mode==="cook"&&lr){
      h+='<div class="row sb" style="align-items:flex-end"><div><div class="lab">Inizia alle</div><div class="big-time sm">'+startTime(lr,state.lunchTime)+'</div></div><label class="f" style="width:130px">Pranzo alle<input type="time" value="'+esc(state.lunchTime)+'" data-chg="ltime"></label></div><button class="btn p big" data-act="cook" data-rid="'+lr.id+'" data-k="l">Cucina ora</button><button class="btn sm" data-act="lmark">Segna come fatto</button>'}
    else if(lp.mode==="out"||lp.mode==="delivery")h+='<button class="btn" data-act="logopen" data-kind="'+lp.mode+'">Segna la spesa</button>';
    h+='</section>';
    h+='<section class="card stack"><div class="mini">'+tile("bf","sm")+'<div class="t"><span class="lab">Colazione di oggi</span><b>'+esc(bfName(bb))+'</b></div></div>'+bfHtml(li)+'</section>'}
  if(wd<=3){
    h+='<section class="card"><h2>Prossime cene</h2><ul class="list">';
    for(var j=wd+1;j<=4;j++){var dj=w.dinners[j],rj=recipe(dj.rid);
      h+='<li><button type="button" class="rowbtn" data-act="day" data-v="'+j+'">'+slotTile(dj)+'<span class="g"><span class="muted small">'+DAYS[j]+'</span><span class="nm">'+(dj.mode!=="cook"?'<span class="muted">Fuori o delivery</span>':rj?esc(rj.name):'<span class="muted">Da scegliere</span>')+'</span></span>'+(rj&&dj.mode==="cook"?'<span class="pill">'+rj.t+' min</span>':"")+'</button></li>'}
    h+='</ul></section>'}
  return h}

''')

# ---------- Settimana: un riquadro per giorno ----------
between('function viewWeek(){', 'function viewShop(){', r'''function viewWeek(){
  var w=state.week,out=0,meat=0,cost=0,h="",cap=weeklyCap();
  w.dinners.forEach(function(d){if(d.mode!=="cook")out++;else{var r=recipe(d.rid);if(r){cost+=rcost(r);if(isMP(r))meat++}}});
  h+='<section class="card stack"><div class="row sb"><span class="lab">Cene ≈ '+eur(cost)+' su '+eur(cap)+'</span><span class="pill'+(out>2?" warn":"")+'">Fuori '+out+' / 2</span></div><div class="bar mint"><i style="width:'+Math.min(100,cap?cost/cap*100:0)+'%"></i></div>'+
    '<div class="row"><span class="pill tk">Carne o pesce '+meat+'</span><span class="pill">Cene ≈ '+eur(cost)+'</span></div>'+(out>2?'<p class="small" style="margin:0;color:var(--warn)">Hai segnato più di 2 cene fuori.</p>':'')+
    '<div class="row"><button class="btn p" data-act="gen">Proponi menù</button><button class="btn" data-act="clear">Svuota</button></div>'+
    '<div class="row"><button class="btn sm" data-act="lgen">Proponi i pranzi da cucinare</button><button class="btn sm" data-act="bfroll">Proponi colazioni diverse</button></div>'+
    '<details class="small"><summary class="muted" style="cursor:pointer;min-height:36px">Come funzionano pranzi e colazioni</summary><p class="hint">Come per la cena: per ogni giorno puoi cucinare un piatto, andare fuori, ordinare o scrivere tu cosa mangi. Gli ingredienti dei piatti finiscono nella lista della spesa.</p><p class="hint" style="margin:0">Scegli una colazione diversa per ogni giorno, saltala o scrivi la tua. "Proponi" cambia solo quelle che non hai scelto tu.</p></details></section>';
  for(var k=0;k<=5;k++){
    var dt=addDays(parseIso(w.start),k),hd=k<=4?w.dinners[k]:null,hr=hd?recipe(hd.rid):null;
    h+='<section class="card stack wd"><div class="row sb"><div class="dname">'+dlabel(dt)+'</div>'+(hd?slotTile(hd):"")+'</div>';
    if(hd){var a='data-i="'+k+'"';
      h+='<div class="slot"><div class="row sb"><span class="lab">Cena</span>'+seg("mode",[["cook","Cucino"],["out","Fuori"],["delivery","Delivery"]],hd.mode,a)+'</div>';
      if(hd.mode==="cook"){
        h+='<div>'+(hr?'<button class="link" data-act="pick" '+a+'>'+esc(hr.name)+'</button><div class="row" style="margin-top:6px"><span class="pill">'+hr.t+' min</span><span class="pill">≈ '+eur(rcost(hr))+'</span>'+(isMP(hr)?'<span class="pill tk">'+(hr.tags.indexOf("pesce")>-1?"Pesce":"Carne")+'</span>':"")+'</div>':'<button class="btn" data-act="pick" '+a+'>Scegli un piatto</button>')+'</div>';
        h+='<div class="row sb">'+seg("energy",[["n","Normale"],["s","Corta"],["z","Zero voglia"]],hd.energy,a)+'<button class="btn sm" data-act="swap" '+a+'>Cambia</button></div>';
      }else h+='<p class="muted small" style="margin:0">Non cucini: nessun ingrediente in lista.</p>';
      h+='</div>'}
    if(k>=1){var j=k-1;
      h+='<div class="slot"><div class="row sb"><span class="lab">Pranzo</span>'+seg("mode",LMODES,w.lunchPlan[j].mode,'data-i="'+j+'" data-k="l"')+'</div>'+lunchBlock(j)+'</div>';
      h+='<div class="slot"><label class="f"><span class="lab">Colazione</span>'+bfHtml(j)+'</label></div>'}
    h+='</section>'}
  return h}

''')

# ---------- Spesa: linguette domenica / mercoledì ----------
a = s.index('function viewShop(){')
b = s.index("  var pr=priceRows()", a)
s = s[:a] + r'''function viewShop(){
  var w=state.week,L=buildList(),B=state.budget,h="",wd=new Date().getDay();
  var useB=Math.min(L.total,B.buoni),own=Math.max(0,L.total-B.buoni),m=monthOwn(),left=Math.max(0,B.own-m);
  if(shopTrip==null)shopTrip=(wd>=3&&wd<=5)?2:1;
  h+='<section class="ticket stack"><div class="row sb"><div><div class="lab" style="color:inherit">Stima della settimana</div><div class="big-time">'+eur(L.total)+'</div></div><span class="pill">buoni '+eur(B.buoni)+'</span></div>'+
    '<div><div class="row sb small"><span>Pagati con i buoni</span><span class="mono">'+eur(useB)+'</span></div><div class="bar"><i style="width:'+Math.min(100,B.buoni?useB/B.buoni*100:0)+'%"></i></div></div>'+
    '<div class="row sb small"><span>Da pagare di tasca tua</span><span class="mono"><b>'+eur(own)+'</b></span></div>'+
    '<p class="hint" style="margin:0;color:inherit">Prezzi stimati: correggili nel listino qui sotto con quelli dei tuoi negozi.</p></section>';
  h+=seg("trip",[[1,"Domenica · grande"],[2,"Mercoledì · fresca"]],shopTrip).replace('class="seg"','class="seg wide"');
  L.trips.forEach(function(T){
    if(T.t!==shopTrip)return;
    var title=T.t===1?"Spesa grande · domenica":"Spesa fresca · mercoledì",nck=T.items.filter(function(o){return w.checked[o.key]}).length;
    h+='<section class="card stack"><div class="row sb"><h2 style="margin:0">'+title+'</h2><span class="pill">'+eur(T.sub)+'</span></div>';
    if(!T.items.length){h+='<p class="muted small" style="margin:0">Niente da comprare in questo giro.</p>'}
    else{
      h+='<div><div class="row sb"><span class="lab">'+nck+' di '+T.items.length+' presi</span></div><div class="bar mint"><i style="width:'+(nck/T.items.length*100)+'%"></i></div></div>';
      AORDER.forEach(function(a){
        var its=T.items.filter(function(o){return o.a===a});if(!its.length)return;
        h+='<div><div class="ais">'+(a==="X"?"Colazione e altro":AISLES[a])+'</div><ul class="list">';
        its.forEach(function(o){
          var ck=!!w.checked[o.key];
          h+='<li><label class="tgl'+(ck?" done":"")+' g"><input type="checkbox" data-chg="chk" data-k="'+esc(o.key)+'"'+(ck?" checked":"")+'><span class="nm">'+esc(cap1(o.n))+(o.q?' <span class="muted mono small">'+esc(fmtQ(o.q,o.u))+'</span>':"")+'</span></label><span class="mono small muted">'+eur(o.p)+'</span>'+(o.extra?'<button class="btn sm g" data-act="rmextra" data-id="'+o.extra+'" aria-label="Togli '+esc(o.n)+'">Togli</button>':"")+'</li>'});
        h+='</ul></div>'})}
    h+='</section>'});
''' + s[b:]

# ---------- Ricette: griglia ----------
between('function recipeCard(r){', 'function filtered(){', r'''function recipeCard(r){
  var b=bad(r),st=avgStar(r.id);
  return'<button type="button" class="rc" data-act="recipe" data-rid="'+r.id+'"><span class="art t-'+(BASEART[r.base]||BASEART.altro)[0]+'">'+art(r.base)+'</span><span class="b"><b>'+esc(r.name)+'</b><span class="row" style="gap:5px">'+(r.custom?'<span class="pill tk">Tua</span>':"")+(b?'<span class="pill warn">Evitata</span>':"")+(st?'<span class="pill tk">★ '+st.avg.toFixed(1).replace(".",",")+'</span>':"")+'</span><span class="meta">'+r.t+' min · '+eur(rcost(r))+'</span></span></button>'}
''')
between('function viewRecipes(){', 'function allIngs(){', r'''function viewRecipes(){
  return'<section class="stack"><div class="row sb"><span class="muted small">'+BASE_N+' ricette di base e '+state.custom.length+' tue, tutte per 2 persone.</span><button class="btn p sm" data-act="newrecipe">+ Nuova ricetta</button></div><input type="search" id="rq" class="search" placeholder="Cerca un piatto o un ingrediente" value="'+esc(rq)+'" data-inp="rq">'+
    '<div class="chiprow">'+seg("fil",[["tutte","Tutte"],["veloci","Veloci"],["veg","Vegetariane"],["mp","Carne e pesce"],["stagione","Di stagione"]],fil).replace('class="seg"','class="seg chips-seg"')+'</div>'+
    '<div class="rgrid" id="rl">'+recipeList()+'</div></section>'}
function recipeList(){var f=filtered();return f.length?f.map(recipeCard).join(""):'<p class="empty">Nessuna ricetta trovata.</p>'}

''')

# ---------- Tu: Gusti e budget, Livello e ricordi ----------
between('function renderTabs(){', 'function renderAll(){', r'''function renderTabs(){
  $("#tabs").innerHTML=TABS.map(function(t){return'<button type="button" data-act="tab" data-v="'+t[0]+'"'+(t[0]===tab?' aria-current="page"':"")+'><svg viewBox="0 0 24 24" aria-hidden="true">'+ICONS[t[0]]+'</svg>'+t[1]+'</button>'}).join("")}
function viewTu(){return seg("tusec",[["gusti","Gusti e budget"],["livello","Livello e ricordi"]],tuSec).replace('class="seg"','class="seg wide"')+(tuSec==="gusti"?viewTaste():viewLevel())}
function hchips(){var s=stats(),B=state.budget,left=Math.max(0,B.own-monthOwn());
  return'<button type="button" class="pill tk" data-act="tab" data-v="livello">Lv '+s.lvl+'</button><button type="button" class="pill mint" data-act="tab" data-v="livello">serie '+s.cur+'</button><button type="button" class="pill own" data-act="tab" data-v="spesa">'+Math.round(left)+' €</button>'}
function renderMain(){
  var now=new Date();
  $("#dateline").textContent=DAYS[now.getDay()]+" "+now.getDate()+" "+MONTHS[now.getMonth()];
  $("#ttl").textContent=({oggi:"Oggi",settimana:"La settimana",spesa:"La spesa",ricette:"Ricette",tu:"Tu"})[tab];
  $("#hchips").innerHTML=hchips();
  $("#main").innerHTML=({oggi:viewToday,settimana:viewWeek,spesa:viewShop,ricette:viewRecipes,tu:viewTu})[tab]();
  renderTabs();setSync(sync)}
''')

# ---------- Modalità cucina ----------
between('function renderCM(keepAsk){', 'setInterval(function(){', r'''function doseHtml(x,r){
  var t=esc(x),used={};
  r.ings.forEach(function(g){var w=g.n.split(" ")[0].toLowerCase();if(w.length<4||used[w])return;
    var re=new RegExp("(^|[^a-zà-ù])("+w.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+"[a-zà-ù]*)","i");
    if(re.test(t)){used[w]=1;var q=fmtQ(g.q,g.u);t=t.replace(re,function(m,p,word){return p+'<mark>'+word+(q?' <small>'+esc(q)+'</small>':"")+'</mark>'})}});
  return t}
function ringPct(t,tot){return tot?Math.round(tleft(t)/tot*1000)/10:0}
function renderCM(keepAsk){
  var r=recipe(cm.rid),n=r.steps.length,s=r.steps[cm.i],el=$("#ov"),h="",ask=!!cm.ask;if(!keepAsk)cm.ask=false;
  document.body.classList.add("lock");
  var tm=null;if(s.m){tm=cm.t[cm.i]||(cm.t[cm.i]={left:s.m*60,end:null,done:false})}
  var runs=Object.keys(cm.t).filter(function(k){var t=cm.t[k];return Number(k)!==cm.i&&(t.end||t.done||t.left<r.steps[k].m*60)}).map(function(k){var t=cm.t[k],lab="Passo "+(Number(k)+1);
    return t.done?'<button type="button" class="tb done" data-act="cmgo" data-v="'+k+'"><small>'+lab+'</small><b>Scaduto</b></button>':'<button type="button" class="tb'+(t.end?"":" pz")+'" data-act="cmgo" data-v="'+k+'"><small>'+lab+(t.end?"":" · in pausa")+'</small><b data-tm="'+k+'">'+mmss(tleft(t))+'</b></button>'}).join("");
  h='<div class="cm"><div class="in">'+(runs?'<div class="tbar" role="status" aria-label="Altri timer">'+runs+'</div>':"")+'<div class="row sb"><div><div class="lab">Passo '+(cm.i+1)+' di '+n+'</div><h3>'+esc(r.name)+'</h3></div><button class="btn sm'+(ask?" p":"")+'" data-act="cmexit">'+(ask?"Ferma i timer ed esci":"Esci")+'</button></div>'+
   '<div class="prog">'+r.steps.map(function(x,k){return'<i class="'+(k<=cm.i?"on":"")+'"></i>'}).join("")+'</div>'+
   '<p class="stepx" style="margin:8px 0">'+doseHtml(s.x,r)+'</p>';
  if(tm){var done=tm.done;
    h+='<div class="timer'+(done?" done":"")+'"><div class="tring" data-ring="'+cm.i+'" style="--p:'+ringPct(tm,s.m*60)+'%"><i class="big-time" data-tm="'+cm.i+'">'+mmss(tleft(tm))+'</i></div><div class="stack" style="flex:1">'+(done?'<b style="color:var(--warn)">Tempo scaduto</b>':"")+'<button class="btn p" data-act="cmtimer">'+(tm.end?"Pausa":"Avvia timer")+'</button><button class="btn" data-act="cmreset">Da capo</button></div></div>'}
  if(cm.ing)h+='<div class="card">'+ingrHtml(r)+'</div>';
  if(cm.all)h+='<div class="card"><ol class="steps">'+r.steps.map(function(x,k){return'<li><button type="button" class="rowbtn'+(k===cm.i?" on":"")+'" data-act="cmgo" data-v="'+k+'"><span class="pill">'+(k+1)+'</span><span class="g">'+esc(x.x)+'</span></button></li>'}).join("")+'</ol></div>';
  h+='<div style="flex:1"></div><div class="row"><button class="btn" data-act="cming">'+(cm.ing?"Nascondi ingredienti":"Ingredienti")+'</button><button class="btn" data-act="cmall">'+(cm.all?"Nascondi i passi":"Tutti i passi")+'</button></div><div class="row" style="flex-wrap:nowrap"><button class="btn big" style="flex:1" data-act="cmprev"'+(cm.i===0?" disabled":"")+'>Indietro</button>'+(cm.i<n-1?'<button class="btn p big" style="flex:2" data-act="cmnext">Avanti</button>':'<button class="btn p big" style="flex:2" data-act="cmdone">Finito, buon appetito</button>')+'</div></div></div>';
  el.innerHTML=h}
''')
rep("""      else document.querySelectorAll('[data-tm="'+k+'"]').forEach(function(e){e.textContent=mmss(l)})}});""",
    """      else{document.querySelectorAll('[data-tm="'+k+'"]').forEach(function(e){e.textContent=mmss(l)});var rr=recipe(cm.rid),rg=document.querySelector('[data-ring="'+k+'"]');if(rg&&rr)rg.style.setProperty("--p",ringPct(t,rr.steps[k].m*60)+"%")}}});""")

# ---------- eventi e avvio ----------
rep('case"tab":wipeAsk=false;tab=v;try{location.hash=v}catch(x){}renderMain();window.scrollTo(0,0);break;',
    'case"tab":wipeAsk=false;goHash(v);if(tab==="oggi")selDay=null;try{location.hash=tab==="tu"?tuSec:v}catch(x){}renderMain();window.scrollTo(0,0);break;\n'
    '    case"tusec":wipeAsk=false;tuSec=v;try{location.hash=v}catch(x){}renderMain();break;\n'
    '    case"day":selDay=Number(v);renderMain();window.scrollTo(0,0);break;\n'
    '    case"trip":shopTrip=Number(v);renderMain();break;\n'
    '    case"cmall":cm.all=!cm.all;renderCM();break;')
rep('case"cmgo":cm.i=Number(v);renderCM();break;', 'case"cmgo":cm.i=Number(v);cm.all=false;renderCM();break;')
rep('if(tab==="livello")renderMain()', 'if(tab==="tu")renderMain()')
rep('if(["oggi","settimana","spesa","ricette","gusti","livello"].indexOf(h)>-1&&h!==tab){tab=h;renderMain()}',
    'if(HASHES.indexOf(h)>-1&&!(h===tab||tab==="tu"&&h===tuSec)){goHash(h);renderMain()}')
rep('if(["oggi","settimana","spesa","ricette","gusti","livello"].indexOf(h0)>-1)tab=h0;', 'if(HASHES.indexOf(h0)>-1)goHash(h0);')
open(p, 'w', encoding='utf8').write(s)
print("ok")
