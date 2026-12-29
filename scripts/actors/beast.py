import sys,random; sys.path.insert(0,__import__("os").path.dirname(__file__))
from common import *; from bake import ao,export
KIND=sys.argv[sys.argv.index("--")+1]; random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; V=Vector
# every animal: capsules (from, to, radius, radius[, flatten x]) per part; forward is -y
def legs(fx,fy,bx,by,top,r,knee,hock,foot):
    out=[]
    for s in (1,-1):
        out+=[((s*fx,fy,top),(s*fx,fy-.01,knee),r*1.45,r*.86),((s*fx,fy-.01,knee),(s*fx,fy,.09),r*.80,r*.62),((s*fx,fy-.005,knee),(s*fx,fy-.012,knee),r*.92,r*.92),((s*fx,fy,.09),(s*fx,fy-.02,.05),r*.74,foot),
              ((s*bx,by-.04,top),(s*bx,by-.05,hock+(top-hock)*.45),r*2.0,r*1.35),((s*bx,by-.05,hock+(top-hock)*.45),(s*bx,by+.07,hock),r*1.25,r*.74),((s*bx,by+.07,hock),(s*bx,by+.035,.09),r*.74,r*.62),((s*bx,by+.035,.09),(s*bx,by+.01,.05),r*.74,foot)]
    return out
