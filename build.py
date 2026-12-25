"""python3 build.py -> dist/index.html : one self-contained file made from the modules (opens by tapping)."""
import os,re
os.chdir(os.path.dirname(os.path.abspath(__file__)))
rd=lambda f:open(f,encoding='utf-8').read()
h=rd('index.html')
css='\n'.join(rd(f) for f in re.findall(r'<link rel="stylesheet" href="(css/[^"]+)">',h)).replace('url(../vendor/','url(vendor/')
js=''.join(rd(f).rstrip('\n')+'\n' for f in re.findall(r'<script src="(js/[^"]+)"></script>',h))
h=re.sub(r'(<link rel="stylesheet" href="css/[^"]+">\n?)+',lambda m:'<style>'+css+'</style>\n',h,count=1)
h=re.sub(r'(<script src="js/[^"]+"></script>\n?)+',lambda m:'<script>'+js+'</script>\n',h,count=1)
os.makedirs('dist',exist_ok=True);open('dist/index.html','w',encoding='utf-8').write(h)
