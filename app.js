import{FB}from"./firebase-config.js";
import{BASE}from"./menu-data.js";
import{initializeApp}from"https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import{getAuth,onAuthStateChanged,signInWithEmailAndPassword,createUserWithEmailAndPassword,signOut}from"https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import{getFirestore,doc,getDoc,setDoc,updateDoc,deleteDoc,collection,onSnapshot,writeBatch,query,orderBy,limit}from"https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
const $=id=>document.getElementById(id),rp=n=>"Rp "+Number(n).toLocaleString("id-ID"),pad=n=>String(n).padStart(2,"0");
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const tm=t=>{const d=new Date(t);return pad(d.getHours())+":"+pad(d.getMinutes())},dt=t=>{const d=new Date(t);return pad(d.getDate())+"/"+pad(d.getMonth()+1)+"/"+d.getFullYear()};
const im=s=>/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/.test(s||"")?s:"";
function say(m){const d=document.createElement("div");d.className="modal";d.innerHTML='<div class="card" style="max-width:320px;text-align:center"><p></p><button>OK</button></div>';d.querySelector("p").textContent=m;d.querySelector("button").onclick=()=>d.remove();document.body.appendChild(d)}
const msg=e=>({"auth/email-already-in-use":"Username sudah dipakai.","auth/invalid-credential":"Username atau password salah.","auth/wrong-password":"Username atau password salah.","auth/user-not-found":"Username atau password salah.","permission-denied":"Tidak punya izin (cek Firestore Rules / hak akses)."}[e.code]||e.code||e.message);
const em=u=>u.trim().toLowerCase()+"@thegreens.app";
let logs=[],hl=new Set(),fresh=new Set(),ac=null,me=null,orders=[],custom=[],users=[],MENU=BASE,cart={},notes={},cat="Makanan",CS=[],rm="d",eid=null,pend=null,pimg="",unsubs=[],setup=false,setting=false,lastTxt="",lastName="",pendU=null;
const mk=()=>{const ov={};custom.forEach(m=>{if(m.bid!==undefined)ov[m.bid]=m});MENU=BASE.filter(b=>!(ov[b.id]&&ov[b.id].del)).map(b=>ov[b.id]?{id:b.id,c:ov[b.id].c,n:ov[b.id].n,p:ov[b.id].p,d:ov[b.id].d,img:ov[b.id].img}:b).concat(custom.filter(m=>m.bid===undefined))},fm=i=>MENU.find(x=>String(x.id)===String(i));
const isBase=id=>BASE.some(b=>b.id===id);
let app,auth,db,ref;
const P=()=>({o:me&&(me.role==="admin"||me.canOrder),k:me&&(me.role==="admin"||me.canCashier),a:me&&me.role==="admin"});
function view(v){["cfg","login","home","order","cashier","admin"].forEach(x=>$(x).classList.toggle("hide",x!==v));$("homeB").classList.toggle("hide",!me||v==="home");$("outB").classList.toggle("hide",!me);$("who").textContent=me?me.username+(me.role==="admin"?" (admin)":""):"";if(v==="home")home();if(v==="cashier"){hl=new Set(fresh);fresh.clear();badge();list();report();mlist()}if(v==="admin"){ulist();lk()}}
function home(){const p=P();$("home").innerHTML=`<div class="hero"><h2>THE GREENS</h2><p class="note">Halo, ${esc(me.username)} 🌿</p></div>`+(p.o?`<button class="tile" data-a="go" data-i="order"><span>🍽️</span>Pesan Makanan &amp; Minuman<small>Pilih menu dan pesan berdasarkan nomor meja</small></button>`:"")+(p.k?`<button class="tile" data-a="go" data-i="cashier"><span>🧾</span>Kasir<small>Pesanan, struk, laporan, kelola menu${fresh.size?` · <b style="color:var(--g)">${fresh.size} pesanan baru</b>`:""}</small></button>`:"")+(p.a?`<button class="tile" data-a="go" data-i="admin"><span>🛡️</span>Administrator<small>Atur pengguna dan hak akses</small></button>`:"")+(!p.o&&!p.k&&!p.a?'<p class="note">Akun Anda belum memiliki hak akses. Hubungi administrator.</p>':"")}
/* ---------- LOG AKTIVITAS ---------- */
async function log(a,d=""){try{await setDoc(ref("logs",Date.now().toString(36)+Math.random().toString(36).slice(2,6)),{ts:Date.now(),uid:me.uid,user:me.username,action:a,detail:String(d).slice(0,200)})}catch(e){}}
const ts2=t=>dt(t)+" "+tm(t)+":"+pad(new Date(t).getSeconds());
function llist(){
 const cur=$("fu").value,d=$("fd").value,names=[...new Set([...users.map(u=>u.username),...logs.map(l=>l.user)])].sort();
 $("fu").innerHTML='<option value="">Semua pengguna</option>'+names.map(n=>`<option ${n===cur?"selected":""}>${esc(n)}</option>`).join("");
 const rows=logs.filter(l=>(!cur||l.user===cur)&&(!d||new Date(l.ts).toDateString()===new Date(d+"T00:00").toDateString()));llist.rows=rows;
 $("lg").innerHTML=`<p class="note">${rows.length} aktivitas (maksimal 500 terbaru)</p><div class="sc"><table><tr><th>Waktu</th><th>Pengguna</th><th>Aktivitas</th><th>Detail</th></tr>${rows.map(l=>`<tr><td>${ts2(l.ts)}</td><td>${esc(l.user)}</td><td>${esc(l.action)}</td><td>${esc(l.detail)}</td></tr>`).join("")||'<tr><td colspan=4 class="note">Belum ada aktivitas.</td></tr>'}</table></div>`}