A={
 "lion":dict(coat="edcf98",tint="c98f4e",voxel=.013,tris=9000,
   body=[((0,-.34,.74),(0,.30,.76),.215,.19),((0,-.38,.70),(0,-.30,.62),.20,.19),((0,.34,.74),(0,.42,.70),.19,.17)]+legs(.135,-.34,.13,.42,.62,.062,.34,.27,.082)+[((s*.135+x,-.44,.045),(s*.135+x,-.45,.04),.032,.03) for s in (1,-1) for x in (-.04,0,.04)],
   neck=[((0,-.40,.86),(0,-.58,1.03),.18,.15)],
   head=[((0,-.62,1.08),(0,-.68,1.08),.155,.145),((0,-.76,1.015),(0,-.82,1.01),.088,.078),((.045,-.80,1.0),(.045,-.84,.995),.052,.048),((-.045,-.80,1.0),(-.045,-.84,.995),.052,.048),((0,-.74,.96),(0,-.81,.945),.055,.042),((0,-.72,1.10),(0,-.83,1.055),.05,.04)],
   tail=[((0,.56,.72),(0,.72,.56),.034,.026),((0,.72,.56),(0,.80,.36),.026,.022),((0,.80,.36),(0,.88,.26),.022,.02)],tuft=((0,.89,.25),.055),
   ears=((.125,-.60,1.215),(.045,.022,.05),18,.4),eyes=(.068,-.795,1.105,.0235),nose=((0,-.885,1.035),(.036,.02,.024)),mouth=True,
   pale=lambda c:max(0,1-((c-V((0,-.86,.98))).length/.13))**.6 if c.y<-.7 else max(0,min(1,(.62-c.z)/.12)) if abs(c.x)<.12 and -.25<c.y<.35 else 0,mane="lion",hoof=False,pivot=((0,-.36,.82),(0,-.58,1.03))),
 "donkey":dict(coat="d9cdbb",tint="8d8073",voxel=.014,tris=8000,
   body=[((0,-.34,.88),(0,.32,.90),.235,.23),((0,-.40,.86),(0,-.36,.76),.20,.18),((0,.36,.92),(0,.44,.88),.215,.19),((0,-.1,.78),(0,.2,.78),.21,.20)]+legs(.125,-.38,.125,.44,.72,.057,.42,.42,.060),
   neck=[((0,-.42,.98),(0,-.66,1.28),.165,.105)],
   head=[((0,-.68,1.35),(0,-.76,1.31),.108,.098),((0,-.76,1.30),(0,-.95,1.12),.09,.068),((0,-.95,1.115),(0,-.99,1.08),.072,.064),((0,-.72,1.25),(0,-.80,1.20),.085,.07)],
   tail=[((0,.62,.98),(0,.70,.78),.030,.022),((0,.70,.78),(0,.71,.60),.022,.02)],tuft=((0,.71,.52),.055),
   ears=((.075,-.655,1.565),(.036,.018,.155),16,.0),eyes=(.082,-.812,1.335,.0245),nostrils=(.032,-1.045,1.105),
   pale=lambda c:max(max(0,min(1,(-c.y-.90)/.07)) if c.z<1.25 else 0,max(0,min(1,(.74-c.z)/.1)) if abs(c.x)<.17 and -.3<c.y<.35 else 0,max(0,1-(V((abs(c.x),c.y,c.z))-V((.085,-.815,1.335))).length/.055)),mane="brush",hoof="4a3f38",pivot=((0,-.42,.98),(0,-.67,1.30))),
 "horse":dict(coat="e4cdb0",tint="8a5636",voxel=.016,tris=9000,
   body=[((0,-.46,1.20),(0,.42,1.22),.285,.27),((0,-.52,1.18),(0,-.50,1.06),.25,.22),((0,.46,1.26),(0,.58,1.20),.27,.235),((0,-.2,1.10),(0,.25,1.12),.255,.235)]+legs(.15,-.50,.15,.58,1.0,.066,.56,.56,.072),
   neck=[((0,-.55,1.34),(0,-.80,1.62),.215,.155),((0,-.80,1.62),(0,-.94,1.84),.155,.115)],
   head=[((0,-.96,1.90),(0,-1.04,1.86),.118,.108),((0,-1.04,1.85),(0,-1.26,1.62),.098,.068),((0,-1.26,1.61),(0,-1.30,1.57),.074,.066),((0,-.98,1.80),(0,-1.08,1.74),.10,.078)],
   tail=[((0,.80,1.30),(0,.92,1.10),.06,.075),((0,.92,1.10),(0,.95,.70),.085,.075),((0,.95,.70),(0,.93,.46),.07,.02)],tailhair=True,
   ears=((.062,-.945,2.055),(.026,.015,.075),10,.0),eyes=(.092,-1.095,1.885,.025),nostrils=(.036,-1.355,1.60),
   pale=lambda c:max(0,min(1,(.36-c.z)/.05)) if c.y>0 or c.x>0 else max(0,1-abs(c.x)/.03) if c.y<-1.02 and c.z>1.6 else 0,mane="fall",hoof="3a2f2a",pivot=((0,-.55,1.36),(0,-.93,1.82))),
 "bull":dict(coat="e8bd62",tint="d29a38",voxel=.014,tris=8000,
   body=[((0,-.38,.84),(0,.34,.84),.25,.225),((0,-.44,.86),(0,-.40,.70),.215,.19),((0,.36,.88),(0,.46,.84),.215,.19),((0,-.42,1.02),(0,-.25,1.02),.12,.10)]+legs(.135,-.40,.13,.46,.68,.060,.38,.38,.066),
   neck=[((0,-.46,.94),(0,-.66,1.12),.20,.145),((0,-.56,.80),(0,-.70,.96),.07,.06)],
   head=[((0,-.72,1.20),(0,-.78,1.17),.125,.115),((0,-.80,1.14),(0,-.94,1.02),.10,.08),((.03,-.95,1.01),(-.03,-.95,1.01),.078,.078)],
   tail=[((0,.64,.96),(0,.72,.72),.028,.022),((0,.72,.72),(0,.73,.44),.022,.018)],tuft=((0,.735,.36),.05),
   ears=((.185,-.70,1.20),(.075,.02,.036),0,.0),eyes=(.103,-.83,1.205,.0235),nostrils=(.036,-1.022,1.025),horns=True,
   pale=lambda c:max(0,min(1,(-c.y-.92)/.06)),mane=None,hoof="8a6a34",pivot=((0,-.46,.94),(0,-.68,1.16))),
 "camel":dict(coat="edd6ae",tint="c49a64",voxel=.019,tris=10000,
   body=[((0,-.50,1.42),(0,.46,1.42),.31,.27),((0,-.56,1.40),(0,-.54,1.24),.25,.22),((0,.50,1.42),(0,.62,1.34),.25,.21),((0,-.02,1.72),(0,.06,1.76),.22,.17),((0,.02,1.88),(0,.05,1.94),.12,.075)]+legs(.165,-.54,.155,.64,1.18,.070,.66,.68,.096),
   neck=[((0,-.62,1.36),(0,-.92,1.30),.20,.145),((0,-.92,1.30),(0,-1.14,1.52),.145,.118),((0,-1.14,1.52),(0,-1.20,1.96),.112,.09)],
   head=[((0,-1.22,2.06),(0,-1.32,2.07),.115,.108),((0,-1.34,2.05),(0,-1.52,1.99),.092,.074),((0,-1.52,1.985),(0,-1.56,1.955),.078,.068),((0,-1.48,1.93),(0,-1.53,1.90),.055,.046)],
   tail=[((0,.80,1.42),(0,.88,1.14),.032,.024),((0,.88,1.14),(0,.88,.98),.024,.02)],tuft=((0,.88,.90),.05),
   ears=((.095,-1.165,2.165),(.030,.018,.05),28,.0),eyes=(.097,-1.37,2.105,.0255),nostrils=(.030,-1.606,2.0),
   pale=lambda c:max(0,min(1,(-c.y-1.45)/.08)) if c.z>1.8 else 0,mane="camel",hoof="8d6f4c",rug=True,pivot=((0,-.92,1.30),(0,-1.20,1.98))),
}
S=A[KIND]
import numpy as np
_b=bmesh.new(); bmesh.ops.create_icosphere(_b,subdivisions=2,radius=1); _b.verts.ensure_lookup_table(); BV=np.array([v.co[:] for v in _b.verts]); BF=np.array([[v.index for v in f.verts] for f in _b.faces]); _b.free()
def caps(vs,fs,a,b,ra,rb):
    a,b=np.array(a,float),np.array(b,float); n=max(2,int(np.linalg.norm(b-a)/(min(ra,rb)*(.22 if max(ra,rb)>.09 else .5)))+1)
    for i in range(n): t=i/(n-1); fs.append(BF+sum(map(len,vs)) if len(vs)<1 else BF+len(vs)*len(BV)); vs.append(BV*(ra+(rb-ra)*t)+a+(b-a)*t)
