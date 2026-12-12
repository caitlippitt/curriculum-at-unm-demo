#!/usr/bin/env python3
"""Build a narrow catalog-listing publication projection, never raw curriculum exports."""
import json, pathlib, collections, re
from argparse import ArgumentParser
p=ArgumentParser();p.add_argument('--data',type=pathlib.Path,required=True);p.add_argument('--out',type=pathlib.Path,required=True);args=p.parse_args()
d=json.loads((args.data/'atlas-data.json').read_text());review=json.loads((args.data/'course-display-review.json').read_text())['review']
campuses=['Main Campus','Gallup Campus','Los Alamos Campus','Taos Campus','Valencia Campus','Health Sciences Center Branch Campus (Rio Rancho)','Not recorded']
labels=['Main + North Campus','UNM-Gallup','UNM-Los Alamos','UNM-Taos','UNM-Valencia','Health Sciences Rio Rancho','Campus not recorded']
categories=['Associate degree','Bachelor’s degree','Graduate/professional degree','Education specialist','Undergraduate minor','Graduate minor','Undergraduate certificate','Graduate certificate','Shared-credit pathway','Dual-degree pathway','University-wide requirement','Concentration']
urls=['https://registrar.unm.edu/UNM%20Catalog/','https://www.gallup.unm.edu/academics/catalog.html','https://losalamos.unm.edu/academics/academic-catalog.html','https://taos.unm.edu/academic-programs/academic-catalog/','https://valencia.unm.edu/academics/catalog/index.html','https://registrar.unm.edu/UNM%20Catalog/','https://registrar.unm.edu/UNM%20Catalog/']
records=[];lookup={};years={};purl=re.compile(r'https://unm\.kuali\.co/api/v1/catalog/program/([a-f0-9]{24})/([A-Za-z0-9_-]+)\Z')
def membership(s):
    out=set()
    for c in s.split(','):
        c=c.strip()
        if c in ['Health Sciences Center (Albuquerque)','School of Law']: c='Main Campus'
        elif c.endswith(' Branch Campus'): c=c.replace(' Branch Campus',' Campus')
        if c: out.add(campuses.index(c) if c in campuses else 6)
    return out or {6}
for y in ('2023','2024','2025','2026'):
    g=d['years'][y];ids=[];identities=set();catalogids={}
    for typ in ['Programs','Concentrations']:
        for r in g[typ]:
            assert r[13]==('Exact published record and revision match' if typ=='Programs' else 'Exact published specialization and parent match')
            m=purl.fullmatch(r[12]);assert m and r[5] in campuses[:5] and r[11] in categories
            c=campuses.index(r[5]);cat=categories.index(r[11]);parent=r[14] if typ=='Concentrations' else '';pid=m[2]
            key=(c,pid,r[2] if typ=='Concentrations' else '')
            assert key not in identities,(y,key);identities.add(key)
            if c in catalogids: assert catalogids[c]==m[1]
            else:catalogids[c]=m[1]
            # Titles and parent titles only from the reconciled published catalog projection.
            row=(c,cat,r[2],parent,pid)
            if row not in lookup:lookup[row]=len(records);records.append(row)
            ids.append(lookup[row])
    assert set(catalogids)==set(range(5))
    excluded=set(review[y]['exclude']);courses=[r for r in g['Courses'] if r[0] not in excluded];assert len(courses)==len(g['Courses'])-len(excluded)
    counts=[0]*len(campuses)
    for r in courses:
        for c in membership(r[5]):counts[c]+=1
    years[y]={'listings':ids,'courseTotal':len(courses),'courseCampus':counts,'catalogs':{str(k):v for k,v in catalogids.items()},'timingReview':len(review[y]['timing_review'])}
    assert len(g['Programs'])==d['meta']['officialCounts'][y]['programs'] and len(g['Concentrations'])==d['meta']['officialCounts'][y]['concentrations']
    print(y,len(g['Programs']),len(g['Concentrations']),len(courses),counts)
out={'version':1,'sourceDate':'2026-12-09','campuses':labels,'categories':categories,'catalogLinks':urls,'rows':records,'years':years,'earlier':{'2021':'Central summary only','2022':'Partial archive; central summary available'},'coverage':{'listings':'Reconciled published program and embedded concentration identities','courses':'Reconstructed course records; published course indexes not yet reconciled'}}
args.out.write_text('/* Published catalog listing labels; course counts are provisional aggregates. No requirement text or raw institutional records. */\nwindow.AtlasHistoricalInventory='+json.dumps(out,ensure_ascii=True,separators=(',',':')).replace('<','\\u003c').replace('>','\\u003e').replace('&','\\u0026')+';\n')
print('unique label rows',len(records),'bytes',args.out.stat().st_size)