/* ---------- NOTIFIKASI ---------- */
function beep(){try{ac=ac||new AudioContext();ac.resume();[880,1175,880].forEach((f,i)=>{const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+i*.2;o.frequency.value=f;o.connect(g);g.connect(ac.destination);g.gain.setValueAtTime(.25,t);g.gain.exponentialRampToValueAtTime(.001,t+.25);o.start(t);o.stop(t+.26)})}catch(e){}}
function toast(m){const d=document.createElement("div");d.className="toast";d.textContent="🔔 "+m;d.onclick=()=>{d.remove();view("cashier");ctab(1)};document.body.appendChild(d);setTimeout(()=>d.remove(),10000)}
function badge(){const n=fresh.size;document.title=(n?"("+n+") ":"")+"THE GREENS VEGETARIAN";$("t1").textContent="Pesanan"+(n?" ("+n+" baru)":"");if(!$("home").classList.contains("hide"))home()}
function notify(o){const m="Pesanan baru Meja "+o.table+" · "+rp(o.total);beep();toast(m);try{if("Notification"in window&&Notification.permission==="granted")new Notification("THE GREENS",{body:m})}catch(e){}
 if(!$("cashier").classList.contains("hide")){hl.add(o.id);list()}else{fresh.add(o.id);badge()}}
document.addEventListener("click",()=>{try{ac=ac||new AudioContext();ac.resume()}catch(e){}});
/* ---------- AUTH ---------- */
async function enter(u){
 const s=await getDoc(ref("users",u.uid));
 if(!s.exists()||!s.data().active){await signOut(auth);$("le").textContent="Akun tidak aktif atau belum terdaftar.";return view("login")}
 me={uid:u.uid,...s.data()};log("Login / buka aplikasi");const er=e=>say(msg(e)),p=P();
 unsubs.push(onSnapshot(collection(db,"menu"),s=>{custom=s.docs.map(d=>d.data());mk();buildMenu();mlist()},er));
 if(p.o||p.k){let first=true;unsubs.push(onSnapshot(collection(db,"orders"),s=>{orders=s.docs.map(d=>d.data());if(!first&&p.k)s.docChanges().forEach(c=>{if(c.type==="added"&&c.doc.data().src==="pelanggan")notify(c.doc.data())});first=false;if(!$("cashier").classList.contains("hide")){list();report()}},er))}
 if(p.a)unsubs.push(onSnapshot(query(collection(db,"logs"),orderBy("ts","desc"),limit(500)),s=>{logs=s.docs.map(d=>d.data());if(!$("a2").classList.contains("hide"))llist()},er));
 if(p.a)unsubs.push(onSnapshot(collection(db,"users"),s=>{users=s.docs.map(d=>({id:d.id,...d.data()}));if(!$("admin").classList.contains("hide"))ulist()},er));
 view("home")}
