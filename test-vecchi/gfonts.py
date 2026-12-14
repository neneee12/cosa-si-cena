import re,sys,urllib.request
fam,weights,prefix,outdir=sys.argv[1],sys.argv[2],sys.argv[3],sys.argv[4]
url="https://fonts.googleapis.com/css2?family=%s:wght@%s&display=swap"%(fam.replace(' ','+'),weights)
req=urllib.request.Request(url,headers={"User-Agent":"Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15"})
css=urllib.request.urlopen(req).read().decode()
out=[];seen={}
for b in re.findall(r"/\* latin \*/\s*@font-face \{(.*?)\}",css,re.S):
    w=re.search(r"font-weight: (\d+)",b).group(1);u=re.search(r"url\((.*?)\)",b).group(1);ur=re.search(r"unicode-range: (.*?);",b).group(1)
    if u not in seen:
        seen[u]="%s-%s.woff2"%(prefix,w); urllib.request.urlretrieve(u,outdir+"/"+seen[u])
    n=seen[u]
    out.append("@font-face{font-family:'%s';font-style:normal;font-weight:%s;font-display:swap;src:url(fonts/%s) format('woff2');unicode-range:%s}"%(fam,w,n,ur))
print("\n".join(out))