def solid(name,caps_,m):
    vs,fs=[],[]; [caps(vs,fs,*c) for c in caps_]; me=bpy.data.meshes.new(name); me.from_pydata(np.concatenate(vs).tolist(),[],np.concatenate(fs).tolist()); me.materials.append(m); o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o); [setattr(p,"use_smooth",True) for p in me.polygons]; return o
def merge(name,caps_,m,voxel,smooth,tris,fac=.5):
    o=solid(name,caps_,m); r=o.modifiers.new("r","REMESH"); r.mode="VOXEL"; r.voxel_size=voxel; s=o.modifiers.new("s","SMOOTH"); s.iterations=smooth; s.factor=fac; freeze(o)
    t=sum(len(p.vertices)-2 for p in o.data.polygons)
    if t>tris: d=o.modifiers.new("d","DECIMATE"); d.ratio=tris/t; freeze(o)
    o.data.materials.clear(); o.data.materials.append(m); [setattr(p,"use_smooth",True) for p in o.data.polygons]; return o
def ico(name,c,r,m,sub=3):
    bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=sub,radius=1)
    for v in bm.verts: v.co=V((v.co.x*r[0]+c[0],v.co.y*r[1]+c[1],v.co.z*r[2]+c[2]))
    return obj(name,bm,m)
coat=mat("coat",S["coat"]); manem=mat("mane",{"lion":"7a4423","donkey":"4b4038","horse":"3a2620","camel":"9c7244","bull":"d29a38"}[KIND]); dark=mat("eye","17100d"); white=mat("glint","ffffff")
skin=merge("skin",S["body"]+S["neck"]+S["head"]+S["tail"]*(not S.get("tailhair")),coat,S["voxel"],11,S["tris"])
if KIND=="camel": # little dip behind the brow
    pass
