import osmium as osm, math, collections, json
from math import cos,sin,pi
angle=29*pi/180
def xy(lon,lat):
    x=(lon+73.9855)*84415; y=(lat-40.758)*111070
    return round(x*cos(angle)-y*sin(angle),1),round(-x*sin(angle)-y*cos(angle),1)
def accept(lon,lat):
    return -74.22<lon<-73.68 and 40.49<lat<40.944
def kind(t):
    if t.get('natural')=='coastline':return 'c'
    if 'highway' in t and t['highway'] in ('motorway','motorway_link','trunk','trunk_link','primary','primary_link','secondary','secondary_link','tertiary','tertiary_link','residential','unclassified','living_street','pedestrian','road'):return 'r'
    if t.get('railway') in ('rail','subway','light_rail') and 'tunnel' not in t:return 't'
    if t.get('leisure') in ('park','garden','playground','pitch','golf_course') or t.get('natural') in ('wood','grassland') or t.get('landuse') in ('grass','forest','recreation_ground','cemetery'):return 'p'
    if t.get('natural')=='water':return 'w'
    if 'building' in t:return 'b'
    if t.get('aeroway') in ('runway','taxiway'):return 'a'
class Collect(osm.SimpleHandler):
    def __init__(self):
        super().__init__(); self.stats=collections.Counter()
    def way(self,w):
        t=w.tags
        k=kind(t)
        if k is None or not len(w.nodes):return
        a=w.nodes[0]
        if not a.location.valid() or (k!='c' and not accept(a.lon,a.lat)):return
        if k=='b' and (t['building'] in ['shed','roof','garage','garages','carport','hut']):return
        pts=[xy(n.lon,n.lat) for n in w.nodes if n.location.valid()]
        if len(pts)<2:return
        if k=='b':
            h=t.get('height');l=t.get('building:levels')
            if h:self.stats['height']+=1
            if l:self.stats['levels']+=1
            props=[h,l,t.get('building'),t.get('name','') if h else '']
        elif k=='r':props=[t.get('highway'),t.get('lanes'),t.get('name',''),t.get('bridge'),t.get('tunnel')]
        else:props=t.get('name','')
        self.stats[k]+=1
        f.write(json.dumps([k,props,pts],separators=(',',':'))+'\n')
with open('raw.jsonl','w') as f:
    c=Collect();c.apply_file('nyc.pbf',locations=True,idx='flex_mem');print(c.stats)
