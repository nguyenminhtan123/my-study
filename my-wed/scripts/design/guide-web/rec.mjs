// The "make your own card" video (t33) for TikTok: the real website inside a phone, recorded frame by frame on a
// virtual clock, with captions, taps and zooms (stage.html). Everything is served from web/dist and a pretend
// database, so no real card is made. Needs a build of web/ with VITE_SUPABASE_URL=https://mock.supabase.co.
//   ./make.sh <outDir>     all scenes, then the video
//   node rec.mjs <scene,...> [N]     frames into ./fr of the current folder; with N only every Nth, for a quick look
import {createRequire} from "node:module";import fs from "node:fs";import path from "node:path";import {fileURLToPath} from "node:url";
const {chromium}=createRequire(import.meta.url)("playwright");
const {CLOCK}=await import("../vclock.mjs");
const HERE=path.dirname(fileURLToPath(import.meta.url));const R=path.resolve(HERE,"../../../.."),D=R+"/web/dist",O="https://thiepcuoinhatee.vercel.app";
const mime={".js":"text/javascript",".css":"text/css",".html":"text/html",".jpg":"image/jpeg",".jpeg":"image/jpeg",".png":"image/png",".webp":"image/webp",".svg":"image/svg+xml",".woff2":"font/woff2",".mp3":"audio/mpeg"};
const FPS=30;const which=process.argv[2],still=process.argv[3]; // still: only every Nth frame, for a look
const GUEST="Gia đình cô Lan";
const cap=(t,html,gap)=>({t,html,gap});
const step=(n,title,sub)=>`<span class="no">Bước ${n}</span><h1>${title}</h1>${sub?`<p>${sub}</p>`:""}`;
// the couple's card as saved (what the mock database answers)
const pic=(k,r)=>({key:k,label:"Ảnh cưới",ratio:r,src:`${O}/__p/${k}.jpg`});
const saved={groom:"Minh Khôi",bride:"Bảo Ngọc",weddingISO:"2027-05-16T11:00:00+07:00",calendarDates:"20270516T040000Z/20270516T080000Z",rsvpDeadline:"09.05",venueName:"Nhà hàng Hoa Sen, sảnh A",venueAddress:" ",venueQuery:"",
families:{groom:["Ông Nguyễn Văn An","Bà Trần Thị Bình"],bride:["Ông Lê Văn Hòa","Bà Phạm Thị Mai"]},timeline:[{time:"10:30",label:"ĐÓN KHÁCH"},{time:"11:00",label:"LỄ CƯỚI"},{time:"11:30",label:"KHAI TIỆC"},{time:"12:30",label:"TIỆC NHẠC"}],
photos:{cover:pic("cover","4/5"),destiny:pic("destiny","1/1"),couple:pic("album1","4/5")},album:[pic("album1","4/5"),pic("album2","4/5"),pic("album3","1/1"),pic("album4","4/5")],gifts:{groom:{bank:"",account:"",owner:"",qr:""},bride:{bank:"",account:"",owner:"",qr:""}},music:"ngay-dau-tien",dressColors:["#d0708c","#6b80c0","#fffdf9","#2f4637"],eventTitle:""};
const br=await chromium.launch({args:["--lang=vi"],env:{...process.env,LANGUAGE:"vi",LANG:"vi_VN.UTF-8"}});
const ctx=await br.newContext({viewport:{width:1080,height:1920},locale:"vi-VN",permissions:["clipboard-read","clipboard-write"]});
await ctx.addInitScript(CLOCK);
// the site keeps programs off the pages that make cards; this recording is of the local copy
await ctx.addInitScript(()=>Object.defineProperty(navigator,"webdriver",{get:()=>false}));
let row=null,gate=false,tokens=0;const stored={};
const file=(r,f)=>fs.existsSync(f)?r.fulfill({body:fs.readFileSync(f),contentType:mime[path.extname(f)]||"application/octet-stream"}):r.fulfill({status:404,body:""});
await ctx.route("**/*",async r=>{const u=new URL(r.request().url());const p=decodeURIComponent(u.pathname);
 if(u.origin==O){if(p=="/__stage")return file(r,HERE+"/stage.html");if(p.startsWith("/__m/"))return file(r,"m"+p.slice(4));if(p.startsWith("/__p/"))return file(r,p.slice(5));if(p.startsWith("/__f/"))return file(r,R+"/web/node_modules/@fontsource/be-vietnam-pro/files"+p.slice(4));if(p.startsWith("/__s/"))return file(r,R+"/my-wed/src/static/t33"+p.slice(4));
  let f=/^\/(t|slide)\//.test(p)?D+"/card.html":D+p;if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,"index.html");return file(r,f)}
 if(u.host=="mock.supabase.co"){const h={"access-control-allow-origin":"*","access-control-allow-headers":"*","access-control-allow-methods":"*"};if(r.request().method()=="OPTIONS")return r.fulfill({status:204,headers:h});
  const fn=p.split("/").pop();if(p.includes("/object/public/free/"))return r.fulfill({body:stored[fn],contentType:"image/jpeg",headers:h});if(p.includes("/storage/"))return p.includes("meadow")?r.abort():(async()=>{while(gate&&tokens<1)await sleep(10);tokens--;stored[fn]=r.request().postDataBuffer();return r.fulfill({json:{},headers:h})})();const b=r.request().postDataJSON();
  if(fn=="free_create"||fn=="free_save"){row=b.p_data;return r.fulfill({json:[],headers:h})}
  if(fn=="free_upload")return r.fulfill({json:[b.p_code+"/"+Math.random().toString(36).slice(2)+".jpg"],headers:h});
  if(fn=="free_manage")return r.fulfill({json:{template_id:"t33",data:row,expires_at:"2027-06-15T00:00:00Z",rsvps:[]},headers:h});
  if(fn=="free_get")return r.fulfill({json:{template_id:"t33",data:saved},headers:h});return r.fulfill({json:null,headers:h})}
 return r.abort()});
const p=await ctx.newPage();p.on("pageerror",e=>console.log("ERR",e.message));
await p.goto(O+"/__stage");await p.evaluate(()=>document.fonts.load('800 60px V',"Đồng ạ").then(()=>document.fonts.load('600 40px V',"Đồng ạ")));
const S=(fn,a)=>p.evaluate(fn,a);const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const warm=async(ms,real=1)=>{for(let i=0;i<ms/33;i++){await S(()=>S.tick(33.34));if(real)await sleep(12)}};
const until=async(fn,a)=>{for(let i=0;i<400;i++){if(await S(fn,a))return;await S(()=>S.tick(5));await sleep(15)}throw new Error("until "+fn)};
const open=async(url,full,q)=>{await S(([u,f])=>{S.layout(f);document.querySelector("#f").src=u},[url,full]);await sleep(500);await until(q=>{try{return !!S.el(q)}catch{return false}},q);await S(()=>S.doc().fonts.ready.then(()=>0));
 await S(()=>{const s=S.doc().createElement("style");s.textContent="::-webkit-scrollbar{display:none}.t33-address,.gl-music,.t33-hint{visibility:hidden!important}input[placeholder^='12 Lê']{color:transparent!important}input[placeholder^='12 Lê']::placeholder{color:transparent!important}";S.doc().head.append(s)});};
const eager=()=>S(async()=>{const im=[...S.doc().images];im.forEach(i=>i.loading="eager");await Promise.all(im.map(i=>i.complete?0:new Promise(r=>{i.onload=i.onerror=r})));return 0});
const F=l=>`//label[span[text()='${l}']]//*[self::input or self::textarea]`;
const fill=o=>S(o=>{for(const[k,v]of o)S.type(k,v)},o);
const typing=(at,sel,text,per=.075)=>Array.from(text,(_,i)=>[at+i*per,()=>S(([s,t])=>S.type(s,t),[sel,text.slice(0,i+1)])]);
const parents=[[F("Bố mẹ chú rể"),"Ông Nguyễn Văn An\nBà Trần Thị Bình"],[F("Bố mẹ cô dâu"),"Ông Lê Văn Hòa\nBà Phạm Thị Mai"]];
const place=[[F("Tên địa điểm"),"Nhà hàng Hoa Sen, sảnh A"],[F("Địa chỉ"),"x"]];
const zoom=(t,z,q,d)=>S(([t,z,q,d])=>{if(q){const r=S.rect(q);S.zoom(t,z,r.x,r.y,d)}else S.zoom(t,z,196,426,d)},[t,z,q,d]);
const tap=(t,q)=>S(([t,q])=>S.tap(t,q),[t,q]);const click=q=>S(q=>{S.el(q).click()},q);
const scrollEl=(t,q,at,d)=>S(([t,q,at,d])=>S.scrollEl(t,q,at,d),[t,q,at,d]);
const heldOff=()=>until(()=>{const d=S.doc();return d.body.classList.contains("pl-hold")&&d.querySelectorAll("img").length>3});
const release=async()=>{for(let i=0;i<500;i++){if(await S(()=>!S.doc().body.classList.contains("pl-hold")&&!!S.doc().querySelector(".pl-leave")))return;await S(()=>S.tick(25));await sleep(8)}throw new Error("release")};
const USE33="[aria-label='Dùng mẫu Nắng đồng hoa']";
const scenes={
 hook:{dur:4.9,async setup(){await S(()=>S.meadow());await open("/t/khoi-ngoc-abc234?khach="+encodeURIComponent(GUEST),true,".t33-root");await release();await warm(1750,0)},
  caps:[cap(-2,`<h1>Cách tự làm</h1><h1>thiệp cưới online <em>miễn phí</em></h1>`),cap(2.35,`<h1>Làm ngay trên điện thoại</h1><p>Không cần tải app hay đăng nhập</p>`)],
  ev:[]},
 pick:{dur:5.2,async setup(){await open("/",false,USE33);await eager();await warm(300)},
  caps:[cap(0,step(1,"Chọn mẫu","Ví dụ: Nắng đồng hoa"))],
  ev:[[.75,()=>S(()=>S.scrollTo(.75,2600,1.7))],[2.5,()=>scrollEl(2.5,USE33,.62,1)],[3.5,()=>S(q=>{const r=S.rect(q);S.zoom(3.5,1.8,r.x,r.y-70,.7)},USE33)],[4.45,()=>tap(4.45,USE33)]]},
 names:{dur:6.2,async setup(){await open("/?mau=t33",false,"#part-couple");await eager();await warm(200);await S(()=>S.scrollEl(-1,"#part-couple",.12,.001));await S(q=>{const r=S.rect(q);S.zoom(-1,1,r.x,r.y,.01)},F("Tên chú rể"))},
  caps:[cap(0,step(2,"Điền tên hai bạn","Mục để trống dùng dữ liệu mẫu")),cap(3.2,step(2,"Chọn ngày cưới","Ngày âm lịch tự tính"))],
  ev:[[.15,()=>S(q=>{const r=S.rect(q);S.zoom(.15,1.9,r.x,r.y+30,.6)},F("Tên chú rể"))],[1.5,()=>S(q=>{const r=S.rect(q);S.zoom(1.5,1.9,r.x,r.y+30,.4)},F("Tên cô dâu"))],...typing(.8,F("Tên chú rể"),"Minh Khôi"),...typing(1.95,F("Tên cô dâu"),"Bảo Ngọc"),
   [2.7,()=>S(()=>S.zoom(2.7,1,196,426,.6))],[2.75,()=>fill(parents)],[3.0,()=>scrollEl(3.0,"#part-time",.14,.9)],[3.75,()=>S(q=>{S.zoom(3.75,1.7,100,330,.6)},0)],[4.45,()=>tap(4.5,F("Ngày cưới"))],[4.65,()=>fill([[F("Ngày cưới"),"2027-05-16"]])],[5.0,()=>fill([place[0]])]]},
 photos:{dur:5.2,async setup(){await open("/?mau=t33",false,"#part-photos");await eager();await fill([[F("Tên chú rể"),"Minh Khôi"],[F("Tên cô dâu"),"Bảo Ngọc"],...parents,[F("Ngày cưới"),"2027-05-16"],...place]);await warm(200);await S(()=>S.scrollEl(-1,"#part-photos",.06,.001))},
  caps:[cap(0,step(3,"Thêm ảnh cưới","Album tối đa 12 ảnh"))],
  ev:[[.3,()=>S(()=>S.zoom(.3,1.06,196.5,300,.7))],[.75,()=>tap(.75,"#part-photos .photo")],
   ...["cover","destiny"].map((f,i)=>[.95+i*.6,async()=>{await S(([f,i])=>S.files(S.doc().querySelectorAll("#part-photos .photos")[0].querySelectorAll("input")[i],[`/__p/${f}.jpg`]),[f,i]);await until(n=>S.doc().querySelectorAll("#part-photos .photos img").length>=n,i+1)}]),
   [2.0,()=>S(()=>{const e=S.doc().querySelectorAll("#part-photos .photos")[1];S.scrollEl(2,e,.45,.8)})],
   [2.75,()=>tap(2.75,"[aria-label='Thêm ảnh vào album']")],
   ...["album1","album2","album3","album4"].map((f,i)=>[2.95+i*.38,async()=>{await S(f=>S.files("[aria-label='Thêm ảnh vào album']",[`/__p/${f}.jpg`]),f);await until(n=>S.doc().querySelectorAll("#part-photos figure img").length>=n,i+1)}])]},
 make:{dur:5.0,async setup(){await scenes.photos.setup();for(const[i,f]of["cover","destiny"].entries()){await S(([f,i])=>S.files(S.doc().querySelectorAll("#part-photos .photos")[0].querySelectorAll("input")[i],[`/__p/${f}.jpg`]),[f,i]);await until(n=>S.doc().querySelectorAll("#part-photos .photos img").length>=n,i+1)}
   await S(()=>S.files("[aria-label='Thêm ảnh vào album']",["/__p/album1.jpg","/__p/album2.jpg","/__p/album3.jpg","/__p/album4.jpg"]));await until(()=>S.doc().querySelectorAll("#part-photos figure img").length==4);await S(()=>{const e=S.doc().querySelectorAll("#part-photos .photos")[1];S.scrollEl(-1,e,.45,.001)});
   // uploads take a moment each on camera
   gate=true},
  caps:[cap(0,step(4,"Bấm Tạo link thiệp")),cap(2.3,`<h1>Có link gửi khách</h1><p>Gửi rồi vẫn sửa được</p>`)],
  ev:[[.95,()=>tap(.95,"//button[text()='Tạo link thiệp']")],[1.0,async()=>{await click("//button[text()='Tạo link thiệp']");await sleep(200)}],
   ...[1.2,1.4,1.6,1.8,2.0].map((t,i)=>[t,async()=>{tokens++;await sleep(120)}]),
   [2.3,async()=>{gate=false;await until(()=>!!S.doc().querySelector(".linkbox"));await S(()=>{S.scroll=null;S.scroller().scrollTop=0;S.cam={a:{z:1,x:0,y:0},b:{z:1,x:0,y:0},t:0,d:1}})}],[2.7,()=>S(()=>S.zoom(2.7,1.06,196.5,S.rect('.linkbox').y,.7))]]},
 guest:{dur:6.0,async setup(){row={...saved,web:{slots:["cover","destiny"],album:true,autoTimeline:true}};await open("/?sua=khoi-ngoc-k7m2pq#"+"a".repeat(40),false,".manage textarea");await warm(200);await S(()=>S.scrollEl(-1,"textarea",.3,.001))},
  caps:[cap(0,step(5,"Ghi tên khách mời","Mỗi khách một link riêng"))],
  ev:[[.9,()=>S(()=>{const r=S.rect('textarea');S.zoom(.9,1.38,0,r.y,.7)})],[1.5,()=>tap(1.7,"textarea")],...typing(2.0,".manage textarea",GUEST,.085),[3.7,()=>S(()=>{const r=S.rect(".guests button");S.zoom(3.7,1.06,196.5,r.y-50,.6)})],[4.6,()=>tap(4.6,".guests button")],[4.68,()=>click(".guests button")]]},
 open:{dur:7.6,async setup(){await S(()=>S.meadow());await open("/t/khoi-ngoc-k7m2pq?khach="+encodeURIComponent(GUEST),true,".t33-root");await release();await warm(1500,0)},
  caps:[cap(0,`<h1>Khách mở link</h1>`),cap(4.6,`<h1>Thiệp ghi đúng tên khách</h1>`)],
  ev:[[3.3,()=>scrollEl(3.3,".t33-invite-line",.42,1.3)],[4.7,()=>zoom(4.7,1.45,".t33-guest",.7)]]},
 more:{dur:6.6,async setup(){await scenes.open.setup();await warm(4000,0);await S(()=>S.scrollEl(-1,".t33-album-sec",.05,.001));},
  caps:[cap(0,`<h1>Album ảnh cưới</h1>`),cap(2.3,`<h1>Lịch và đếm ngược</h1>`),cap(4.4,`<h1>Khách xác nhận tham dự</h1><p>Bạn xem danh sách trên web</p>`)],
  ev:[[.7,()=>scrollEl(.7,".t33-quote",.75,1.4)],[2.2,()=>scrollEl(2.2,".t33-cal",.05,.9)],[4.3,()=>scrollEl(4.3,".t33-rsvp",.08,.9)],[5.2,()=>zoom(5.2,1.22,".t33-rsvp .t33-card",.7)]]},
 slide:{dur:8.4,async setup(){await open("/slide/khoi-ngoc-k7m2pq",true,".s-start");await warm(300);await S(()=>{const s=S.doc().createElement("style");s.textContent=".s-start,.s-bar{visibility:hidden!important}";S.doc().head.append(s)});await click(".s-start button");await warm(2200,0)},
  caps:[cap(0,`<h1>Có sẵn slide cưới</h1><p>Cùng mẫu với thiệp, có nhạc</p>`),cap(4.4,`<h1>Chiếu ở tiệc cưới</h1><p>Hoặc tải về thành video MP4</p>`)],
  ev:[]},
 end:{dur:3.6,async setup(){await S(()=>S.meadow());await open("/t/khoi-ngoc-k7m2pq?khach="+encodeURIComponent(GUEST),true,".t33-root");await release();await warm(5600,0)},
  caps:[cap(0,`<p>Làm thiệp và slide cưới miễn phí tại</p><h1 style="font-size:60px">thiepcuoinhatee<em>.vercel.app</em></h1>`)],
  ev:[]},
};
const order=Object.keys(scenes);let t0=0;const starts={};for(const k of order){starts[k]=t0;t0+=Math.round(scenes[k].dur*FPS)/FPS}
if(which=="plan"){console.log(JSON.stringify({starts,total:t0}));process.exit()}
for(const k of which.split(",")){const s=scenes[k];gate=false;tokens=0;
 await S(()=>{S.scroll=null;S.taps=[];S.cam={a:{z:1,x:0,y:0},b:{z:1,x:0,y:0},t:-9,d:1}});await s.setup();
 await S(t=>{S.t0=t},starts[k]);await S(c=>{S.caps=c;document.querySelector("#cap").dataset.k="x"},s.caps);
 const dir="fr/"+k;fs.rmSync(dir,{recursive:true,force:true});fs.mkdirSync(dir,{recursive:true});const n=Math.round(s.dur*FPS);const ev=[...s.ev].sort((a,b)=>a[0]-b[0]);const T=Date.now();
 for(let i=0;i<n;i++){const t=i/FPS;while(ev.length&&ev[0][0]<=t+1e-6)await ev.shift()[1]();
  await S(([t,g])=>{S.tick(1000/30);const pe=S.render(t)},[t]);
  if(!still||i%still==0)await p.screenshot({path:`${dir}/${String(i).padStart(4,"0")}.jpg`,type:"jpeg",quality:93})}
 console.log(k,n,"khung",((Date.now()-T)/1000).toFixed(0)+"s")}
await br.close();process.exit();