parts=[(skin,None)]
rigid=lambda o,b: parts.append((o,b))
def lock(a,d,l,r,sag=.3):
    a,d=V(a),V(d).normalized(); p=[a+d*l*t+V((0,0,-sag*l*t*t)) for t in (0,.35,.7,1)]; return [(p[0],p[1],r*.8,r),(p[1],p[2],r,r*.72),(p[2],p[3],r*.72,r*.2)]
if S["mane"]=="lion":
    L=[]
    for ring,(y,z,R,l,r) in enumerate(((-.60,1.075,.165,.15,.052),(-.52,1.03,.205,.18,.060),(-.42,.96,.235,.20,.066),(-.33,.88,.235,.18,.066))):
        n=17-ring
        for i in range(n):
            a=(i+.5*(ring%2))/n*math.tau; dx,dz=math.sin(a),math.cos(a)
            if ring>1 and dz>.55 and False: continue
            low=max(0,-dz); L+=lock((dx*R*.80,y,z+dz*R*.92),(dx*(1-.25*low)+random.uniform(-.12,.12),.62-.55*low+random.uniform(-.1,.1),dz*.75-.12),l*(1+.35*low),r*random.uniform(.9,1.1),.35)
    L+=[c for x in (-.05,0,.05) for c in lock((x,-.655,1.215),(x*3,.5,.55),.15,.042,.5)]
    o=merge("mane",L+[((0,-.50,1.0),(0,-.32,.86),.17,.20)],manem,.0125,3,11000,.4); parts.append((o,"blend"))
elif S["mane"]=="brush":
    L=[]
    for i in range(16): t=i/15; c=V((0,-.34,1.16)).lerp(V((0,-.62,1.43)),t); L+=lock(c-V((0,-.02,.05)),(0,.42,.9),.125,.034,.05)
    L+=lock((0,-.70,1.44),(0,-.8,.25),.12,.032,.5)+lock((.02,-.68,1.44),(.2,-.7,.3),.10,.03,.5)
    parts.append((merge("mane",L,manem,.010,2,2600,.4),"blend"))
elif S["mane"]=="fall":
    L=[]
    for i in range(20):
        t=i/19; c=V((0,-.44,1.56)).lerp(V((0,-.72,1.80)),min(1,t*1.6)) if t<.62 else V((0,-.72,1.80)).lerp(V((0,-.90,1.98)),(t-.62)/.38)
        L+=lock(c+V((.02,0,-.05)),(.75,random.uniform(-.15,.25),.45),.30+.05*random.random(),.040,1.15)+lock(c+V((0,.01,-.05)),(.15,.5,.8),.10,.040,.3)
    for x in (-.03,0,.035): L+=lock((x,-.985,2.0),(x*3,-.75,.12),.20,.032,.7)
    parts.append((merge("mane",L,manem,.0115,2,6000,.4),"blend")); L=[]
    for i in range(11): a=i/11*math.tau; x,y=math.cos(a)*.045,math.sin(a)*.05; L+=[((x*.3,.72,1.36),(x,.86+y,1.25),.05,.05),((x,.86+y,1.25),(x*1.5,.94+y*1.2,.90),.046,.048),((x*1.5,.94+y*1.2,.90),(x*1.1,.95+y,.42+random.uniform(-.05,.07)),.044,.012)]
    parts.append((merge("tailhair",L,manem,.0125,2,2400,.4),"tail"))
elif S["mane"]=="camel":
    L=[]
    for i in range(7): a=i/7*math.tau; L+=lock((math.cos(a)*.04,-1.20+math.sin(a)*.045,2.14),(math.cos(a),math.sin(a)+.2,.8),.09,.036,.7)
    for i in range(14): t=i/13; c=V((0,-.98,1.20)).lerp(V((0,-1.25,1.56)),t); L+=[k for x in (-.05,.05) for k in lock(c+V((x,.02,0)),(x*2,-.25,-.8),.17,.038,.2)]
    for i in range(12): a=i/12*math.tau; L+=lock((math.cos(a)*.05,.035+math.sin(a)*.06,1.955),(math.cos(a),math.sin(a),.35),.11,.04,.8)
    parts.append((merge("mane",L,manem,.0135,2,4500,.4),"blend"))
