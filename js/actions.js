/* ---------- actions ---------- */
const noteBox=k => {
  const dr=(V.dr||{})[k];
  return `<div class="np"><div class="nh"><b class="mu">یادداشت</b>${IB('nmic',k,'mic','صدا به متن')}${IB('catt',k,'clip','پیوست فایل')}<button class="b g nsave ib" data-a="ntsave" data-v="${k}" data-tip="ذخیره" aria-label="ذخیره">${ic('disk')}</button>${IB('ntclose',k,'x','بستن یادداشت')}</div><textarea data-nk="${k}" placeholder="یادداشت خود را بنویسید">${esc(dr!==undefined? dr:(S.notes[k]||''))}</textarea><div data-nl="${k}">${linksHtml(dr!==undefined? dr:S.notes[k])}</div></div>`
};
const dnow=() => find(V.doc);
const setZoom=() => {
  const back=V.page==='doc'? holdCard(V.act||centerCard()):null;
  applyFont();
  save(true);
  if(V.page==='doc') {
    const a=$('#arts');
    if(a) a.style.fontSize=S.zoom+'px';
    const t=document.querySelector('.ttlbig');
    if(t) t.style.fontSize=(18*S.zoom/16)+'px';
    back()
  } else
    render()
};
async function listenFa(onText,fe) {
  const R=window.SpeechRecognition||window.webkitSpeechRecognition,
    tip=() => { try { fe&&fe.focus() } catch(e) { } },
    kb=' می‌توانید از دکمه‌ی میکروفونِ صفحه‌کلید هم استفاده کنید.';
  if(!R) {
    toast('این مرورگر تشخیص گفتار ندارد؛'+kb);
    tip();
    return
  }
  if(!window.isSecureContext) {
    toast('برای میکروفون، برنامه را از نشانی HTTPS یا نسخه‌ی نصب‌شده اجرا کنید.'+kb);
    tip();
    return
  }
  try {
    if(navigator.permissions) {
      const p=await Promise.race([navigator.permissions.query({ name: 'microphone' }),new Promise(r => setTimeout(() => r(null),800))]);
      if(p&&p.state==='denied') {
        toast('مجوز میکروفون رد شده است؛ از تنظیمات اندروید ← برنامه‌ها ← Chrome ← مجوزها، میکروفون را فعال کنید.');
        tip();
        return
      }
    }
  } catch(e) { }
  const r=new R(),sa=matchMedia('(display-mode: standalone)').matches;
  let got=false,audio=false,speech=false,err='',last='';
  r.lang='fa-IR';
  r.continuous=false;
  r.interimResults=true;
  r.maxAlternatives=1;
  r.onaudiostart=() => { audio=true };
  r.onspeechstart=() => {
    speech=true;
    toast('گفتار شنیده شد…')
  };
  r.onresult=e => {
    let fin='',tmp='';
    for(let k=e.resultIndex;k<e.results.length;k++) {
      const x=e.results[k][0]?.transcript||'';
      if(e.results[k].isFinal) fin+=' '+x; else tmp+=' '+x
    }
    fin=fin.trim();
    tmp=tmp.trim();
    if(tmp) last=tmp;
    if(fin) {
      got=true;
      last='';
      onText(fin)
    }
  };
  r.onerror=e => {
    err=e.error||'x';
    const m={
      'not-allowed': 'مجوز میکروفون داده نشده است.',
      'service-not-allowed': 'سرویس تشخیص گفتار در این حالت مجاز نیست'+(sa? ' (نسخه‌ی نصب‌شده)':'')+'.'+kb,
      'network': 'تشخیص گفتار فارسی به اینترنت نیاز دارد.',
      'no-speech': 'صدایی دریافت نشد؛ پس از بیپ، نزدیک‌تر و واضح‌تر صحبت کنید.',
      'audio-capture': 'میکروفون در دسترس نیست (شاید برنامه‌ی دیگری از آن استفاده می‌کند).',
      'language-not-supported': 'زبان فارسی روی تشخیص گفتار این دستگاه پشتیبانی نمی‌شود.'+kb,
      'aborted': 'ضبط گفتار متوقف شد.'
    };
    toast(m[err]||('تشخیص گفتار انجام نشد ('+err+').'+kb));
    tip()
  };
  r.onend=() => {
    if(last&&!got) {
      got=true;
      onText(last);
      return
    }
    if(got||err) return;
    toast(!audio? 'میکروفون شروع به کار نکرد'+(sa? '؛ در نسخه‌ی نصب‌شده گاهی اندروید آن را مسدود می‌کند.':'.')+kb:!speech? 'صدایی شنیده نشد؛ پس از بیپ صحبت کنید و دوباره تلاش کنید.':'گفتار شنیده شد ولی متنی تشخیص داده نشد؛ واضح‌تر بگویید.'+kb);
    tip()
  };
  try {
    r.start();
    toast('بفرمایید، پس از بیپ صحبت کنید…')
  } catch(e) {
    toast('شروع تشخیص گفتار ممکن نشد.'+kb);
    tip()
  }
}
function speakFa(text) {
  const sy=window.speechSynthesis;
  if(!sy||typeof SpeechSynthesisUtterance==='undefined') {
    toast('این مرورگر قابلیت تبدیل متن به گفتار ندارد؛ از Chrome به‌روز استفاده کنید');
    return
  }
  if(sy.speaking||sy.pending) {
    sy.cancel();
    return
  }
  const run=() => {
    const vs=sy.getVoices(),vo=vs.find(x => /^fa/i.test(x.lang))||vs.find(x => /^ar/i.test(x.lang));
    if(!vo)
      toast('صدای فارسی روی دستگاه نصب نیست؛ از تنظیمات Android ← تبدیل متن به گفتار، صدای فارسی را نصب کنید');
    const parts=String(text).replace(/\s+/g,' ').match(/.{1,180}(\s|$)/g)||[];
    sy.cancel();
    parts.forEach(p => {
      const u=new SpeechSynthesisUtterance(p.trim());
      u.lang=vo? vo.lang:'fa-IR';
      if(vo) u.voice=vo;
      u.onerror=e => { if(e.error&&e.error!=='canceled'&&e.error!=='interrupted') toast('خواندن متن انجام نشد: '+e.error) };
      sy.speak(u)
    })
  };
  if(sy.getVoices().length)
    run(); else {
    let d=0;
    const f=() => {
      if(d++) return;
      run()
    };
    sy.onvoiceschanged=f;
    setTimeout(f,700)
  }
}
function closeNotes(keep) {
  document.querySelectorAll('[data-np]').forEach(e => {
    const k=e.dataset.np;
    if(k!==keep&&(e.innerHTML||V.on[k])) {
      const ta=e.querySelector('textarea');
      if(ta&&ta.value.trim()&&ta.value.trim()!==(S.notes[k]||'').trim()) return;
      e.innerHTML='';
      V.on[k]=0
    }
  })
}
function shiftKeys(id,from,dl) {
  moveAtts(find(id)?.atts,i => i>=from? i+dl:i);
  const mv=k => {
    if(!k.startsWith(id+'_')) return k;
    const i=+k.slice(id.length+1);
    return i>=from? id+'_'+(i+dl):k
  };
  for(const o of ['notes','bm','bmcat','fmt']) {
    const n={};
    for(const k of Object.keys(S[o]||{})) n[mv(k)]=S[o][k];
    S[o]=n
  }
  const r={};
  for(const k of Object.keys(S.rel)) r[mv(k)]=(S.rel[k]||[]).map(mv);
  S.rel=r;
  V.on={}
}
function dropKeys(id,i) {
  moveAtts(find(id)?.atts,n => n===i? -1:n);
  const k0=id+'_'+i;
  for(const o of ['notes','bm','bmcat','fmt']) delete (S[o]||{})[k0];
  delete S.rel[k0];
  for(const k of Object.keys(S.rel)) S.rel[k]=S.rel[k].filter(x => x!==k0)
}
const spEl=() => document.getElementById('splash'),
  exitOpen=() => {
    const e=spEl();
    return !!e&&e.classList.contains('exit')&&!e.classList.contains('hide')
  };