async function init(){
 if(FB.apiKey.startsWith("ISI")){view("cfg");return}
 app=initializeApp(FB);auth=getAuth(app);db=getFirestore(app);ref=(c,i)=>doc(db,c,i);
 try{setup=!(await getDoc(ref("meta","setup"))).exists()}catch(e){setup=false}
 if(setup){$("lt").textContent="Pengaturan awal: buat akun Administrator pertama";$("lb").textContent="Buat Administrator"}
 onAuthStateChanged(auth,u=>{if(setting)return;if(u)enter(u);else{unsubs.forEach(f=>f());unsubs=[];me=null;view("login")}});
 $("mi").onchange=e=>pick(e.target.files[0]);$("rdate").onchange=$("rmon").onchange=report;
 const t=new Date();$("rdate").value=t.getFullYear()+"-"+pad(t.getMonth()+1)+"-"+pad(t.getDate());$("rmon").value=$("rdate").value.slice(0,7);buildMenu()}
async function login(){
 const u=$("lu").value.trim().toLowerCase(),p=$("lp").value;$("le").textContent="";
 if(!/^[a-z0-9._-]{3,}$/.test(u)||p.length<6){$("le").textContent="Username min. 3 karakter dan password min. 6 karakter.";return}
 try{if(setup){setting=true;const c=await createUserWithEmailAndPassword(auth,em(u),p);const b=writeBatch(db);
   b.set(ref("users",c.user.uid),{username:u,role:"admin",canOrder:true,canCashier:true,active:true});b.set(ref("meta","setup"),{by:c.user.uid});await b.commit();setting=false;setup=false;enter(c.user)}
  else await signInWithEmailAndPassword(auth,em(u),p)}catch(e){setting=false;$("le").textContent=msg(e)}}
async function uadd(){
 const u=$("nu").value.trim().toLowerCase(),p=$("np").value;
 if(!/^[a-z0-9._-]{3,}$/.test(u))return say("Username min. 3 karakter (huruf kecil, angka, . _ -).");if(p.length<6)return say("Password minimal 6 karakter.");
 try{const sa=getAuth(initializeApp(FB,"sec"+Date.now()));const c=await createUserWithEmailAndPassword(sa,em(u),p);
  await setDoc(ref("users",c.user.uid),{username:u,role:"user",canOrder:$("no").checked,canCashier:$("nk").checked,active:true});await signOut(sa);log("Buat pengguna",u+" · Pesan:"+($("no").checked?"ya":"tidak")+" · Kasir:"+($("nk").checked?"ya":"tidak"));$("nu").value=$("np").value="";say("Pengguna "+u+" dibuat.")}catch(e){say(msg(e))}}
function lk(){const b=new URL("pelanggan.html",location.href).href,n=$("lkn").value;const u=b+(n?"?meja="+encodeURIComponent(n):"");$("lk").value=u;$("lko").href=u}
function ulist(){$("ul").innerHTML=users.sort((a,b)=>a.username.localeCompare(b.username)).map(u=>{const s=u.id===me.uid;return`<div class="card" style="margin-bottom:8px"><div class="row"><b>${esc(u.username)} ${u.role==="admin"?'<span class="tag">admin</span>':""}</b>${s?"":`<button class="r" data-a="udel" data-i="${esc(u.id)}">${pendU===u.id?"Yakin hapus?":"Hapus"}</button>`}</div>
 <div class="row" style="justify-content:flex-start;gap:16px;margin-top:6px"><label><input type="checkbox" data-u="${esc(u.id)}" data-f="canOrder" ${u.canOrder?"checked":""} ${s?"disabled":""}> Pesan</label><label><input type="checkbox" data-u="${esc(u.id)}" data-f="canCashier" ${u.canCashier?"checked":""} ${s?"disabled":""}> Kasir</label><label><input type="checkbox" data-u="${esc(u.id)}" data-f="active" ${u.active?"checked":""} ${s?"disabled":""}> Aktif</label></div></div>`}).join("")}