if S.get("tuft"):
    c,r=S["tuft"]; L=[]
    for i in range(6): a=i/6*math.tau; L+=lock((math.cos(a)*.01,c[1]-.01+math.sin(a)*.01,c[2]+.06),(math.cos(a)*.35,math.sin(a)*.35+.05,-1),r*3,r*.55,0)
    parts.append((merge("tuft",L,manem,.010,2,900,.4),"tail"))
ec,er,et,ew=S["ears"]; inner=mat("inner",{"lion":"e8c49a","donkey":"cdb3a0","horse":"b07a5c","camel":"d8b088","bull":"e0b45c"}[KIND])
for s,n in ((1,"l"),(-1,"r")):
    for q,mm,k,dy in ((1,coat,1,0),(0,inner,.72,-.45)):
        o=ico("ear",(0,0,0),(er[0]*k,er[1]*k,er[2]*k),mm)
        for v in o.data.vertices:
            c=v.co; tz=c.z/er[2]
            if KIND!="lion": c.x*=(1-.38*max(0,tz)-.18*max(0,-tz)) if er[2]>er[0] else 1
            if er[0]>er[2]: c.z*=1-.45*max(0,s*c.x/er[0])
            c.y+=dy*er[1]+er[1]*.6*(1-min(1,(c.x/er[0])**2)); v.co=Matrix.Rotation(math.radians(s*et),3,"Y")@c+V((s*ec[0],ec[1],ec[2]))
        parts.append((o,"ear_"+n)); o["ear"]=q
    ex,ey,ez,R=S["eyes"]; out=V((s,-.42 if KIND!="lion" else -1.6,.12)).normalized()
    lid=ico("lid",(s*(ex-.002),ey+R*.10,ez+R*.12),(R*1.10,R*1.22,R*1.26),coat)
    bmm=bmesh.new(); bmm.from_mesh(lid.data); bmesh.ops.bisect_plane(bmm,geom=bmm.verts[:]+bmm.edges[:]+bmm.faces[:],plane_co=(s*ex,ey,ez+R*.78),plane_no=(0,.30,-1),clear_outer=True); bmm.to_mesh(lid.data); bmm.free(); lid["ear"]=1; parts.append((lid,"head"))
    parts+=[(ico("eye",(s*ex,ey,ez),(R*.95,R*1.05,R*1.15),dark),"head"),(ico("glint",tuple(V((s*ex,ey,ez))+out*R*.86+V((0,-R*.25,R*.42))),(R*.24,)*3,white,1),"head")]
    if S.get("nostrils"): x,y,z=S["nostrils"]; parts.append((ico("nostril",(s*x,y,z),(.013,.010,.015),dark,2),"head"))
    if S.get("horns"):
        P=[(s*.09,-.70,1.29),(s*.17,-.70,1.33),(s*.235,-.72,1.40),(s*.245,-.75,1.49)]; parts.append((merge("horn",[(P[i],P[i+1],.034-.009*i,.034-.009*(i+1)) for i in range(3)],mat("horn","f0dcae"),.008,3,500),"head"))
if S.get("nose"):
    parts.append((ico("nose",*S["nose"],mat("nosepad","5a3428")),"head")); parts.append((ico("lip",(0,-.878,.985),(.005,.012,.032),dark,2),"head"))
    for s in (1,-1): parts.append((merge("smile",[((s*.022*i,-.884+.006*i*i,.955-.004*math.sin(i*1.57)),(s*.022*(i+1),-.884+.006*(i+1)**2,.955-.004*math.sin((i+1)*1.57)+.004*i),.005,.004) for i in range(3)],dark,.003,1,300),"head"))
if S["hoof"]:
    hm=mat("hoof",S["hoof"])
    for f in skin.data.polygons:
        if f.center.z<.062: 
            if len(skin.data.materials)<2: skin.data.materials.append(hm)
            f.material_index=1
