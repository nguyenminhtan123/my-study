// The cover for the guide video: the phone alone among petals, no words. node cover.mjs <frame.jpg> <out.jpg>
import {createRequire} from "node:module";import fs from "node:fs";
const {chromium}=createRequire(import.meta.url)("playwright");const [from,to]=process.argv.slice(2);
const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920}});const j=fs.readFileSync(from).toString("base64");
const pet=Array.from({length:16},(_,i)=>`<i style="left:${(i*211+40)%1060}px;top:${(i*317+60)%1880}px;transform:rotate(${i*50}deg) scale(${.7+(i%4)*.3})"></i>`).join("");
// the phone sits at 208,438 in the video; higher here, whole within the 3:4 the profile grid shows
await p.setContent(`<style>body{margin:0;width:1080px;height:1920px;overflow:hidden;background:radial-gradient(circle at 50% 24%,#ffecc9 0,#ffc894 46%,#ff9670 100%)}i{position:absolute;width:34px;height:42px;border-radius:70% 30% 62% 38%;background:linear-gradient(140deg,#ffb1a4,#f4677a);opacity:.8}div{position:absolute;left:208px;top:264px;width:664px;height:1392px;border-radius:92px;background:url(data:image/jpeg;base64,${j}) -208px -438px;box-shadow:0 40px 90px rgba(140,50,20,.45)}</style>${pet}<div></div>`);
await p.waitForTimeout(400);await p.screenshot({path:to,type:"jpeg",quality:94});await b.close();
