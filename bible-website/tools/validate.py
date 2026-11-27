"""Validate /data/<translation>/*.json against the standard 66-book Protestant structure.
Usage: python3 tools/validate.py [kjv]"""
import json,sys,os
t=sys.argv[1] if len(sys.argv)>1 else 'kjv'
root=os.path.join(os.path.dirname(__file__),'..','data')
man=json.load(open(os.path.join(root,'books.json')))['books']
bad=0;tv=0;tc=0
for b in man:
    p=os.path.join(root,t,b['slug']+'.json')
    if not os.path.exists(p): print('MISSING',b['name']);bad+=1;continue
    ch=json.load(open(p))['chapters']
    counts=[len(c) for c in ch]
    if counts!=b['counts'] or any((not v.strip()) for c in ch for v in c):
        print('MISMATCH',b['name']);bad+=1
    tv+=sum(counts);tc+=len(ch)
print(f'{len(man)} books, {tc} chapters, {tv} verses, problems: {bad}')
print('OK' if bad==0 and tc==1189 and tv==31102 else 'INCOMPLETE')