if S.get("rug"):
    for nm,w,h,off,co in (("rug",.40,1.16,.020,"a8443a"),("rugtrim",.45,1.10,.010,"e0a83c")):
        bm=bmesh.new(); bm.from_mesh(skin.data)
        for co_,no in (((0,.03-w,0),(0,-1,0)),((0,.03+w,0),(0,1,0)),((0,0,h),(0,0,-1))): bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=co_,plane_no=no,clear_outer=True)
        for v in bm.verts:
            if v.co.z>1.86: v.co.z=1.86+(v.co.z-1.86)*.3
        bm.normal_update(); [setattr(v,"co",v.co+v.normal*off) for v in bm.verts]
        # cut the hole the hump stands through
        bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=(0,0,1.80),plane_no=(0,0,1),clear_outer=True)
        o=obj(nm,bm); o.data.materials.clear(); o.data.materials.append(mat(nm,co)); m=o.modifiers.new("s","SOLIDIFY"); m.thickness=.016; m.offset=1; freeze(o); [setattr(p,"use_smooth",True) for p in o.data.polygons]; parts.append((o,"body"))
# --- skeleton
ad=bpy.data.armatures.new("rig"); arm=bpy.data.objects.new("rig",ad); bpy.context.collection.objects.link(arm); active(arm); bpy.ops.object.mode_set(mode="EDIT")
def bone(n,a,b,p=None):
    e=ad.edit_bones.new(n); e.head=a; e.tail=b; e.roll=0
    if p: e.parent=ad.edit_bones[p]
nb,hb=V(S["pivot"][0]),V(S["pivot"][1]); tb=V(S["tail"][0][0]); tm=V(S["tail"][-1][0] if len(S["tail"])>1 else S["tail"][0][1])
bone("body",(0,.1,.8),(0,-.2,.8)); bone("neck",nb,hb,"body"); bone("head",hb,hb+V((0,-.2,-.05)),"neck"); bone("tail",tb,tm,"body"); bone("tail2",tm,tm+V((0,.02,-.15)),"tail")
for s,n in ((1,"l"),(-1,"r")):
    c=V((s*ec[0],ec[1],ec[2])); base=c-Matrix.Rotation(math.radians(s*et),3,"Y")@V((0,0,er[2]*.85)) if er[2]>=er[0] else c-V((s*er[0]*.85,0,0)); bone("ear_"+n,base,c+(c-base)*.5,"head")
bpy.ops.object.mode_set(mode="OBJECT")
def segd(c,q):
    a,b,ra,rb=V(q[0]),V(q[1]),q[2],q[3]; d=b-a; t=max(0,min(1,(c-a).dot(d)/max(1e-9,d.length_squared))); return (c-a-d*t).length-(ra+(rb-ra)*t)
def weigh(c):
    if tb.y-.03<c.y and segd(c,(tb,tm,.05,.05))<.0+(.03 if c.y>tb.y+.03 else 0) or (c.y>tb.y+.05): t=max(0,min(1,(tm.z+.06-c.z)/.12)); return {"tail":1-t,"tail2":t}
    d={k:min(segd(c,q) for q in S[k]) for k in ("body","neck","head")}; lo=min(d.values()); w={k:math.exp(-((x-lo)/.045)**2) for k,x in d.items()}; t=sum(w.values()); return {k:x/t for k,x in w.items()}
objs=[]
for o,b in parts:
    gs={}
    for v in o.data.vertices:
        w=weigh(v.co) if b in (None,"blend") else ({"tail":max(0,min(1,(v.co.z-tm.z+.1)/.2)),"tail2":1-max(0,min(1,(v.co.z-tm.z+.1)/.2))} if b=="tail" else {b:1})
        for n,x in w.items():
            if x>.01:
                if n not in gs: gs[n]=o.vertex_groups.new(name=n)
                gs[n].add([v.index],x,"REPLACE")
    objs.append(o)
for i,(o,b) in enumerate(parts):
    if o.name.split(".")[0] in ("skin","mane","tailhair","rug"): ao(o,(.62,.50,.56))