/* ---------- PESAN ---------- */
function buildMenu(){
 CS=[...new Set(MENU.map(m=>m.c))];if(!CS.includes(cat))cat=CS[0];
 $("cats").innerHTML=CS.map((c,i)=>`<button class="${c===cat?"on":""}" data-a="cat" data-i="${i}">${esc(c)}</button>`).join("");
 $("menu").innerHTML=MENU.filter(m=>m.c===cat).map(m=>`<div class="card item">${im(m.img)?`<img class="ph" src="${im(m.img)}" alt="${esc(m.n)}" loading="lazy">`:`<div class="em">${({Makanan:"🥗",Camilan:"🥟",Minuman:"🥤"})[m.c]||"🌱"}</div>`}<b>${esc(m.n)}</b><small>${esc(m.d)}</small><b style="color:var(--g)">${rp(m.p)}</b>
 <div class="q"><button class="o" data-a="chg" data-i="${esc(m.id)}" data-d="-1">−</button><span id="q${esc(m.id)}">${cart[m.id]||0}</span><button data-a="chg" data-i="${esc(m.id)}" data-d="1">+</button></div>
 <div class="nt ${cart[m.id]?"":"hide"}" id="n${esc(m.id)}"><input data-n="${esc(m.id)}" maxlength="80" placeholder="Catatan, cth: tanpa pedas" value="${esc(notes[m.id]||"")}"><div class="chips">${(m.c==="Minuman"?["Kurangi gula","Tanpa es","Es dipisah"]:["Tanpa pedas","Tanpa bawang","Tanpa sambal","Pedas sedang"]).map(t=>`<button type="button" class="o" data-a="chip" data-i="${esc(m.id)}" data-d="${t}">${t}</button>`).join("")}</div></div></div>`).join("");cartUI()}
function chg(id,d){cart[id]=Math.max(0,(cart[id]||0)+d);if(!cart[id])delete cart[id];const e=$("q"+id);if(e)e.textContent=cart[id]||0;const n=$("n"+id);if(n)n.classList.toggle("hide",!cart[id]);if(!cart[id])delete notes[id];cartUI()}
function cartUI(){let t=0;const ids=Object.keys(cart).filter(i=>fm(i));$("cartList").textContent=ids.length?ids.map(i=>{const m=fm(i);t+=m.p*cart[i];return cart[i]+"× "+m.n+(notes[i]?" ("+notes[i]+")":"")}).join(", "):"Keranjang kosong";$("cartTot").textContent=rp(t)}
async function submit(){
 const tb=parseInt($("tbl").value);if(!tb||tb<1)return say("Masukkan nomor meja terlebih dahulu.");
 const items=Object.keys(cart).filter(i=>fm(i)).map(i=>({n:fm(i).n,q:cart[i],p:fm(i).p,note:(notes[i]||"").trim().slice(0,80)}));if(!items.length)return say("Pilih minimal satu menu.");
 const o={id:Date.now().toString(36)+Math.random().toString(36).slice(2,5),table:tb,items,total:items.reduce((s,x)=>s+x.q*x.p,0),ts:Date.now(),paid:false,by:me.username};
 try{await setDoc(ref("orders",o.id),o);log("Buat pesanan (staf)","Meja "+tb+" · "+rp(o.total));cart={};notes={};buildMenu();say("Pesanan meja "+tb+" terkirim! Total "+rp(o.total)+". Terima kasih 🌿")}catch(e){say("Gagal mengirim: "+msg(e))}}
/* ---------- KASIR ---------- */
function ctab(n){[1,2,3].forEach(k=>{$("c"+k).classList.toggle("hide",n!==k);$("t"+k).classList.toggle("on",n===k)})}
function list(){const a=[...orders].sort((x,y)=>y.ts-x.ts);
 $("c1").innerHTML=("Notification"in window&&Notification.permission==="default"?'<button class="o" data-a="notif" style="margin-bottom:10px">🔔 Aktifkan notifikasi browser</button>':"")+(a.length?a.map(o=>`<div class="card" style="margin-bottom:10px;${hl.has(o.id)?"border-color:var(--g);box-shadow:var(--glow)":""}"><div class="row"><b>${hl.has(o.id)?'<span class="tag">BARU</span> ':""}Meja ${o.table} · ${tm(o.ts)}</b><span class="tag ${o.paid?"":"p"}">${o.paid?"Lunas":"Belum bayar"}</span></div><div class="note">${dt(o.ts)}${o.src==="pelanggan"?" · 📱 Pelanggan":o.by?" · "+esc(o.by):""}</div>${o.note?`<div class="note">📝 ${esc(o.note)}</div>`:""}<div style="margin:6px 0">${o.items.map(i=>i.q+"× "+esc(i.n)+(i.note?" ("+esc(i.note)+")":"")).join("<br>")}</div><b>${rp(o.total)}</b>
 <div class="row" style="justify-content:flex-start;margin-top:8px"><button data-a="receipt" data-i="${esc(o.id)}">🧾 Struk</button>${o.paid?"":`<button class="o" data-a="pay" data-i="${esc(o.id)}">Tandai Lunas</button>`}<button class="r" data-a="del" data-i="${esc(o.id)}">Hapus</button></div></div>`).join(""):'<p class="note">Belum ada pesanan.</p>')}
