
const esc=s => String(s??'').replace(/[&<>"']/g,c => ({ '&': '&amp;','<': '&lt;','>': '&gt;','"': '&quot;',"'": '&#39;' }[c]));
const rx=s => s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const nrm=s => String(s).replace(/[۰-۹]/g,c => '۰۱۲۳۴۵۶۷۸۹'.indexOf(c)).replace(/[٠-٩]/g,c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c));
/* Persian digits and «ی» for text that is brought in, saved or printed. Web links, e-mail addresses and
   Latin words (with a number right after them, as in «ISO 9001») are left exactly as they are. */
function faClean(s) {
  let latin=false;
  return String(s??'').split(/(\s+)/).map(w => {
    if(!w.trim()) return w;
    if(/:\/\/|^www\.|@|\.(com|ir|org|net)\b/i.test(w)) { latin=false; return w }
    const has=/[A-Za-z]/.test(w),keep=has||(latin&&/^[0-9.\-:\/]+$/.test(w));
    latin=has;
    const t=w.replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/ة/g,'ه');
    return keep? t:t.replace(/[0-9]/g,c => '۰۱۲۳۴۵۶۷۸۹'[c]).replace(/[٠-٩]/g,c => '۰۱۲۳۴۵۶۷۸۹'['٠١٢٣٤٥٦٧٨٩'.indexOf(c)])
  }).join('')
}
const faDoc=d => Object.assign({},d,{ title: faClean(d.title),text: faClean(d.text),source: faClean(d.source) });
// Search-only Persian/Arabic normalization. Original legal wording is never modified.
const normFa0=s => String(s??'').normalize('NFKC')
  .replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/[ۀة]/g,'ه')
  .replace(/[أإٱآ]/g,'ا').replace(/[ؤ]/g,'و').replace(/[ئ]/g,'ی')
  .replace(/[ًٌٍَُِّْٰـ]/g,'').replace(/[‌‍‎‏]/g,' ')
  .replace(/[ـ]/g,'').replace(/هی[یا]ت/g,'هییت').replace(/مس[یو]ول/g,'مسیول').replace(/[٠-٩]/g,c => String('٠١٢٣٤٥٦٧٨٩'.indexOf(c)))
  .replace(/[۰-۹]/g,c => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(c)))
  .replace(/[ۖ-ۭ]/g,'').replace(/[،؛:,.!?؟()[\]{}«»"'“”‘’ـ/\|_\-]/g,' ')
  .replace(/\s+/g,' ').trim();
const memoS=f => {
  const m=new Map();
  let z=0;
  const g=s => {
    let r=m.get(s);
    if(r===undefined) {
      r=f(s);
      z+=s.length+r.length;
      if(z>12e6) {
        m.clear();
        z=0
      }
      m.set(s,r)
    }
    return r
  };
  g.clear=() => {
    m.clear();
    z=0
  };
  return g
};
const nf0=memoS(normFa0),normFa=s => nf0(String(s??'')),nsp=memoS(s => s.replace(/\s/g,''));
const searchHas=(hay,q) => {
  const h=normFa(hay),n=normFa(q);
  return !!n&&(h.includes(n)||nsp(h).includes(nsp(n)))
};
const fa=s => String(s).replace(/\d/g,d => '۰۱۲۳۴۵۶۷۸۹'[d]);
function toast(m) {
  const t=$('#toast');
  t.textContent=m;
  t.style.display='block';
  clearTimeout(toast.t);
  toast.t=setTimeout(() => t.style.display='none',2800)
}
