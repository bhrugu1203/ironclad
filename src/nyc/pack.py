"""Create the ODbL city data. Run after extract.py from the same directory."""
import json, gzip, struct, math, random, re, collections
import shapely as shp
from shapely.ops import polygonize,unary_union
random.seed(17)
corners=shp.box(-14000,-16000,25500,25000)
c=[shp.LineString(json.loads(l)[2]) for l in open('raw.jsonl') if l.startswith('["c"')]
ps=sorted(list(polygonize(unary_union([corners.boundary,*c]))),key=lambda p:-p.area)
ocean=next(p for p in ps if p.contains(shp.Point(-2600,0)))
manhattan=next(p for p in ps if p.contains(shp.Point(0,0)))
shp.prepare(manhattan)
data=bytearray()
counts=collections.Counter()
def write(k,style,h,pts):
    if pts[0]==pts[-1]:pts=pts[:-1]
    if len(pts)<(2 if k in 'rta' else 3):return
    cx=round((max(x for x,y in pts)+min(x for x,y in pts))*.5)
    cz=round((max(y for x,y in pts)+min(y for x,y in pts))*.5)
    if not -13999<=cx<=25500 or not -16000<=cz<=25000:return
    wide=k=='c'
    data.extend(struct.pack('<BBHhhH',ord(k),style,round(h*10),cx,cz,len(pts)))
    scale=1 if wide else 4
    coords=[round((a-c)*scale) for p in pts for a,c in zip(p,(cx,cz))]
    data.extend(struct.pack('<%dh'%len(coords),*coords));counts[k]+=1
land=shp.difference(corners,ocean)
for poly in shp.get_parts(land):
    if poly.area>3000:write('c',0,0,list(poly.simplify(3.1).exterior.coords))
# Land contains the large island coastlines. Explicit lakes are kept separately.
def num(s,default):
    if not s:return default
    m=re.search(r'[0-9]+(?:\.[0-9]+)?',s)
    if not m:return default
    return float(m[0])*(.3048 if ('ft' in s or "'" in s) else 1)
skip=['Brooklyn Bridge','Manhattan Bridge','Williamsburg Bridge','Queensboro Bridge','George Washington Bridge']
for line in open('raw.jsonl'):
    k,props,points=json.loads(line)
    if k=='c':continue
    x,z=points[0]
    if not -10500<x<25300 or not -14900<z<22600:continue
    near=-2000<x<2000 and -6000<z<7100
    if k=='b':
        h,levels,typ,name=props
        if name in ('Statue of Liberty','Empire State Building','One World Trade Center','Chrysler Building','30 Hudson Yards','One Vanderbilt'):continue
        height=num(h,num(levels,random.uniform(2,6))*3.35)
        if height<3 or height>595:continue
        if not near and height<49 and not shp.contains_xy(manhattan,x,z):
            chance=.21 if -4800<x<5000 and -4400<z<8500 else .008
            if random.random()>chance: continue
        if len(points)<4:continue
        pg=shp.Polygon(points)
        if pg.area<43:continue
        shape=pg.simplify(1 if near else 2.4)
        if len(shape.exterior.coords)>15:shape=shape.simplify(3.5)
        coords=list(shape.exterior.coords)
        if len(coords)>52 or shape.area<35:continue
        if not shape.exterior.is_ccw:coords.reverse()
        if (abs(x-1093)<62 and abs(z-207)<56 and height>150):continue
        if height>120:style=random.choice([0,0,0,1,3,4,4,4])
        elif height>48:style=random.choice([0,1,1,2,3,3,4,5])
        else:style=random.choice([1,2,2,2,3,5,5])
        write(k,style,height,coords)
    elif k=='r':
        kind,lanes,name,bridge,tunnel=props
        if tunnel or (bridge and any(q in name for q in skip)):continue
        if kind in ('residential','unclassified','living_street','tertiary','pedestrian') and not (-5300<x<6300 and -13200<z<9000):continue
        width=max(5,min(27,num(lanes,2)*3.1+2.5))
        if kind in ('motorway','trunk','primary','secondary'):width=max(width,12)
        if 'Avenue' in name and near:width=max(width,16)
        write(k,1 if bridge else 0,width,list(shp.LineString(points).simplify(1.4).coords))
    elif k in 'pw':
        if len(points)<4 or points[0]!=points[-1]:continue
        pg=shp.Polygon(points)
        if pg.area>(300 if near else 5500):
            write(k,int(props=='Central Park'),0,list(pg.simplify(1.7 if near else 5).exterior.coords))
    elif k in 'ta':
        write(k,0,5 if k=='t' else 39,list(shp.LineString(points).simplify(3).coords))
print(counts,len(data))
open('nyc.bin.gz','wb').write(gzip.compress(bytes(data),compresslevel=9,mtime=0))
