
function formHtml() {
  const e=V.edit,o=(l,v) => l.map(t => `<option ${v===t? 'selected':''}>${esc(t)}</option>`).join('');
  const law=e.type==='قانون',
    decision=['رأی','نظریه'].includes(e.type),
    circular=['بخشنامه','ابلاغیه','دستورالعمل','سایر'].includes(e.type),
    resolution=e.type!=='قانون'&&!decision&&!circular,
    showOther=!law&&e.type!=='تصویب‌نامه',
    showSource=!law,
    showDoc=!law,
    showApproval=law||(!decision&&!circular);
  return `<div class="card formcard"><input id="f_t" placeholder="عنوان" value="${esc(e.title)}"><input type="hidden" id="f_ty" value="${esc(e.type)}"><input type="hidden" id="f_c" value="${esc(e.cat)}"><div class="formgrid"><button type="button" class="fl pickbtn ${e._tp===false? 'ph0':''}" data-a="pickform" data-v="type"><span>${esc(e._tp===false? 'نوع مقرره':e.type)}</span><span class="chev">⌄</span></button><button type="button" class="fl pickbtn ${e._cp===false? 'ph0':''}" data-a="pickform" data-v="cat"><span>${esc(e._cp===false? 'دسته‌بندی موضوعی':(e.cat||'دسته‌بندی موضوعی'))}</span><span class="chev">⌄</span></button></div>
 ${resolution? `<div class="mu">شماره مصوبه</div><div class="row num nw" style="justify-content:center"><input id="f_a" data-dig="8" inputmode="numeric" placeholder="شماره" value="${esc(e.numA)}"><b>/ ت</b><input id="f_b" data-dig="8" inputmode="numeric" placeholder="سال" value="${esc(e.numB)}"><b>ه‍</b></div>`:''}
 ${showOther? `<div class="mu">شماره</div><input id="f_o" maxlength="32" value="${esc(e.other)}" dir="ltr">`:''}${showSource? `<div class="mu">مرجع صدور</div><input id="f_src" value="${esc(e.source)}">`:''}
 ${showDoc? `<div class="mu">تاریخ سند</div><div class="row nw"><input id="f_dd" data-dig="2" inputmode="numeric" placeholder="روز" value="${esc(e.dd)}"><input id="f_mm" data-dig="2" inputmode="numeric" placeholder="ماه" value="${esc(e.mm)}"><input id="f_yy" data-dig="4" inputmode="numeric" placeholder="سال" value="${esc(e.yy)}"></div>`:''}
 ${showApproval? `<div class="mu">تاریخ تصویب</div><div class="row nw"><input id="f_dd2" data-dig="2" inputmode="numeric" placeholder="روز" value="${esc(e.dd2)}"><input id="f_mm2" data-dig="2" inputmode="numeric" placeholder="ماه" value="${esc(e.mm2)}"><input id="f_yy2" data-dig="4" inputmode="numeric" placeholder="سال" value="${esc(e.yy2)}"></div>`:''}
 <textarea id="f_x" placeholder="متن را وارد کنید؛ هر ماده یا بخش را با یک خط خالی جدا کنید">${esc(e.text)}</textarea><div class="row fbtns">${IB('bigx','','full','باز کردن متن')}<label class="b s ib" data-tip="فایل به متن" aria-label="فایل به متن">${ic('folderopen')}<input type="file" id="f_af" accept=".pdf,.docx,.doc,.txt,image/*,application/pdf,text/plain,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document" multiple hidden></label>${IB('mic','','mic','گفتار')}${IB('camera','','camera','دوربین')}${IB('addlink','','link','افزودن لینک')}<label class="b s ib" data-tip="افزودن پیوست" aria-label="افزودن پیوست">${ic('clip')}<input type="file" id="f_att" accept="image/*,application/pdf" multiple hidden></label>${IB('fundo','','undo','برگرداندن')}</div>
 ${(e.atts||[]).map(a => `<div class="row nw lr"><span style="flex:1">${esc(a.name)}</span>${IB('attdel',a.id,'x','حذف')}</div>`).join('')}${(e.links||[]).map((x,i) => `<div class="row nw" data-lr="${i}"><input class="lt" placeholder="عنوان" value="${esc(x.t)}"><input class="lu" dir="ltr" placeholder="https://" value="${esc(x.u)}">${IB('flk',i,'x','حذف')}</div>`).join('')}<div class="dact fbar"><button class="b g" data-a="savef">ذخیره</button><button class="b s" data-a="sback">انصراف</button></div></div>`
}
function listHtml() {
  const [m,k]=V.sb.split(':');
  if(!k||m!==V.sa) return '';
  const D=m==='del';
  const btn=(a,v) => `<button class="b ${D? 'r':'o'}" data-a="${a}" data-v="${v}">${ic(D? 'trash':'edit',14)} ${D? 'حذف':'ویرایش'}</button>`,
    row=(n,b) => `<div class="row nw lr"><span style="flex:1">${esc(n)}</span>${b}</div>`;
  if(k==='doc') {
    const q=V.dq.trim(),dl=S.docs.filter(d => !q||searchHas(d.title,q));
    return `<input id="sq" class="srch"  placeholder="جستجوی عنوان" value="${esc(V.dq)}">`+(dl.map(d => row(d.title,btn(D? 'ddel':'dedit',d.id))).join('')||'<p class="mu">موردی پیدا نشد</p>')
  }
  if(k==='mark') {
    if(!S.mcats.length) return '<p class="mu">هنوز دسته‌بندی نشانه‌ها ساخته نشده است</p>';
    const q=V.smq.trim(),
      ls=S.mcats.filter(c => !q||searchHas(c.name,q)),
      inp=`<input id="smq" class="srch"  placeholder="جستجوی دسته‌بندی نشانه‌ها" value="${esc(V.smq)}" autocomplete="off">`;
    if(!D)
      return inp+(ls.map(c => row(c.name,`<button class="b o" data-a="mcren" data-v="${c.id}">${ic('edit',14)} ویرایش</button>`)).join('')||'<p class="mu">موردی پیدا نشد</p>');
    return inp+(ls.map(c => `<label class="row nw lr" style="gap:8px"><input type="checkbox" data-mdc="${c.id}" style="width:auto;margin:0" ${V.msdel.includes(c.id)? 'checked':''}><span style="flex:1">${esc(c.name)}</span></label>`).join('')||'<p class="mu">موردی پیدا نشد</p>')+`<button class="b r" data-a="mdsel" style="margin-top:6px">${ic('trash',14)} حذف انتخاب‌شده‌ها${V.msdel.length? ' ('+fa(V.msdel.length)+')':''}</button>`
  }
  if(k==='cat')
    return S.cats.map((c,i) => D? row(c,btn('cdel',i)):`<div class="row nw lr"><span style="flex:1">${esc(c)}</span>${i>0? IB('catmv',i+':u','up','بالا'):''}${i<S.cats.length-1? IB('catmv',i+':d','down','پایین'):''}${btn('cedit',i)}</div>`).join('');
  return S.sites.map((x,i) => row(x.n,btn(D? 'sdel':'sedit',i))).join('')||'<p class="mu">خالی</p>'
}
const ACI={
  add: ['pcirc','var(--add2)'],
  edit: ['edit','var(--ed2)'],
  del: ['trash','var(--del2)'],
  view: ['eye','var(--pr)'],
  backup: ['cloud','var(--pr)'],
  other: ['sliders','var(--pr)']
};
function setView() {
  const head=pageHead('تنظیمات','sback');
  if(V.edit) return head+formHtml();
  const acc=(k,t,body) => `<div class="card acc-c"><button class="b s accb" style="width:100%;justify-content:space-between" data-a="acc" data-v="${k}"><span style="display:flex;align-items:center;gap:9px"><span style="color:${(ACI[k]||['','inherit'])[1]};display:flex">${ACI[k]? ic(ACI[k][0],23):''}</span><b>${t}</b></span>${ic(V.sa===k? 'up':'down',20)}</button>${V.sa===k? `<div style="margin-top:8px">${body}</div>`:''}</div>`;
  const trio=(m,c,i) => ['doc:مقررات','cat:دسته‌بندی','mark:نشانه‌ها','link:پیوند'].map(x => {
    const [k,t]=x.split(':');
    const on=V.sb===m+':'+k;
    return `<button class="b ${c}" data-a="${m==='add'? 'add':'sub'}" data-v="${m==='add'? k:m+':'+k}" style="${on? 'outline:2px solid var(--tx);outline-offset:-4px':''}">${ic(i,14)} ${t}</button>`
  }).join('');
  const sections=[
    ['add','افزودن',`<div class="trio">${trio('add','g','plus')}</div>`],
    ['edit','ویرایش',`<div class="trio">${trio('edit','o','edit')}</div>${listHtml()}`],
    ['del','حذف',`<div class="trio">${trio('del','r','trash')}</div>${listHtml()}`],
    ['backup','پشتیبان‌گیری',backupBody()],
    ['view','حالت نمایشی',`<div class="tiles">${THEMES.map(([k,t,i]) => `<button class="tile ${curTheme()===k? 'on':''}" data-a="theme" data-v="${k}"><span class="tp tp-${k}"><i></i><i></i></span><span class="tl">${ic(i,15)} ${t}</span></button>`).join('')}</div>
  <div class="setrow"><span class="sl">${ic('type',17)} فونت</span><button class="fl" data-a="pickfont"><span>${(FONTS[S.font||'']||FONTS[''])[0]}</span><span class="chev">⌄</span></button></div>
  <div class="setrow"><span class="sl">${ic('zoom',17)} اندازه‌ی متن</span><div class="step"><button data-a="zo" aria-label="کوچک‌تر">${ic('minus',16)}</button><b>${fa(S.zoom)}</b><button data-a="zi" aria-label="بزرگ‌تر">${ic('plus',16)}</button></div></div>
  <label class="setrow"><span class="sl">${ic('justify',17)} تراز دو طرفه‌ی متن مواد</span><input type="checkbox" role="switch" class="sw" id="just" ${S.justify? 'checked':''}></label>`],
    ['other','سایر تنظیمات',otherBody()]
  ];
  if(V.sa) {
    const chosen=sections.find(x => x[0]===V.sa);
    return head+(chosen? acc(...chosen):'')+`<button class="b s" style="width:100%;justify-content:center" data-a="sback">${ic('back',15)} تنظیمات</button>`
  }
  return head+sections.map(x => acc(...x)).join('')
}
/* the four backup buttons, shown in settings above «حالت نمایشی» */
function backupBody() {
  const b=(a,i,t,sub) => `<button class="b stile" data-a="${a}">${ic(i,20)}<span>${t}</span><small>${sub}</small></button>`;
  return `<div class="trio">${b('bk','download','ذخیره فایل پشتیبان','با پیوست‌ها (ZIP)')}${b('bkshare','share','ارسال / ذخیره در فضای ابری','تلگرام، Drive و...')}${b('bknoatt','download','پشتیبان کم‌حجم‌تر','بدون پیوست')}<label class="b stile rst">${ic('upload',20)}<span>بازیابی از فایل پشتیبان</span><input type="file" id="rf" accept=".zip,.json,application/zip,application/json" multiple hidden></label></div>`
}
const SO_HELP={
  cache: ['پاکسازی حافظه موقت','تمامی فونت ها و کتابخانه های ذخیره شده برای کار آفلاین پاک می شود ولی در صورت نیاز می توانید مجدداً آنها را دریافت کنید. سایر اطلاعات و داده های شما پاک نخواهد شد.'],
  auto: ['پشتیبان‌گیری خودکار','این نسخه ها درون برنامه می مانند و از حذف اشتباه جلوگیری می کنند ولی اگر داده های برنامه پاک شود، این نسخه‌ها نیز حذف خواهند شد؛ پس فایل اصلی پشتیبان را در جای دیگری نگهداری کنید.'],
  file: ['فایل ثابت پشتیبان','یک فایل تولید می کنید و پشتیبان خودکار همواره روی همان فایل ذخیره خواهد شد. در مرورگرهای فاقد این قابلیت، فایل های پشتیبان هر بار در حافظه گوشی بارگذاری می شوند و فایل های قدیمی را خودتان باید پاک کنید. برای فعال سازی ممکن است مرورگر به مجوز دسترسی نیاز داشته باشد.'],
  notif: ['اعلان و هشدار','با روشن کردن یادآوری، اگر ده روز بعد از تغییرات پشتیبان نگرفته باشید اعلان دریافت می‌کنید. با روشن کردن هشدار حافظه، وقتی ۹۰ درصد فضای مجاز برنامه پر شود درون برنامه هشدار می‌بینید.']
};
function otherBody() {
  const a=S.auto,
    fmt=ts => new Date(ts).toLocaleString('fa-IR'),
    b=(k,act,v,i,t) => `<div class="socell"><button class="b stile ${V.so===k? 'on':''}" data-a="${act}" data-v="${v}">${ic(i,20)}<span>${t}</span></button></div>`;
  const auto=`<div class="row nw" style="margin-top:6px"><button class="fl pickbtn" style="flex:1" data-a="pickauto"><span>${({ off: 'خاموش',daily: 'روزانه',weekly: 'هفتگی',custom: 'سفارشی' })[a.mode]||'خاموش'}</span><span class="chev">⌄</span></button>${a.mode!=='off'? `<input id="au_t" type="time" value="${a.time}" style="width:110px">`:''}${a.mode==='custom'? `<input id="au_h" type="number" min="1" value="${a.hours}" style="width:64px"><span class="mu">ساعت</span>`:''}</div>
  ${(S.autoList||[]).map(x => `<div class="row nw lr"><span style="flex:1" class="mu">${fmt(x.ts)}</span><button class="b s" data-a="autorest" data-v="${x.k}">بازیابی</button></div>`).join('')}`;
  const granted=typeof Notification!=='undefined'&&Notification.permission==='granted',
    sw=(id,t,on) => `<label class="swrow"><span>${t}</span><input type="checkbox" role="switch" class="sw" id="${id}" ${on? 'checked':''}></label>`;
  const notif=sw('rem','اگر ۱۰ روز بعد از تغییرات پشتیبان نگرفتم، اعلان بده',S.rem&&granted)+sw('warnf','هشدار پر شدن حافظه موقت',S.warnFull)+(typeof Notification==='undefined'? '<div class="mu">این مرورگر اعلان ندارد</div>':'');
  return `<div class="trio">${b('cache','clrcache','','trash','پاکسازی حافظه موقت')}${b('auto','so','auto','history','پشتیبان‌گیری خودکار')}${b('file','sofile','','doc','فایل ثابت پشتیبان')}${b('notif','so','notif','bell','اعلان و هشدار')}</div>${V.so==='auto'? auto+'<div class="mu">'+SO_HELP.auto[1]+'</div>':V.so==='notif'? notif+'<div class="mu">'+SO_HELP.notif[1]+'</div>':''}`
}
/* «اطلاعات برنامه» (the route is still called backup) */
function backupView() {
  const card=(i,t,body) => `<div class="card"><div class="kv">${ic(i,16)}<b>${t}</b></div><div class="mu">${body}</div></div>`;
  return pageHead('اطلاعات برنامه','home')+
    card('doc','محتوای برنامه',bkSum(S))+
    card('cloud','فضای مصرفی','<span id="stg"></span>'+attTotal())+
    card('history','آخرین پشتیبان',esc(S.lastBackup||'هنوز نگرفته‌اید'))+
    card('sync','همگام‌سازی','فایل پشتیبان را به دستگاه دیگری بفرستید و در آنجا با مراجعه به «تنظیمات ← پشتیبان گیری» دکمه «بازیابی از فایل پشتیبان» را انتخاب کنید.<br>اطلاعات ادغام می شود و چیزی از بین نمی رود.')+
    '<div class="card"><div class="mu"><b style="color:var(--del2)">هشدار مهم:</b> اگر داده های سایت (site data) را از تنظیمات مرورگر پاک کنید، تمامی اطلاعات و داده های برنامه نیز حذف می شود و فقط از طریق فایل های پشتیبان می توانید آنها را بازیابی کنید.<br>در صورتی که پشتیبان چند بخش است، هنگام بازیابی، همه فایل ها را با هم انتخاب کنید.</div></div>'+
    '<button class="b g" style="width:100%;justify-content:center;margin-top:4px" data-a="checkupdate">به روز رسانی</button>'+
    `<div class="mu" style="text-align:center;margin:10px 0">نسخه ${fa(APP_VERSION)}</div>`
}
function attTotal() {
  const all=S.docs.flatMap(d => d.atts||[]),n=all.reduce((s,a) => s+(a.size||0),0);
  return all.length? '<br>پیوست‌ها: '+fa(all.length)+' فایل'+(n? '، '+sizeText(n):''):''
}
