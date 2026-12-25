/* ---------- large backup: stored ZIP built from Blobs (no base64, attachments are not loaded as a whole) ---------- */
const PART=40*1048576;
async function crcBlob(b) {
  let c=~0;
  for(let o=0;o<b.size;o+=1048576) {
    const u=new Uint8Array(await b.slice(o,o+1048576).arrayBuffer());
    for(let i=0;i<u.length;i++)c=crcT[(c^u[i])&255]^(c>>>8)
  }
  return (~c)>>>0
}
async function blobZip(ents) {
  const te=new TextEncoder(),out=[],cd=[];
  let off=0,n=0;
  const rec=(len,f) => {
    const v=new DataView(new ArrayBuffer(len));
    f(v);
    return v
  };
  for(const [name,b] of ents) {
    const nm=te.encode(name),c=await crcBlob(b);
    const h=rec(30,v => {
      v.setUint32(0,0x04034b50,true);
      v.setUint16(4,20,true);
      v.setUint16(6,0x800,true);
      v.setUint16(12,0x21,true);
      v.setUint32(14,c,true);
      v.setUint32(18,b.size,true);
      v.setUint32(22,b.size,true);
      v.setUint16(26,nm.length,true)
    });
    cd.push(rec(46,v => {
      v.setUint32(0,0x02014b50,true);
      v.setUint16(4,20,true);
      v.setUint16(6,20,true);
      v.setUint16(8,0x800,true);
      v.setUint16(14,0x21,true);
      v.setUint32(16,c,true);
      v.setUint32(20,b.size,true);
      v.setUint32(24,b.size,true);
      v.setUint16(28,nm.length,true);
      v.setUint32(42,off,true)
    }),nm);
    out.push(h,nm,b);
    off+=30+nm.length+b.size;
    n++;
    if(off>0xF0000000) throw new Error('too big')
  }
  const size=cd.reduce((a,x) => a+x.byteLength,0);
  return new Blob([...out,...cd,rec(22,v => {
    v.setUint32(0,0x06054b50,true);
    v.setUint16(8,n,true);
    v.setUint16(10,n,true);
    v.setUint32(12,size,true);
    v.setUint32(16,off,true)
  })],{ type: 'application/zip' })
}
async function readZip(f) {
  const view=async (a,b) => new DataView(await f.slice(a,b).arrayBuffer()),
    tail=await view(Math.max(0,f.size-65558),f.size);
  let e=tail.byteLength-22;
  while(e>=0&&tail.getUint32(e,true)!==0x06054b50) e--;
  if(e<0) throw new Error('zip');
  const n=tail.getUint16(e+10,true),
    size=tail.getUint32(e+12,true),
    start=tail.getUint32(e+16,true),
    cd=await view(start,start+size),
    td=new TextDecoder(),
    m=new Map();
  for(let p=0,i=0;i<n;i++) {
    if(cd.getUint16(p+10,true)!==0) throw new Error('compressed');
    const crc=cd.getUint32(p+16,true),
      len=cd.getUint32(p+20,true),
      nl=cd.getUint16(p+28,true),
      lo=cd.getUint32(p+42,true),
      name=td.decode(new Uint8Array(cd.buffer,p+46,nl));
    const lh=await view(lo,lo+30),at=lo+30+lh.getUint16(26,true)+lh.getUint16(28,true);
    m.set(name,{ crc,len,get: type => f.slice(at,at+len,type) });
    p+=46+nl+cd.getUint16(p+30,true)+cd.getUint16(p+32,true)
  }
  return m
}
/* returns [{name,blob}]; one part unless limit is exceeded */
async function buildBackup(withAtts,limit=PART,base) {
  const atts=[],seen=new Set();
  let missing=0;
  await ensureText();
  if(withAtts)
    for(const d of S.docs) for(const a of d.atts||[]) {
      if(seen.has(a.id)) continue;
      seen.add(a.id);
      const b=await idb('get',a.id);
      if(b) atts.push([a.id,b]); else missing++
    }
  const state=new Blob([JSON.stringify({ app: 'qavanin',v: 2,S })]),groups=[[]];
  let used=state.size;
  for(const x of atts) {
    if(used&&used+x[1].size>limit) {
      groups.push([]);
      used=0
    }
    groups[groups.length-1].push(x);
    used+=x[1].size
  }
  const id=Date.now().toString(36),day=new Date().toISOString().slice(0,10),out=[];
  for(let i=0;i<groups.length;i++) {
    toast('آماده‌سازی بخش '+fa(i+1)+' از '+fa(groups.length));
    const man={
      app: 'qavanin',
      format: 'zip1',
      id,
      part: i+1,
      total: groups.length,
      atts: withAtts,
      missing,
      files: groups[i].map(([k,b]) => ({ id: k,type: b.type,size: b.size }))
    };
    const ents=[['manifest.json',new Blob([JSON.stringify(man)])]];
    if(!i) ents.push(['state.json',state]);
    for(const [k,b] of groups[i]) ents.push(['files/'+k,b]);
    out.push({
      name: (base||'qavanin-backup-'+day)+(groups.length>1? '-part'+(i+1)+'of'+groups.length:'')+'.zip',
      blob: await blobZip(ents),
      missing
    })
  }
  return out
}
function dlBlob(p) {
  const u=URL.createObjectURL(p.blob),l=document.createElement('a');
  l.href=u;
  l.download=p.name;
  document.body.appendChild(l);
  l.click();
  l.remove();
  setTimeout(() => URL.revokeObjectURL(u),120000)
}
function backupDone(miss) {
  markBackup();
  render();
  toast(miss? 'پشتیبان ساخته شد؛ '+fa(miss)+' پیوست پیدا نشد':'فایل پشتیبان ساخته شد')
}
function partsBox(parts) {
  const o=document.createElement('div'),left=new Set(parts.map((p,i) => i));
  o.id='partsbox';
  o.dir='rtl';
  o.style.cssText='position:fixed;inset:0;z-index:99999;background:var(--bg,#fff);color:var(--tx,#111);overflow:auto;padding:24px;text-align:center;line-height:2';
  o.innerHTML='<p>پشتیبان چند بخش است. همه را یکی‌یکی دریافت کنید و کنار هم نگه دارید.</p>';
  const btn=(t,fn) => {
    const b=document.createElement('button');
    b.className='b s';
    b.style.margin='6px';
    b.textContent=t;
    b.onclick=() => fn(b);
    o.appendChild(b)
  };
  parts.forEach((p,i) => btn('دریافت بخش '+fa(i+1),b => {
    dlBlob(p);
    b.textContent+=' ✓';
    left.delete(i);
    if(!left.size) backupDone(p.missing)
  }));
  btn('بستن',() => o.remove());
  document.body.appendChild(o)
}
async function writeTo(handle,blob) {
  const w=await handle.createWritable();
  try {
    await w.write(blob);
    await w.close()
  } catch(e) {
    try { await w.abort() } catch(x) { }
    throw e
  }
}
async function saveBackup(withAtts) {
  try {
    if(window.showSaveFilePicker) {
      const h=await showSaveFilePicker({
        suggestedName: 'qavanin-backup-'+new Date().toISOString().slice(0,10)+'.zip',
        types: [{ accept: { 'application/zip': ['.zip'] } }]
      }),
        [p]=await buildBackup(withAtts,Infinity);
      await writeTo(h,p.blob);
      return backupDone(p.missing)
    }
    const parts=await buildBackup(withAtts);
    if(parts.length>1) return partsBox(parts);
    dlBlob(parts[0]);
    backupDone(parts[0].missing)
  }
  catch(e) { if(!(e&&e.name==='AbortError')) toast('ساخت فایل پشتیبان ناموفق بود (حافظه یا فضای خالی)') }
}
/* a fixed file on the device that automatic backup overwrites (only where the browser supports it) */
async function pickAutoFile() {
  try {
    const h=await showSaveFilePicker({ suggestedName: 'qavanin-auto.zip',types: [{ accept: { 'application/zip': ['.zip'] } }] });
    const [p]=await buildBackup(true,Infinity);
    await writeTo(h,p.blob);
    await idb('put','__bkfile',h);
    backupDone(p.missing)
  } catch(e) { if(!(e&&e.name==='AbortError')) toast('انتخاب فایل ناموفق بود') }
}
async function autoToDevice() {
  if(!(S.lc>(S.lbt||0))) return;
  try {
    const h=window.showSaveFilePicker&&await idb('get','__bkfile');
    if(h) {
      if(await h.queryPermission({ mode: 'readwrite' })!=='granted')
        return toast('پشتیبان خودکار: در صفحه‌ی پشتیبان دوباره فایل ثابت را انتخاب کنید');
      const [p]=await buildBackup(true,Infinity);
      await writeTo(h,p.blob);
      return markBackup()
    }
    const parts=await buildBackup(true,PART,'qavanin-auto');
    if(parts.length>1) return toast('پشتیبان بزرگ است؛ از صفحه‌ی پشتیبان دستی دریافت کنید');
    dlBlob(parts[0]);
    toast('دانلود پشتیبان خودکار شروع شد؛ پوشه‌ی Downloads را بررسی کنید')
  }
  catch(e) { toast('پشتیبان خودکار روی دستگاه ناموفق بود') }
}
async function restoreAny(list) {
  const fs=[...list];
  if(!fs.length) return;
  try {
    const sig=new Uint8Array(await fs[0].slice(0,2).arrayBuffer());
    if(!(sig[0]===80&&sig[1]===75)) return restore(fs[0]);
    const parts=[];
    for(const f of fs) {
      const z=await readZip(f),man=JSON.parse(await z.get('manifest.json').get().text());
      if(man.app!=='qavanin') throw 0;
      parts.push({ z,man })
    }
    const { id,total }=parts[0].man;
    if(parts.some(p => p.man.id!==id)) return toast('بخش‌ها از یک پشتیبان نیستند');
    if(new Set(parts.map(p => p.man.part)).size!==total)
      return toast('همه‌ی '+fa(total)+' بخش را با هم انتخاب کنید');
    const st=parts.find(p => p.z.has('state.json')),
      j=JSON.parse(await st.z.get('state.json').get().text());
    if(!j.S) throw 0;
    const blobs=[];
    let n=0;
    for(const p of parts) for(const m of p.man.files) {
      const e=p.z.get('files/'+m.id);
      if(!idOk(m.id)||!e) throw 0;
      const b=e.get(String(m.type||''));
      if(await crcBlob(b)!==e.crc) throw 0;
      blobs.push([m.id,b]);
      toast('بررسی پیوست '+fa(++n))
    }
    await chooseRestore(cleanState(j),blobs,+j.S.lc||+j.S.lbt||0)
  }
  catch(e) { toast('فایل پشتیبان معتبر یا کامل نیست') }
}
buildBackup=holdText(buildBackup);
