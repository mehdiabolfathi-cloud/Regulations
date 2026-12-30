/* ---------- state ---------- */
let V={
  page: 'home',
  st: [],
  sy: {},
  hs: true,
  menu: false,
  doc: null,
  q: '',
  type: '',
  cat: '',
  ds: '',
  mv: false,
  smv: false,
  act: null,
  on: {},
  wn: false,
  feat: false,
  ts: {},
  fr: null,
  edit: null,
  pf: {},
  rm: [],
  sa: '',
  sb: '',
  dq: '',
  msort: 'new',
  rk: '',
  rq: '',
  rPick: '',
  aq: { t: '',n: '',src: '',fromMonth: '',fromYear: '',toMonth: '',toYear: '',dateKind: 'doc',types: [] },
  aqApplied: null,
  mselected: [],
  mcat: '',
  mmv: false,
  msel: false,
  mdd: false,
  msd: false,
  mq: '',
  mas: 'new',
  smq: '',
  msdel: []
};
const root=document.documentElement;
const curTheme=() => S.theme||(matchMedia('(prefers-color-scheme:dark)').matches? 'dark':'light');
const isDark=() => curTheme()!=='light';
const THEMES=[['light','روز','sun'],['dark','شب','moon'],['black','تاریک','dark']];
const nextTheme=() => {
  const o=['light','dark','black'];
  return o[(o.indexOf(curTheme())+1)%3]
};
function theme() { root.classList.toggle('jst',!!S.justify); if(S.theme) root.setAttribute('data-theme',S.theme); else root.removeAttribute('data-theme') }
const FONTS={
  '': ['پیش‌فرض','Tahoma,Arial,sans-serif'],
  vazir: ['وزیرمتن',"'QV Vazirmatn','Vazirmatn',Tahoma,Arial,sans-serif"],
  naskh: ['نسخ',"'QV Naskh','Noto Naskh Arabic','Noto Serif Arabic','Times New Roman',serif"],
  sans: ['نوتو سنس',"'QV Sans','Noto Sans Arabic',Arial,sans-serif"],
  amiri: ['امیری',"'QV Amiri','Amiri','Noto Naskh Arabic','Times New Roman',serif"]
};
const GF_LOCAL={ vazir: 'QV Vazirmatn',naskh: 'QV Naskh',sans: 'QV Sans',amiri: 'QV Amiri' },
  GF_NAME={ vazir: 'Vazirmatn',naskh: 'Noto Naskh Arabic',sans: 'Noto Sans Arabic',amiri: 'Amiri' };
let gfLoaded=false;
function loadGF() {
  if(gfLoaded) return;
  gfLoaded=true;
  const l=document.createElement('link');
  l.rel='stylesheet';
  l.href='https://fonts.googleapis.com/css2?family=Amiri&family=Noto+Naskh+Arabic&family=Noto+Sans+Arabic&family=Pacifico&family=Vazirmatn&display=swap';
  document.head.appendChild(l)
}
async function fontOk(f) { try { return (await document.fonts.load('16px "'+f+'"','ابج')).length>0 } catch(e) { return false } }
/* local font files (vendor/fonts) first; the Google Fonts stylesheet is requested only when a local file is missing */
async function checkFont(v) {
  const lf=GF_LOCAL[v];
  if(!lf||!document.fonts||!document.fonts.load) return true;
  if(await fontOk(lf)) return true;
  loadGF();
  return await fontOk(GF_NAME[v])
}
const applyFont=() => {
  const ff=(FONTS[S.font||'']||FONTS[''])[1];
  root.style.setProperty('--ff',ff);
  root.style.setProperty('--zoom',String((+S.zoom||16)/16));
  if(document.body) document.body.style.fontFamily=ff;
  const app=document.getElementById('app');
  if(app) app.style.fontFamily=ff;
};
theme();
applyFont();