function hideSplash() {
  const e=spEl();
  if(!e) return;
  e.classList.add('hide');
  if(V.rewound) {
    V.rewound=false;
    V.leaving=false;
    V.st=[];
    V.page='home';
    V.doc='';
    V.menu=false;
    try {
      render();
      renderMenu()
    } catch(x) { }
  }
  setTimeout(() => { if(e.classList.contains('hide')) e.classList.remove('exit') },480)
}
function showExit() {
  const e=spEl();
  if(!e) return;
  e.classList.add('exit');
  e.classList.remove('hide');
  const im=e.querySelector('img');
  im.style.animation='none';
  void im.offsetWidth;
  im.style.animation='';
  V.rewound=true;
  unwatchBack();
  const n=onGuard()? 1:0;
  if(n>0) {
    V.rewind=true;
    setTimeout(() => { V.rewind=false },800);
    try { history.go(-n) } catch(x) { V.rewind=false }
  }
}
document.addEventListener('click',ev => { if(exitOpen()&&ev.target.closest('#splash')&&!ev.target.closest('#spclose')) hideSplash() });
/* leaving the app: rewind the app's own history entries so the phone's back gesture really leaves instead of returning to the app */
function leaveApp() {
  if(V.leaving) return;
  const d=onGuard()? 1:0;
  V.leaving=true;
  unwatchBack();
  V.rewound=true;
  try { save(true) } catch(e) { }
  if(d>0) {
    V.leaveStep=1;
    try { history.go(-d) } catch(e) {
      V.leaveStep=2;
      finishLeave();
      return
    }
    setTimeout(() => {      
if(V.leaveStep===1) {
        V.leaveStep=2;
        finishLeave()
      }    
},1500)
  } else {
    V.leaveStep=2;
    finishLeave()
  }
}
function finishLeave() {
  try { window.close() } catch(e) { }
  setTimeout(() => { try { history.back() } catch(e) { } },150);
  setTimeout(() => {
    V.leaving=false;
    V.leaveStep=0;
    if(!document.hidden&&!matchMedia('(display-mode: standalone)').matches)
      location.assign('https://www.google.com/')
  },1200)
}
const H={
  appclose() { leaveApp() },
  bkwarn() {
    $('#modal').style.display='none';
    H.bk()
  },
  so(v) {
    V.so=V.so===v? '':v;
    render()
  },
  sohelp(v) {
    const h=SO_HELP[v];
    if(h) askN(h[1],[['متوجه شدم',null,'s']])
  },
  checkupdate() { checkUpdate() },
  sofile() {
    askN(SO_HELP.file[1],[['انصراف',null,'s'],['ادامه',() => window.showSaveFilePicker? H.bkfile():toast('این مرورگر انتخاب فایل ثابت را پشتیبانی نمی‌کند'),'g']])
  },
  clrcache() {
    askN('حافظه‌ی موقت (فونت‌ها و کتابخانه‌های آفلاین) پاک شود؟ مقررات و یادداشت‌های شما حذف نمی‌شوند.',[['راهنما',() => askN(SO_HELP.cache[1],[['متوجه شدم',() => H.clrcache(),'s']]),'s'],['پاک شود',async () => {
      try { await caches.delete('qv-vendor') } catch(e) { }
      toast('حافظه‌ی موقت پاک شد');
      setTimeout(fillStg,300)
    },'r'],['انصراف',null,'s']])
  },
  appclose2() {
    if(matchMedia('(display-mode: standalone)').matches)
      toast('برای بستن کامل، برنامه را از فهرست برنامه‌های اخیر گوشی ببندید'); else
      location.assign('https://www.google.com/')
  },
  mprint() {
    if(!S.mcats.length) {
      toast('هنوز دسته‌بندی‌ای وجود ندارد');
      return
    }
    const all=markItems(),
      row=c => `<label class="pickopt" data-n="${esc(c.name)}" style="display:flex;gap:8px;align-items:center"><input type="checkbox" data-mpc="${c.id}" style="width:auto;margin:0"><span style="flex:1">${esc(c.name)}</span><span class="cnt">${fa(all.filter(x => catsOf(x.k).includes(c.id)).length)}</span></label>`,
      m=$('#modal');
    m.innerHTML=`<div class="card"><b>چاپ و ذخیره‌ی نشانه‌ها</b><div class="sbox" style="margin:6px 0">${ic('search',16)}<input id="mpq" class="srch sm" placeholder="جستجوی دسته‌بندی" autocomplete="off"></div><label class="pickopt" style="display:flex;gap:8px;align-items:center"><input type="checkbox" data-mpall style="width:auto;margin:0"><b style="flex:1">همه دسته‌ها</b></label><div class="picklist">${S.mcats.map(row).join('')}</div><div class="dact"><button class="b g" data-a="mpgo" data-v="pdf">چاپ / PDF</button><button class="b g" data-a="mpgo" data-v="docx">ذخیره Word</button><button class="b s" data-a="mclosepick">بستن</button></div></div>`;
    m.style.display='flex'
  },
  mprintc() {
    const c=S.mcats.find(x => x.id===V.mcat);
    if(!c) return;
    if(!markItems().some(x => catsOf(x.k).includes(c.id))) {
      toast('این دسته‌بندی نشانه‌ای ندارد');
      return
    }
    const m=$('#modal');
    m.innerHTML=`<div class="card"><b>چاپ و ذخیره‌ی «${esc(c.name)}»</b><div class="mu">فقط نشانه‌های همین دسته‌بندی</div><div class="dact"><button class="b g" data-a="mpone" data-v="pdf">چاپ / PDF</button><button class="b g" data-a="mpone" data-v="docx">ذخیره Word</button><button class="b s" data-a="mclosepick">بستن</button></div></div>`;
    m.style.display='flex'
  },
  mpone(v) {
    V.mpids=[V.mcat];
    $('#modal').style.display='none';
    if(v==='docx') H.mpword(); else showPvH(marksHtml(marksData([V.mcat])))
  },
  mpgo(v) {
    const ids=[...document.querySelectorAll('[data-mpc]:checked')].map(x => x.dataset.mpc);
    if(!ids.length) {
      toast('دست‌کم یک دسته‌بندی را انتخاب کنید');
      return
    }
    V.mpids=ids;
    $('#modal').style.display='none';
    if(v==='docx') H.mpword(); else showPvH(marksHtml(marksData(ids)))
  },
  async mpword() {
    try { await deliverFile(marksDocx(marksData(V.mpids||[]))) } catch(e) { toast('ساخت فایل Word ناموفق بود') }
  },
  aedit(v) {
    askN('تغییرات شما بلافاصله در متن مقرره ذخیره می شود، آیا ادامه می دهید؟',[['ادامه',() => H.aestart(v),'g'],['انصراف',null,'s']])
  },
  aestart(v) {
    const d=dnow(),a=d&&artAt(d,idxOf(v)),el=document.querySelector('.art-t[data-k="'+v+'"]');
    if(a==null||!el) return;
    const back=holdCard(v);
    el.outerHTML=`<div data-ae="${v}"><textarea id="ae_t" style="width:100%;min-height:${Math.min(360,Math.max(110,a.split('\n').length*30))}px;font:inherit;line-height:1.85">${esc(a)}</textarea><div class="row" style="justify-content:flex-end;margin-top:4px"><button class="b s" data-a="camera" data-v="${v}" data-tip="دوربین" aria-label="دوربین">${ic('camera',18)}</button><button class="b s" data-a="emic" data-v="${v}" data-tip="گفتار" aria-label="گفتار" style="margin-inline-end:auto">${ic('mic',18)}</button><button class="b s" data-a="aecancel" data-v="${v}">انصراف</button><button class="b g" data-a="aesave" data-v="${v}">ذخیره ماده</button></div></div>`;
    $('#ae_t').focus({ preventScroll: true });
    /* until the reader places the cursor, new text goes to the end */
    $('#ae_t').setSelectionRange($('#ae_t').value.length,$('#ae_t').value.length);
    $('#ae_t').scrollTop=0;
    back()
  },
  camera(v) {
    /* the box of a single article keeps opening the camera directly */
    if(v&&v!=='bigx') return takePhoto(v);
    askN('تبدیل تصویر به متن از طریق OCR به صورت خودکار انجام می شود. برای دقت بالاتر و تصاویر کم کیفیت از Google Lens استفاده کنید ولی خودتان باید متن تبدیل شده را کپی و در مکان مورد نظر بچسبانید.',[['Google Lens',() => lensPhoto(),'s'],['OCR',() => takePhoto(v),'g'],['بستن',null,'s']])
  },
  catt(v) { pickCardAtt(v) },
  cattdel(v) { delCardAtt(v) },
  bigx() { bigEdit() },
  bxclose() { bigClose() },
  tmore(v) {
    const t=document.querySelector('.art-t[data-k="'+v+'"]'),card=t&&t.closest('.art');
    if(!card) return;
    const was=card.classList.contains('act');
    document.querySelectorAll('.art.act').forEach(x => { x.classList.remove('act'); const b=x.querySelector('.tb'); if(b) b.style.display='none' });
    V.act=null;
    if(!was) openCard(v); else syncZfab()
  },
  bxsave() { bxSave() },
  bxundo() { bxUndo() },
  fundo() { formUndo() },
  ndoc(v) {
    V.nd=v;
    V.nq='';
    render();
    scrollTo(0,0)
  },
  bxfmt(v) { bxFormat(v) },
  bxtable() { tableBox() },
  emic(v) { speakInto(v) },
  aecancel(v) {
    const back=holdCard(v);
    render();
    back()
  },
  aesave(v) {
    const d=dnow(),i=idxOf(v),ta=$('#ae_t');
    if(!d||!ta) return;
    const nt=faClean(ta.value);
    if((S.fmt||{})[v]) S.fmt[v]=S.fmt[v].map(f => Object.assign(f,{ t: faClean(f.t) }));
    if(i<0) {
      const r0=splitDoc(d.text),A0=r0.arts.length;
      if(nt.trim()===r0.intro.trim()) {
        H.aecancel(v);
        toast('تغییری انجام نشد');
        return
      }
      d.text=(nt.trim()? nt.trim()+'\n\n':'')+r0.arts.join('\n\n');
      d.intro=splitDoc(d.text).intro;
      const dl0=artsOf(d.text).length-A0;
      if(dl0!==0) shiftKeys(d.id,0,dl0);
      if(!nt.trim()) {
        for(const o of ['notes','bm','bmcat','fmt']) delete (S[o]||{})[v];
        delete S.rel[v]
      }
      save();
      const back=holdCard(v);
      V.act=nt.trim()? v:null;
      render();
      back();
      toast('مقدمه ذخیره شد');
      return
    }
    if(!nt.trim()) {
      toast('متن ماده نمی‌تواند خالی باشد');
      return
    }
    const r=splitDoc(d.text),A=r.arts.length,cards=r.arts.slice();
    if(cards[i]===nt) {
      H.aecancel(v);
      toast('تغییری انجام نشد');
      return
    }
    cards.splice(i,1,...splitDoc0(nt).all);
    d.text=(r.intro? r.intro+'\n\n':'')+cards.join('\n\n');
    d.intro=splitDoc(d.text).intro;
    const dl=artsOf(d.text).length-A;
    if(dl<0) dropKeys(d.id,i);
    if(dl!==0) shiftKeys(d.id,i+1,dl);
    save();
    const back=holdCard(v);
    V.act=v;
    S.lastDoc=Object.assign({},S.lastDoc,{ id: d.id,k: v });
    render();
    back();
    toast('ماده ذخیره شد')
  },
  ntsave(v) {
    const ta=document.querySelector('textarea[data-nk="'+v+'"]'),
      np=document.querySelector('[data-np="'+v+'"]'),
      mk=np&&np.closest('.art').querySelector('.mk');
    if(ta) { if(ta.value.trim()) S.notes[v]=ta.value; else delete S.notes[v] }
    const back=holdCard(v);
    if(V.dr) delete V.dr[v];
    save();
    refMk(v);
    H.ntclose2(v);
    toast(S.notes[v]? 'یادداشت ذخیره شد':'یادداشت خالی ذخیره نشد');
    back()
  },
  ntdel(v) {
    askN('این یادداشت حذف شود؟',[['حذف یادداشت',() => {
      delete S.notes[v];
      save();
      const back=holdCard(v);
      render();
      back();
      toast('یادداشت حذف شد')
    },'r'],['انصراف',null,'s']])
  },
  noop() { },
  picklang(v,t) { openPop(t,Object.entries(LANGS).map(([k,x]) => ({ a: 'chooselang',v: k,t: esc(x),on: S.tl===k }))) },
  chooselang(v) {
    S.tl=v;
    save(true);
    $('#modal').style.display='none';
    render()
  },
  pickfont(v,t) {
    openPop(t,Object.entries(FONTS).map(([k,x]) => ({ a: 'choosefont',v: k,t: esc(x[0]),on: (S.font||'')===k,st: 'font-family:'+x[1]+'!important' })))
  },
  choosefont(v) {
    S.font=v;
    applyFont();
    save(true);
    $('#modal').style.display='none';
    render();
    if(GF_LOCAL[v])
      checkFont(v).then(ok => {
        if(!ok)
          toast('فونت «'+FONTS[v][0]+'» دریافت نشد؛ فایل فونت را در پوشه‌ی vendor/fonts بگذارید یا بار اول آنلاین باشید')
      })
  },
  pickauto(v,t) {
    openPop(t,[['off','خاموش'],['daily','روزانه'],['weekly','هفتگی'],['custom','سفارشی']].map(([k,x]) => ({ a: 'chooseauto',v: k,t: x,on: S.auto.mode===k })))
  },
  chooseauto(v) {
    S.auto.mode=v;
    save(true);
    $('#modal').style.display='none';
    render()
  },
  pickhomecat(v,t) {
    openPop(t,[{ a: 'choosehomecat',v: '',t: 'همه دسته‌ها',on: !V.cat },...S.cats.map(x => ({ a: 'choosehomecat',v: x,t: esc(x),on: x===V.cat }))])
  },
  choosehomecat(v) {
    V.cat=v;
    $('#modal').style.display='none';
    render()
  },
  pickform(v,t) {
    const isType=v==='type',
      opts=isType? TYPES:S.cats,
      cur=isType? (V.edit._tp===false? null:V.edit.type):(V.edit._cp===false? null:V.edit.cat);
    openPop(t,opts.map(x => ({ a: 'chooseform',v: v+'::'+x,t: esc(x),on: x===cur })))
  },
  chooseform(v) {
    grab();
    const [f,...rest]=v.split('::'),x=rest.join('::');
    if(f==='type') {
      V.edit.type=x;
      V.edit._tp=true
    } else {
      V.edit.cat=x;
      V.edit._cp=true
    }
    $('#modal').style.display='none';
    render()
  },
  mclosepick() { $('#modal').style.display='none' },
  quickadd() {
    V.page='settings';
    V.sa='add';
    V.sb='add:doc';
    H.add('doc')
  },
  menu() {
    V.menu=true;
    renderMenu()
  },
  mclose() {
    V.menu=false;
    renderMenu()
  },
  m(v) {
    V.menu=false;
    renderMenu();
    if(v==='theme') {
      S.theme=nextTheme();
      theme();
      save(true);
      return
    }
    if(v==='exit') {
      showExit();
      return
    }
    if(v==='lastread') {
      const l=S.lastDoc;
      if(l&&find(l.id)) {
        V.ds='';
        V.feat=false;
        go('doc',{ doc: l.id,resumeScroll: l.sy })
      }
      return
    }
    if(v!==V.page) go(v); else render()
  },
  back() { goBack() },
  home() { go('home') },
  lastread() {
    const l=S.lastDoc;
    if(l&&find(l.id)) {
      V.ds='';
      V.feat=false;
      go('doc',{ doc: l.id,resumeScroll: l.sy })
    } else
      toast('هنوز مطالعه‌ای ثبت نشده است')
  },
  sback() {
    if(V.edit)
      leave(); else if(V.page==='settings'&&V.sa) {
        V.sa='';
        V.sb='';
        V.dq='';
        render()
      } else go('home')
  },
  bn(v) {
    if(v==='menu') {
      H.menu();
      return
    }
    if(v==='lastread') {
      H.lastread();
      return
    }
    if(v==='exit') {
      H.exitAsk();
      return
    }
    if(v==='advsearch') {
      go('advsearch');
      return
    }
    if(v!==V.page) go(v)
  },
  exitAsk() { showExit() },
  open(v) {
    const q=V.page==='advsearch'&&V.aqApplied? V.aqApplied.t.trim():'',x=find(v);
    V.ds=(q.length>=3&&x&&artsOf(x.text).some(a => searchHas(a,q)))? q:'';
    V.feat=false;
    go('doc',{ doc: v })
  },
  aqsearch() {
    const q=V.aq,
      part=(m,y) => {
        const mm=+nrm(m||''),yy=+nrm(y||'');
        return mm>=1&&mm<=12&&yy>=1300&&yy<=1600? yy*100+mm:0
      };
    const lo=part(q.fromMonth,q.fromYear),hi=part(q.toMonth,q.toYear);
    if(!(q.t.trim()||q.n.trim()||q.src.trim()||lo||hi)) {
      toast('حداقل یکی از عنوان، شماره، مرجع صدور یا بازه تاریخ را وارد کنید');
      return
    }
    if(lo&&hi&&lo>hi) {
      toast('تاریخ شروع نباید بعد از تاریخ پایان باشد');
      return
    }
    V.aqLim=60;
    V.aqApplied={ ...q,types: [...q.types],hasId: true };
    document.activeElement?.blur();
    render()
  },
  aqmore() {
    V.aqLim=(V.aqLim||60)+60;
    render()
  },
  type(v) {
    V.type=v;
    render()
  },
  mvt() {
    V.mv=!V.mv;
    render()
  },
  mvs() {
    V.smv=!V.smv;
    render()
  },
  mddt() {
    V.mdd=!V.mdd;
    V.msd=false;
    render()
  },
  mgo(v) {
    V.mdd=false;
    V.msd=false;
    V.msel=false;
    V.mselected=[];
    V.mcat=v;
    render();
    scrollTo(0,0)
  },
  mqclear() {
    V.mq='';
    render()
  },
  msdt() {
    V.msd=!V.msd;
    V.mdd=false;
    render()
  },
  msort(v) {
    if(V.mcat==='__all') V.mas=v; else {
      const c=S.mcats.find(x => x.id===V.mcat);
      if(c) {
        c.sort=v;
        save(true)
      }
    }
    V.msd=false;
    render()
  },
  mseltg() {
    V.msel=!V.msel;
    if(!V.msel) V.mselected=[];
    render()
  },
  mcancel() {
    V.mselected=[];
    V.msel=false;
    render()
  },
  mcancelm() {
    $('#modal').style.display='none';
    H.mcancel()
  },
  mcopen(v) {
    V.mcat=v;
    V.msel=false;
    V.mselected=[];
    V.msd=false;
    render();
    scrollTo(0,0)
  },
  mcback() {
    V.mcat='';
    V.msel=false;
    V.mselected=[];
    V.msd=false;
    render();
    scrollTo(0,0)
  },
  mcmvt() {
    V.mmv=!V.mmv;
    render()
  },
  mcmv(v) {
    const [id,dr]=v.split(':'),i=S.mcats.findIndex(c => c.id===id),j=i+(dr==='u'? -1:1);
    if(S.mcats[j]) {
      [S.mcats[i],S.mcats[j]]=[S.mcats[j],S.mcats[i]];
      save();
      render()
    }
  },
  mcren(v) {
    const c=S.mcats.find(x => x.id===v);
    if(!c) return;
    ask('نام جدید دسته‌بندی',f => {
      const nm=f[0];
      if(!nm||S.mcats.some(x => x.name===nm&&x.id!==v)) {
        toast('نام معتبر نیست');
        return
      }
      c.name=nm;
      save();
      render()
    },[{ v: c.name,p: 'نام دسته‌بندی' }],'ذخیره')
  },
  mknew() {
    ask('نام دسته‌بندی جدید نشانه‌ها',f => {
      const nm=f[0];
      if(!nm) {
        toast('نام دسته‌بندی را وارد کنید');
        return
      }
      if(S.mcats.some(c => c.name===nm)) {
        toast('این نام قبلاً استفاده شده است');
        return
      }
      S.mcats.push({ id: 'mc'+Date.now(),name: nm,sort: 'new' });
      save();
      toast('دسته‌بندی نشانه‌ها افزوده شد')
    },[{ p: 'نام دسته‌بندی' }],'ذخیره')
  },
  mcnew() {
    if(!mNeed()) return;
    ask('نام دسته‌بندی جدید',f => {
      const nm=f[0];
      if(!nm) {
        toast('نام دسته‌بندی را وارد کنید');
        return
      }
      if(S.mcats.some(c => c.name===nm)) {
        toast('این نام قبلاً استفاده شده است');
        return
      }
      const id='mc'+Date.now(),ks=[...V.mselected];
      S.mcats.push({ id,name: nm,sort: 'new' });
      mAdd(ks,[id]);
      mDone(fa(ks.length)+' نشانه به «'+nm+'» منتقل شد')
    },[{ p: 'نام دسته‌بندی' }],'ایجاد',() => H.mcancel())
  },
  mcmove() {
    if(!mNeed()) return;
    pickCats(false)
  },
  mcadd() {
    if(!mNeed()) return;
    pickCats(true)
  },
  mpkok() {
    const ids=[...document.querySelectorAll('#modal [data-mpk]:checked')].map(x => x.dataset.mpk);
    if(!ids.length) {
      toast('دست‌کم یک دسته‌بندی را انتخاب کنید');
      return
    }
    const ks=[...V.mselected];
    $('#modal').style.display='none';
    mAdd(ks,ids);
    mDone(fa(ks.length)+' نشانه به '+fa(ids.length)+' دسته‌بندی اضافه شد')
  },
  mcout() {
    if(!mNeed()) return;
    askN('نشانه‌های انتخاب‌شده از این دسته‌بندی خارج شوند؟ اگر دسته‌بندی دیگری نداشته باشند به «نشانه‌های بدون دسته‌بندی» می‌روند.',[['بله، خارج شود',() => {
      const ks=[...V.mselected];
      mOut(ks,V.mcat);
      mDone(fa(ks.length)+' نشانه از این دسته‌بندی خارج شد')
    },'r'],['انصراف',() => H.mcancel(),'s']])
  },
  mcrm() {
    if(!mNeed()) return;
    const none=V.mcat==='__none',id=V.mcat;
    if(none)
      askN('آیا از حذف این نشانه‌ها اطمینان دارید؟',[['بله، حذف',() => {
        const ks=[...V.mselected];
        mDel(ks);
        mDone(fa(ks.length)+' نشانه حذف شد')
      },'r'],['انصراف',() => H.mcancel(),'s']]);
    else
      askN('نشانه‌های انتخاب‌شده چگونه حذف شوند؟',[['حذف از این دسته‌بندی',() => {
        const ks=[...V.mselected];
        ks.forEach(k => { if(catsOf(k).some(x => x!==id)) mOut([k],id); else mDel([k]) });
        mDone('از این دسته‌بندی حذف شدند')
      },'r'],['حذف از تمام دسته‌بندی‌ها',() => {
        const ks=[...V.mselected];
        mDel(ks);
        mDone(fa(ks.length)+' نشانه به‌طور کامل حذف شد')
      },'r'],['انصراف',() => H.mcancel(),'s']],true)
  },
  mdsel() {
    if(!V.msdel.length) {
      toast('دست‌کم یک دسته‌بندی را انتخاب کنید');
      return
    }
    askN('با حذف دسته بندی تمامی نشانه های آن نیز حذف می شود، آیا اطمینان دارید؟',[['بله، حذف',() => {
      const ids=new Set(V.msdel);
      for(const k of Object.keys(S.bm)) {
        const cs0=catsOf(k);
        if(!cs0.some(x => ids.has(x))) continue;
        const r=cs0.filter(x => !ids.has(x));
        if(r.length) S.bmcat[k]=r; else {
          delete S.bm[k];
          delete S.bmcat[k]
        }
      }
      S.mcats=S.mcats.filter(c => !ids.has(c.id));
      if(ids.has(V.mcat)) V.mcat='';
      V.msdel=[];
      V.smq='';
      V.mselected=[];
      V.msel=false;
      save();
      render();
      toast('دسته‌بندی‌ها حذف شدند')
    },'r'],['انصراف',null,'s']])
  },

  mv(v) {
    const [id,dr]=v.split(':'),l=visDocs().map(x => x.d.id),o=l[l.indexOf(id)+(dr==='u'? -1:1)];
    if(o) {
      const i=S.docs.findIndex(x => x.id===id),j=S.docs.findIndex(x => x.id===o);
      [S.docs[i],S.docs[j]]=[S.docs[j],S.docs[i]];
      save();
      render()
    }
  },
  smv(v) {
    const [i,dr]=v.split(':'),a=+i,b=a+(dr==='u'? -1:1);
    if(S.sites[b]) {
      [S.sites[a],S.sites[b]]=[S.sites[b],S.sites[a]];
      save();
      render()
    }
  },
  catmv(v) {
    const [i,dr]=v.split(':'),a=+i,b=a+(dr==='u'? -1:1);
    if(S.cats[b]!==undefined) {
      [S.cats[a],S.cats[b]]=[S.cats[b],S.cats[a]];
      save();
      render()
    }
  },
  zi() {
    S.zoom=Math.min(40,S.zoom+2);
    setZoom()
  },
  zo() {
    S.zoom=Math.max(11,S.zoom-2);
    setZoom()
  },
  dfeat() {
    V.feat=!V.feat;
    $('#feat').style.display=V.feat? 'block':'none'
  },
  pv() { showPv(dnow()) },
  pvclose() { $('#pv').style.display='none' },
  pvprint() { try { namedPrint($('#pvf').contentWindow) } catch(e) { toast('چاپ پشتیبانی نمی‌شود') } },
  pvword() { H.sharedoc() },
  async sharedoc() {
    const d=dnow();
    if(!d) {
      toast('مقرره‌ای برای خروجی انتخاب نشده است');
      return
    }
    let f;
    try { f=docxFile(d) } catch(e) {
      toast('ساخت فایل Word ناموفق بود');
      return
    }
    if(navigator.share&&navigator.canShare&&navigator.canShare({ files: [f] })) {
      try {
        await navigator.share({ files: [f],title: d.title });
        return
      } catch(e) { if(e&&e.name==='AbortError') return }
    }
    try {
      const u=URL.createObjectURL(f),a=document.createElement('a');
      a.href=u;
      a.download=f.name;
      a.style.display='none';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(u),60000);
      toast('اشتراک فایل در این مرورگر پشتیبانی نشد؛ فایل Word دانلود شد')
    } catch(e) { toast('مرورگر اجازه ساخت یا دریافت فایل Word را نداد') }
  },
  bm(v,t) {
    if(S.bm[v]) {
      delete S.bm[v];
      delete S.bmcat[v]
    } else S.bm[v]=Date.now();
    save();
    t.innerHTML=ic(S.bm[v]? 'bmf':'bm');
    t.closest('.art').classList.toggle('bk',!!S.bm[v]);
    refMk(v);
    toast(S.bm[v]? 'نشانه‌گذاری شد':'نشانه برداشته شد')
  },
  mkrm(v) {
    askN('این نشانه از فهرست حذف شود؟',[['حذف نشانه',() => {
      delete S.bm[v];
      delete S.bmcat[v];
      V.mselected=V.mselected.filter(k => k!==v);
      save();
      render();
      toast('نشانه برداشته شد')
    },'r'],['انصراف',null,'s']])
  },
  mkopen(v) {
    $('#modal').style.display='none';
    if(v.startsWith('D:')) {
      V.ds='';
      V.feat=false;
      go('doc',{ doc: v.slice(2) });
      return
    }
    const id=v.slice(0,v.lastIndexOf('_'));
    V.ds='';
    V.feat=false;
    go('doc',{ doc: id });
    setTimeout(() => {
      _settle++; /* jumping to a chosen article replaces restoring the old place */
      reveal(v);
      const e=document.querySelector('.art-t[data-k="'+v+'"]'),r=document.documentElement;
      if(e) {
        if(useRs()) r.classList.add('rs');
        e.scrollIntoView({ block: 'center' });
        setTimeout(() => {
          r.classList.remove('rs');
          e.scrollIntoView({ block: 'center' })
        },450)
      }
    },60)
  },
  tts(v) { speakFa(artAt(dnow(),+v)) },
  trn(v) { trApp(artAt(dnow(),idxOf(v))) },
  shr(v) { shareText(artAt(dnow(),+v),dnow().title) },
  trx(v,t) { t.closest('[data-tr]').innerHTML='' },
  trapp(v) { trApp(V.ts[v]||'') },
  nt(v) {
    ensureKey(v);
    const e=document.querySelector('[data-np="'+v+'"]');
    if(!e) return;
    if(V.on[v]) {
      e.innerHTML='';
      V.on[v]=0
    } else {
      e.innerHTML=noteBox(v);
      V.on[v]=1
    }
  },
  ntclose(v) {
    const ta=document.querySelector('textarea[data-nk="'+v+'"]'),val=ta? ta.value.trim():'';
    if(val&&val!==(S.notes[v]||'').trim()) {
      askN('ذخیره می‌کنید؟',[['بله',() => H.ntsave(v),'g'],['خیر',() => H.ntclose2(v),'s']]);
      return
    }
    H.ntclose2(v)
  },
  ntclose2(v) {
    const e=document.querySelector('[data-np="'+v+'"]');
    if(e) e.innerHTML='';
    V.on[v]=0;
    if(V.dr) delete V.dr[v]
  },
  nmic(v) {
    const fe=document.querySelector('[data-nk="'+v+'"]');
    listenFa(t => {
      const ta=document.querySelector('[data-nk="'+v+'"]');
      if(!ta) return;
      ta.value=(ta.value? ta.value+' ':'')+t;
      (V.dr=V.dr||{})[v]=ta.value;
      const L=document.querySelector('[data-nl="'+v+'"]');
      if(L) L.innerHTML=linksHtml(ta.value)
    },fe)
  },
  rel(v) {
    V.rk=v;
    V.rq='';
    V.rPick='';
    V.rn='';
    showRel()
  },
  rlclose() { $('#modal').style.display='none' },
  rlvar(v) {
    V.rv=v==='i'? 'i':+v;
    const el=$('#rl_prev');
    if(el) el.innerHTML=relPrevHtml()
  },
  rlpick(v) {
    V.rv=null;
    V.rPick=v;
    V.rn='';
    const el=$('#rl_pick');
    if(el) el.innerHTML=relPickHtml()
  },
  rladd() {
    const k=V.rk,
      pd=find(V.rPick),
      ix=pd? relFind(pd):null,
      x=ix!=null? pd.id+'_'+ix:'',
      key=x||('D:'+V.rPick);
    if(pd&&!x&&String(V.rn||'').trim()) {
      toast('یک کارت را از فهرست انتخاب کنید');
      return
    }
    if(!V.rPick) {
      toast('ابتدا یک مقرره را از نتایج جستجو انتخاب کنید');
      return
    }
    if(key===k) {
      toast('نمی‌توانید ماده را به خودش مرتبط کنید');
      return
    }
    for(const [a,b] of [[k,key],[key,k]]) {
      const l=S.rel[a]=S.rel[a]||[];
      if(!l.includes(b)) l.push(b)
    }
    save();
    refRel(k);
    refRel(key.startsWith('D:')? '':key);
    V.rPick='';
    V.rn='';
    V.rq='';
    showRel();
    toast('ارتباط ثبت شد')
  },
  rlrm(v) {
    const k=V.rk;
    askN('این ارتباط حذف شود؟',[['حذف ارتباط',() => {
      for(const [a,b] of [[k,v],[v,k]]) S.rel[a]=(S.rel[a]||[]).filter(y => y!==b);
      save();
      refRel(k);
      refRel(v);
      showRel();
      toast('ارتباط حذف شد')
    },'r'],['انصراف',() => showRel(),'s']])
  },
  sa(v) {
    const x=V.selTxt||'';
    if(!x) return;
    if(v==='cp') {
      copyTxt(x);
      toast('کپی شد')
    } else if(v==='sh') shareText(x,dnow()? dnow().title:''); else trApp(x)
  },
  async att(v) {
    const w=open('','_blank');
    try {
      const b=await idb('get',v);
      if(!b) {
        if(w) w.close();
        toast('پیوست پیدا نشد');
        return
      }
      const u=URL.createObjectURL(b);
      if(w)
        w.location.href=u; else {
        const a=document.createElement('a');
        a.href=u;
        a.target='_blank';
        a.style.display='none';
        document.body.appendChild(a);
        a.click();
        a.remove()
      }
      setTimeout(() => URL.revokeObjectURL(u),120000)
    } catch(e) {
      if(w) w.close();
      toast('باز کردن پیوست ناموفق بود')
    }
  },
  gg() {
    const q=$('#g').value.trim();
    if(q) open('https://www.google.com/search?q='+encodeURIComponent(q),'_blank','noopener')
  },
  site(v) {
    const u=safeUrl(S.sites[+v]&&S.sites[+v].u);
    if(u) open(u,'_blank','noopener'); else toast('نشانی این پیوند معتبر نیست')
  },
  theme(v) {
    S.theme=v;
    theme();
    save(true);
    render()
  },
  bk() { saveBackup(true) },
  bknoatt() { saveBackup(false) },
  bkfile() { pickAutoFile() },
  more() {
    V.lim+=60;
    render()
  },
  async bkshare() {
    try {
      const f=await mkBackup();
      if(navigator.canShare&&navigator.canShare({ files: [f] })) {
        try {
          await navigator.share({ files: [f],title: 'پشتیبان قوانین' });
          markBackup();
          render()
        } catch(e) { if(!(e&&e.name==='AbortError')) toast('اشتراک‌گذاری ناموفق بود') }
      } else
        toast('اشتراک فایل پشتیبانی نمی‌شود؛ از «ذخیره فایل پشتیبان» استفاده کنید')
    } catch(e) { toast('ساخت فایل پشتیبان ناموفق بود') }
  },
  autorest(v) {
    (async () => {
      try {
        await chooseRestore(cleanState(JSON.parse(await idb('get',v))),[],((S.autoList||[]).find(x => x.k===v)||{}).ts)
      } catch(e) { toast('بازیابی ناموفق بود') }
    })()
  },
  notif() {
    try {
      Notification.requestPermission().then(p => {
        toast(p==='granted'? 'اعلان فعال شد':'اجازه‌ی اعلان داده نشد');
        render();
        try {
          navigator.serviceWorker.ready.then(r => r.periodicSync&&r.periodicSync.register('qv-check',{ minInterval: 864e5 }))
        } catch(e) { }
      })
    } catch(e) { toast('این مرورگر اعلان را پشتیبانی نمی‌کند') }
  },
  acc(v) {
    V.sa=V.sa===v? '':v;
    V.sb='';
    V.dq='';
    V.smq='';
    V.msdel=[];
    render()
  },
  sub(v) {
    V.sb=V.sb===v? '':v;
    V.dq='';
    V.smq='';
    V.msdel=[];
    render()
  },
  add(v) {
    if(v==='doc') {
      V.ret=null;
      V.edit={
        title: '',
        type: TYPES[0],
        cat: S.cats[0]||'',
        _tp: false,
        _cp: false,
        numA: '',
        numB: '',
        other: '',
        source: '',
        dd: '',
        mm: '',
        yy: '',
        dd2: '',
        mm2: '',
        yy2: '',
        text: '',
        links: [],
        atts: [],
        _mig: 1
      };
      V.pf={};
      V.rm=[];
      render();
      scrollTo(0,0)
    }
    else if(v==='cat')
      ask('نام دسته‌بندی جدید',f => {
        const n=f[0];
        if(!n||S.cats.includes(n)) {
          toast('نام معتبر نیست');
          return
        }
        cs(() => {
          S.cats.push(n);
          save();
          toast('دسته‌بندی افزوده شد')
        })
      },[{ p: 'نام دسته‌بندی' }],'ذخیره')
    else if(v==='mark')
      H.mknew()
    else
      ask('افزودن پیوند',f => {
        if(!f[0]||!f[1]) {
          toast('نام و آدرس را وارد کنید');
          return
        }
        cs(() => {
          S.sites.push({ n: f[0],u: fixUrl(f[1]) });
          save();
          toast('پیوند افزوده شد')
        })
      },[{ p: 'نام پیوند' },{ p: 'آدرس' }],'ذخیره')
  },
  dedit(v) {
    const x=find(v);
    if(!x) return;
    ask(`آیا مطمئنید که می‌خواهید «${x.title}» را ویرایش کنید؟`,() => {
      if(V.page==='doc') rememberReading(x.id); else V.ret=null;
      V.edit=JSON.parse(JSON.stringify(x));
      V.pf={};
      V.rm=[];
      V.page='settings';
      V.sa='';
      V.sb='';
      renderMenu();
      render();
      scrollTo(0,0)
    },null,'بله، ویرایش')
  },
  ddel(v) {
    const x=find(v);
    ask(`آیا مطمئنید که «${x.title}» حذف شود؟ این کار قابل بازگشت نیست.`,() => {
      (x.atts||[]).forEach(a => idb('delete',a.id).catch(() => { }));
      S.docs=S.docs.filter(y => y.id!==x.id);
      for(const k in S.bm) if(k.startsWith(x.id+'_')) {
        delete S.bm[k];
        delete S.bmcat[k]
      }
      const pre=x.id+'_';
      for(const k of Object.keys(S.notes)) if(k.startsWith(pre)) delete S.notes[k];
      for(const k of Object.keys(S.rel)) {
        if(k.startsWith(pre)||k==='D:'+x.id) {
          delete S.rel[k];
          continue
        }
        const l=(S.rel[k]||[]).filter(y => !y.startsWith(pre)&&y!=='D:'+x.id);
        if(l.length) S.rel[k]=l; else delete S.rel[k]
      }
      if(S.lastDoc&&S.lastDoc.id===x.id) delete S.lastDoc;
      save();
      render();
      toast('حذف شد')
    },null,'بله، حذف')
  },
  cedit(v) {
    const c=S.cats[+v];
    if(c==='عمومی') {
      toast('دسته‌بندی «عمومی» قابل ویرایش نیست');
      return
    }
    ask(`آیا مطمئنید که می‌خواهید دسته‌بندی «${c}» را ویرایش کنید؟`,() => ask('نام جدید دسته‌بندی را وارد کنید',f => {
      const n=f[0];
      if(!n||(S.cats.includes(n)&&n!==c)) {
        toast('نام معتبر نیست');
        return
      }
      cs(() => {
        S.cats[+v]=n;
        S.docs.forEach(d => { if(d.cat===c) d.cat=n });
        if(V.cat===c) V.cat=n;
        save();
        render();
        toast('ویرایش شد')
      })
    },[{ v: c }],'ذخیره'),null,'بله، ویرایش')
  },
  cdel(v) {
    const c=S.cats[+v];
    if(c==='عمومی') {
      toast('دسته‌بندی «عمومی» قابل حذف نیست');
      return
    }
    ask(`آیا مطمئنید که دسته‌بندی «${c}» حذف شود؟ متن‌های آن حذف نمی‌شوند و به «عمومی» منتقل می‌شوند.`,() => {
      S.cats.splice(+v,1);
      if(!S.cats.includes('عمومی')) S.cats.unshift('عمومی');
      S.docs.forEach(d => { if(d.cat===c) d.cat='عمومی' });
      if(V.cat===c) V.cat='';
      save();
      render();
      toast('حذف شد؛ متن‌ها به «عمومی» منتقل شدند')
    },null,'بله، حذف')
  },
  sedit(v) {
    const x=S.sites[+v];
    ask(`آیا مطمئنید که می‌خواهید پیوند «${x.n}» را ویرایش کنید؟`,() => ask('نام و آدرس پیوند را ویرایش کنید',f => {
      if(!f[0]||!f[1]) {
        toast('نام و آدرس را وارد کنید');
        return
      }
      cs(() => {
        S.sites[+v]={ n: f[0],u: fixUrl(f[1]) };
        save();
        render();
        toast('ویرایش شد')
      })
    },[{ v: x.n,p: 'نام' },{ v: x.u,p: 'آدرس' }],'ذخیره'),null,'بله، ویرایش')
  },
  sdel(v) {
    const x=S.sites[+v];
    ask(`آیا مطمئنید که پیوند «${x.n}» حذف شود؟`,() => {
      S.sites.splice(+v,1);
      save();
      render();
      toast('حذف شد')
    },null,'بله، حذف')
  },
  attdel(v) {
    askN('این پیوست حذف شود؟',[['حذف',() => {
      grab();
      V.edit.atts=(V.edit.atts||[]).filter(a => a.id!==v);
      delete V.pf[v];
      V.rm.push(v);
      render()
    },'r'],['انصراف',null,'s']])
  },
  addlink() {
    grab();
    (V.edit.links=V.edit.links||[]).push({ t: '',u: '' });
    render()
  },
  flk(v) {
    grab();
    V.edit.links.splice(+v,1);
    render()
  },
  savef() { if(validate()) cs(() => doSave().then(ok => { if(ok&&V.ret) returnToReading() })) },
  mic() {
    grab();
    listenFa(t => {
      if(!V.edit) return;
      V.edit.text=(V.edit.text? V.edit.text+' ':'')+t;
      const x=$('#f_x');
      if(x) x.value=V.edit.text
    },$('#f_x'))
  }
};