hx=lambda h:[((c/255+.055)/1.055)**2.4 for c in bytes.fromhex(h)]; k=[a/b for a,b in zip(hx(S["tint"]),hx(S["coat"]))]
for o,b in parts:
    if "Shade" not in o.data.color_attributes: a=o.data.color_attributes.new("Shade","FLOAT_COLOR","POINT"); [setattr(d,"color",(1,1,1,1)) for d in a.data]; o.data.color_attributes.active_color=a
    if o is skin or o.get("ear")==1:
        hoofv={i for p in o.data.polygons if p.material_index==1 for i in p.vertices}
        for v,d in zip(o.data.vertices,o.data.color_attributes["Shade"].data):
            if v.index in hoofv: continue
            p=S["pale"](v.co) if o is skin else 0; p=p*p*(3-2*p); mott=1+.07*math.sin(v.co.y*23+v.co.x*17)*math.sin(v.co.z*19+v.co.y*7); d.color=(*[min(1,c*(q+(1-q)*p)*(mott if p<.5 else 1)) for c,q in zip(d.color,k)],1)
active(objs[0]); [o.select_set(True) for o in objs]; bpy.ops.object.join(); M=bpy.context.object; M.name=KIND; M.modifiers.clear(); M.modifiers.new("a","ARMATURE").object=arm; M.parent=arm
# --- resting loop
sc.render.fps=24; L=240; pb=arm.pose.bones
for b in pb: b.rotation_mode="QUATERNION"
def rot(n,f,x=0,y=0,z=0):
    b=pb[n]; R=b.bone.matrix_local.to_3x3(); q=Matrix.Rotation(math.radians(z),3,"Z")@Matrix.Rotation(math.radians(y),3,"Y")@Matrix.Rotation(math.radians(x),3,"X"); b.rotation_quaternion=(R.inverted()@q@R).to_quaternion(); b.keyframe_insert("rotation_quaternion",frame=f)
for n,ks in {"neck":[(1,0),(60,3,0,7),(120,-2,0,9),(180,2,0,-6),(L+1,0)],"head":[(1,0),(64,4,2,8),(112,-3,3,9),(150,6,0,2),(186,0,-2,-9),(L+1,0)],
  "tail":[(1,0),(40,-6,0,12),(70,-3,0,-12),(100,-8,0,10),(160,0,0,-8),(L+1,0)],"tail2":[(1,0),(48,-10,0,16),(78,4,0,-18),(108,-12,0,14),(170,0,0,-10),(L+1,0)],
  "ear_l":[(1,0),(80,0),(86,0,0,-24),(94,0),(100,0,0,-18),(108,0),(L+1,0)],"ear_r":[(1,0),(150,0),(156,0,0,24),(165,0),(L+1,0)]}.items():
    for f,*r in ks: rot(n,f,*r)
for f in range(1,L+2,10): pb["body"].scale=(1+.006*math.sin(f/L*math.tau*3),1,1+.004*math.sin(f/L*math.tau*3)); pb["body"].keyframe_insert("scale",frame=f)
a=arm.animation_data.action; a.name="idle"; t=arm.animation_data.nla_tracks.new(); t.name="idle"; t.strips.new("idle",1,a); arm.animation_data.action=None
print("FIG",KIND,"tris",sum(len(p.vertices)-2 for p in M.data.polygons)); bpy.ops.wm.save_as_mainfile(filepath=ROOT+f"work/{KIND}.blend")
export([M,arm],KIND+".glb")
for m in M.data.materials: # show the painted coat in the preview
    n=m.node_tree; b=n.nodes["Principled BSDF"]; a=n.nodes.new("ShaderNodeVertexColor"); a.layer_name="Shade"; x=n.nodes.new("ShaderNodeVectorMath"); x.operation="MULTIPLY"; x.inputs[0].default_value=b.inputs["Base Color"].default_value[:3]; n.links.new(a.outputs[0],x.inputs[1]); n.links.new(x.outputs[0],b.inputs["Base Color"])
sc.frame_set(1); z=hb.z; shoot(ROOT+f"work/{KIND}_",[((3.6*z,-2.9*z,1.15*z),(0,-.12*z,.56*z),72),((1.25,hb.y-1.7,z+.12),(0,hb.y-.12,z-.02),58),((-2.8*z,3.6*z,1.5*z),(0,-.05,.58*z),72)],(520,760))