async function pay(id){try{await updateDoc(ref("orders",id),{paid:true});const o=orders.find(x=>x.id===id)||{};log("Tandai lunas","Meja "+o.table+" · "+rp(o.total||0))}catch(e){say(msg(e))}}
async function del(id){if(pend!=="o"+id){pend="o"+id;setTimeout(()=>pend=null,3000);return say("Tekan Hapus sekali lagi dalam 3 detik untuk konfirmasi.")}pend=null;const o=orders.find(x=>x.id===id)||{};try{await deleteDoc(ref("orders",id));log("Hapus pesanan","Meja "+o.table+" · "+rp(o.total||0))}catch(e){say(msg(e))}}
function rmode(m){rm=m;$("rd").classList.toggle("on",m==="d");$("rm").classList.toggle("on",m==="m");$("rdate").classList.toggle("hide",m!=="d");$("rmon").classList.toggle("hide",m!=="m");report()}
function report(){
 const v=rm==="d"?$("rdate").value:$("rmon").value;if(!v)return;
 const f=orders.filter(o=>{const d=new Date(o.ts);return d.getFullYear()+"-"+pad(d.getMonth()+1)+(rm==="d"?"-"+pad(d.getDate()):"")===v}).sort((a,b)=>a.ts-b.ts);
 const tot=f.reduce((s,o)=>s+o.total,0),agg={};f.forEach(o=>o.items.forEach(i=>{agg[i.n]=agg[i.n]||{q:0,s:0};agg[i.n].q+=i.q;agg[i.n].s+=i.q*i.p}));
 const rows=Object.entries(agg).sort((a,b)=>b[1].q-a[1].q),qty=rows.reduce((s,r)=>s+r[1].q,0);
 $("rep").innerHTML=`<div class="sum"><div>Pendapatan<b>${rp(tot)}</b></div><div>Pesanan<b>${f.length}</b></div><div>Porsi Terjual<b>${qty}</b></div></div>
 <h3>Menu Terjual</h3><div class="sc"><table><tr><th>Menu</th><th>Qty</th><th>Subtotal</th></tr>${rows.map(r=>`<tr><td>${esc(r[0])}</td><td>${r[1].q}</td><td>${rp(r[1].s)}</td></tr>`).join("")||'<tr><td colspan=3 class="note">Tidak ada data.</td></tr>'}</table></div>
 <h3>Rincian Transaksi</h3><div class="sc"><table><tr><th>${rm==="m"?"Tanggal/Jam":"Jam"}</th><th>Meja</th><th>Pesanan</th><th>Total</th></tr>${f.map(o=>`<tr><td>${rm==="m"?dt(o.ts)+" ":""}${tm(o.ts)}</td><td>${o.table}</td><td>${o.items.map(i=>i.q+"× "+esc(i.n)+(i.note?" ("+esc(i.note)+")":"")).join(", ")}</td><td>${rp(o.total)}</td></tr>`).join("")||'<tr><td colspan=4 class="note">Tidak ada data.</td></tr>'}</table></div>
 <div style="margin-top:10px"><button class="o" data-a="dlrep">Unduh laporan (.csv)</button></div>`;
 report.f=f;report.v=v}
