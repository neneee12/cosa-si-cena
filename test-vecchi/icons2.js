const { chromium } = require(process.env.PW); const fs=require('fs'),path=require('path');const dir=path.resolve(process.argv[2]);
const html=(s,pad)=>`<html><body style="margin:0;width:${s}px;height:${s}px;background:#231e33;display:grid;place-items:center;overflow:hidden">
<div style="width:${s*0.62*pad}px;height:${s*0.62*pad}px;border-radius:30%;background:#2a4743;display:grid;place-items:center;box-shadow:0 ${s*0.02}px 0 rgba(8,5,16,.45)">
<svg viewBox="0 0 32 32" style="width:68%;height:68%;stroke:#74d3bd;fill:none" stroke-width="2.4" stroke-linecap="round"><path d="M4 15h24a12 10 0 0 1-24 0z"/><path d="M12 5c-2 2 2 3 0 6M18 5c-2 2 2 3 0 6" stroke="#f2cd76"/></svg></div></body></html>`;
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
 for(const [n,s,pad] of [['apple-touch-icon.png',180,1],['icon-192.png',192,1],['icon-512.png',512,1],['icon-maskable-512.png',512,0.8]]){
  const p=await b.newPage({viewport:{width:s,height:s}});await p.setContent(html(s,pad));await p.screenshot({path:dir+'/icons/'+n});await p.close()}
 await b.close()})();
