
const esc=s => String(s??'').replace(/[&<>"']/g,c => ({ '&': '&amp;','<': '&lt;','>': '&gt;','"': '&quot;',"'": '&#39;' }[c]));
const rx=s => s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const nrm=s => String(s).replace(/[۰-۹]/g,c => '۰۱۲۳۴۵۶۷۸۹'.indexOf(c)).replace(/[٠-٩]/g,c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c));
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