function dlf(name,text,type){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click()}
function dlrep(){const f=report.f||[];dlf("laporan-"+report.v+".csv","\ufeffTanggal,Jam,Meja,Menu,Total\n"+f.map(o=>[dt(o.ts),tm(o.ts),o.table,'"'+o.items.map(i=>i.q+"x "+i.n+(i.note?" ("+i.note+")":"")).join("; ").replace(/"/g,'""')+'"',o.total].join(",")).join("\n"),"text/csv")}
function receipt(id){
 const o=orders.find(x=>x.id===id);if(!o)return;
 $("rcpt").innerHTML=`<div style="text-align:center"><b>THE GREENS VEGETARIAN</b><br>Struk Pesanan</div><hr><div class="l"><span>Meja</span><b>${o.table}</b></div><div class="l"><span>Tanggal</span><span>${dt(o.ts)}</span></div><div class="l"><span>Jam</span><span>${tm(o.ts)}</span></div><div class="l"><span>No.</span><span>${esc(o.id.toUpperCase())}</span></div><hr>
 ${o.items.map(i=>`<div>${esc(i.n)}</div>${i.note?`<div>&nbsp;&nbsp;* ${esc(i.note)}</div>`:""}<div class="l"><span>${i.q} x ${rp(i.p)}</span><span>${rp(i.q*i.p)}</span></div>`).join("")}<hr><div class="l"><b>TOTAL</b><b>${rp(o.total)}</b></div><div class="l"><span>Status</span><span>${o.paid?"LUNAS":"BELUM BAYAR"}</span></div><hr><div style="text-align:center">Terima kasih 🌿<br>Selamat menikmati</div>`;
 const w=32,L=(a,b)=>a+" ".repeat(Math.max(1,w-a.length-b.length))+b;
 lastTxt=["THE GREENS VEGETARIAN","Struk Pesanan","-".repeat(w),L("Meja",String(o.table)),L("Tanggal",dt(o.ts)),L("Jam",tm(o.ts)),"-".repeat(w),...o.items.map(i=>i.n+(i.note?"\n  * "+i.note:"")+"\n"+L(i.q+" x "+rp(i.p),rp(i.q*i.p))),"-".repeat(w),L("TOTAL",rp(o.total)),L("Status",o.paid?"LUNAS":"BELUM BAYAR"),"","Terima kasih"].join("\n");
 lastName="struk-meja"+o.table+"-"+tm(o.ts).replace(":","");$("modal").classList.remove("hide")}
/* ---------- KELOLA MENU ---------- */
function pick(f){if(!f)return;const r=new FileReader();r.onload=()=>{const i=new Image();i.onload=()=>{const s=Math.min(1,520/Math.max(i.width,i.height)),c=document.createElement("canvas");c.width=Math.round(i.width*s);c.height=Math.round(i.height*s);const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,c.width,c.height);x.drawImage(i,0,0,c.width,c.height);pimg=c.toDataURL("image/jpeg",.72);prev()};i.onerror=()=>say("File gambar tidak dapat dibaca.");i.src=r.result};r.readAsDataURL(f)}
function prev(){$("mv").src=pimg||"";$("mv").classList.toggle("hide",!pimg);$("mx").classList.toggle("hide",!pimg)}
function noImg(){pimg="";$("mi").value="";prev()}
async function wr(d){try{await setDoc(ref("menu",d.id),d)}catch(e){say("Gagal menyimpan: "+msg(e))}}
async function addMenu(){
 const n=$("mn").value.trim(),c=$("mc").value.trim()||"Makanan",p=parseInt($("mp").value),d=$("md").value.trim()||"-";
 if(!n||!(p>0))return say("Isi nama menu dan harga yang valid.");const ed=eid!==null;
 await wr(ed?(isBase(eid)?{id:"b"+eid,bid:eid,c,n,p,d,img:pimg}:{id:eid,c,n,p,d,img:pimg}):{id:"c"+Date.now().toString(36),c,n,p,d,img:pimg});
 log(ed?"Edit menu":"Tambah menu",n+" · "+rp(p));cancelEdit();cat=c;say("Menu \""+n+"\" berhasil "+(ed?"diperbarui.":"ditambahkan."))}
function editMenu(id){const m=fm(id);if(!m)return;eid=m.id;$("mn").value=m.n;$("mc").value=m.c;$("mp").value=m.p;$("md").value=m.d==="-"?"":m.d;pimg=im(m.img);$("mi").value="";prev();$("ft").textContent="Edit Menu: "+m.n;$("fb").textContent="Simpan Perubahan";$("fc").classList.remove("hide");$("mn").scrollIntoView({block:"center"})}
function cancelEdit(){eid=null;noImg();["mn","mc","mp","md"].forEach(k=>$(k).value="");$("ft").textContent="Tambah Menu Baru";$("fb").textContent="+ Tambah Menu";$("fc").classList.add("hide")}
async function delMenu(id){const m=fm(id);if(!m)return;if(pend!=="m"+id){pend="m"+id;return mlist()}pend=null;delete cart[id];if(eid===m.id)cancelEdit();
 try{if(isBase(m.id))await setDoc(ref("menu","b"+m.id),{id:"b"+m.id,bid:m.id,c:m.c,n:m.n,p:m.p,d:m.d,del:true});else await deleteDoc(ref("menu",m.id));log("Hapus menu",m.n)}catch(e){say(msg(e))}}
async function restore(){try{for(const o of custom.filter(x=>x.bid!==undefined))await deleteDoc(ref("menu",o.id))}catch(e){say(msg(e))}}
function mlist(){$("cl").innerHTML=[...new Set(MENU.map(m=>m.c))].map(c=>`<option value="${esc(c)}">`).join("");
 $("ml").innerHTML=[...MENU].sort((a,b)=>a.c.localeCompare(b.c)).map(m=>`<div class="card row" style="margin-bottom:8px"><div class="row" style="justify-content:flex-start">${im(m.img)?`<img class="thumb" src="${im(m.img)}" alt="">`:""}<div><b>${esc(m.n)}</b><br><small class="note">${esc(m.c)} · ${rp(m.p)}</small></div></div><div class="row"><button class="o" data-a="editMenu" data-i="${esc(m.id)}">Edit</button><button class="r" data-a="delMenu" data-i="${esc(m.id)}">${pend==="m"+m.id?"Yakin hapus?":"Hapus"}</button></div></div>`).join("")+(custom.some(x=>x.bid!==undefined)?'<button class="o" data-a="restore">Pulihkan menu bawaan yang diubah/dihapus</button>':"")}
/* ---------- EVENTS ---------- */
document.addEventListener("keydown",e=>{if(e.target.id==="lkn"&&e.key==="Enter")A.lkgen()});
document.addEventListener("input",e=>{const id=e.target.dataset.n;if(id!==undefined){notes[id]=e.target.value;cartUI()}});
const A={atab:i=>{$("a1").classList.toggle("hide",i!=="1");$("a2").classList.toggle("hide",i!=="2");$("at1").classList.toggle("on",i==="1");$("at2").classList.toggle("on",i==="2");if(i==="2")llist()},dll:()=>dlf("log-aktivitas.csv","\ufeffWaktu,Pengguna,Aktivitas,Detail\n"+(llist.rows||[]).map(l=>[ts2(l.ts),l.user,'"'+String(l.action).replace(/"/g,'""')+'"','"'+String(l.detail||"").replace(/"/g,'""')+'"'].join(",")).join("\n"),"text/csv"),chip:(i,d)=>{const c=(notes[i]||"").split(", ").filter(Boolean);if(!c.includes(d))c.push(d);notes[i]=c.join(", ").slice(0,80);const inp=document.querySelector(`input[data-n="${CSS.escape(i)}"]`);if(inp)inp.value=notes[i];cartUI()},lkgen:()=>{lk();$("lk").select()},lkcopy:()=>{const v=$("lk").value;navigator.clipboard?.writeText(v).then(()=>say("Tautan disalin: "+v),()=>say("Tekan dan tahan kolom tautan untuk menyalin."))},notif:()=>{Notification.requestPermission().then(()=>{beep();list()})},go:i=>view(i),out:async()=>{await log("Logout");signOut(auth)},login,cat:i=>{cat=CS[i];buildMenu()},chg:(i,d)=>chg(i,+d),submit,ctab:i=>ctab(+i),rmode,pay,del,receipt,dlrep,dlr:()=>dlf(lastName+".txt",lastTxt,"text/plain"),print:()=>window.print(),closeM:()=>$("modal").classList.add("hide"),
 addMenu,editMenu,cancelEdit,delMenu,restore,noImg,uadd,udel:async id=>{if(pendU!==id){pendU=id;return ulist()}pendU=null;const un=(users.find(x=>x.id===id)||{}).username;try{await deleteDoc(ref("users",id));log("Hapus pengguna",un)}catch(e){say(msg(e))}}};
document.addEventListener("click",e=>{const b=e.target.closest("[data-a]");if(b)A[b.dataset.a]?.(b.dataset.i,b.dataset.d)});
document.addEventListener("change",async e=>{const t=e.target;if(t.id==="fu"||t.id==="fd")llist();if(t.dataset.u){try{await updateDoc(ref("users",t.dataset.u),{[t.dataset.f]:t.checked});log("Ubah akses",((users.find(x=>x.id===t.dataset.u)||{}).username)+" · "+t.dataset.f+" → "+(t.checked?"ya":"tidak"))}catch(x){say(msg(x));t.checked=!t.checked}}});
$("lp").addEventListener("keydown",e=>{if(e.key==="Enter")login()});
init();
