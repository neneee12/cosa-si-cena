const { chromium } = require(process.env.PW); const path=require('path');
const dir=path.resolve(process.argv[2]);
const html=(s,pad)=>`<html><head><style>@font-face{font-family:V;src:url(fonts/vt323.woff2)}
html,body{margin:0;width:${s}px;height:${s}px;background:#08110b;overflow:hidden}
.c{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-family:V;font-size:${s*0.62*pad}px;line-height:1;color:#5fc487;letter-spacing:-.02em}
.c span{color:#689a7b;margin-right:.08em}
.s{position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(255,255,255,.035) 0 1px,transparent 1px ${Math.max(3,s/60)}px)}
.b{position:absolute;inset:${s*0.09*pad+s*(1-pad)/2}px;border:${Math.max(2,s/90)}px solid #1f3d2a}</style></head>
<body><div class="b"></div><div class="c"><span>$</span>_</div><div class="s"></div></body></html>`;
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
 for(const [name,s,pad] of [['apple-touch-icon.png',180,1],['icon-192.png',192,1],['icon-512.png',512,1],['icon-maskable-512.png',512,0.78]]){
  const p=await b.newPage({viewport:{width:s,height:s}});require("fs").writeFileSync(dir+"/_icon.html",html(s,pad));await p.goto("file://"+dir+"/_icon.html");await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(200);
  await p.screenshot({path:dir+'/icons/'+name});await p.close()}
 await b.close()})();
