import sys,random; sys.path.insert(0,__import__("os").path.dirname(__file__))
from common import *; from bake import ao,export
from mathutils import noise
KIND=sys.argv[sys.argv.index("--")+1]; n=int(KIND[-1]); random.seed(n*11); V=Vector
bpy.ops.wm.read_factory_settings(use_empty=True); D=bpy.data.objects
M={k:mat(k,c) for k,c in dict(wall="e6cfa6",timber="7a5234",dark="33241c",glow="4a3524",awning="b5573f",leaf="6f9a45",pot="b8693f",step="cdb68e",bloom="d9607a").items()}
def box(c,s,m,bev=0,rot=None,name="b"):
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); bmesh.ops.scale(bm,vec=s,verts=bm.verts)
    if bev: bmesh.ops.bevel(bm,geom=bm.edges[:],offset=bev,segments=2,profile=.6,affect="EDGES")
    if rot: bmesh.ops.rotate(bm,cent=(0,0,0),matrix=Matrix.Rotation(rot[0],3,rot[1]),verts=bm.verts)
    bmesh.ops.translate(bm,vec=c,verts=bm.verts); return obj(name,bm,m)
def arch(x,z,w,h,y,depth,round_=True):
    """A cutter shaped like an arched opening."""
    P=[(-w/2,0),(w/2,0)]+([(w/2*math.cos(a),h-w/2+w/2*math.sin(a)) for a in (math.pi*i/10 for i in range(11))] if round_ else [(w/2,h),(-w/2,h)])
    bm=bmesh.new(); a=[bm.verts.new((x+p,y-.3,z+q)) for p,q in P]; b=[bm.verts.new((x+p,y+depth,z+q)) for p,q in P]; k=len(P); bm.faces.new(a); bm.faces.new(b[::-1])
    for i in range(k): bm.faces.new((a[i],b[i],b[(i+1)%k],a[(i+1)%k]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); return obj("cut",bm)
def cut(o,c,op="DIFFERENCE"): m=o.modifiers.new("b","BOOLEAN"); m.operation=op; m.solver="EXACT"; m.object=c; freeze(o); D.remove(c)
def roof(c,w,d,h=.24,t=.17): return box((c[0],c[1],c[2]),(w-2*t,d-2*t,h*2),None,name="cut")
def rod(a,b,r,m,seg=8):
    a,b=V(a),V(b); q=(b-a).to_track_quat("Z","Y").to_matrix(); return obj("rod",tube([(a,q.col[0]*r,q.col[1]*r),(b,q.col[0]*r*.9,q.col[1]*r*.9)],seg),m)
W,DP,HT={1:(3.7,3.1,2.75),2:(3.2,3.0,2.55),3:(4.2,3.2,2.6)}[n]; F=-DP/2; body=[]; bits=[]; roofs=[(0,0,HT+.27,W,DP)]
body.append(box((0,0,HT/2-.2),(W,DP,HT+.4),M["wall"])); 
wall=body[0]
def add(c,s): cut(wall,box(c,s,None,name="cut"),"UNION")
add((0,0,HT+.12),(W+.10,DP+.10,.30))
if n==1: add((W*.20,DP*.13,HT+.95),(W*.55,DP*.70,1.9)); add((W*.20,DP*.13,HT+1.92),(W*.55+.1,DP*.70+.1,.26)); roofs.append((W*.20,DP*.13,HT+2.05,W*.55,DP*.70))
if n==3: add((W*.5+.75,.25,.95),(1.7,2.3,2.7)); add((W*.5+.75,.25,2.27),(1.8,2.4,.24)); roofs.append((W*.5+.75,.25,2.4,1.7,2.3))
if n==2:
    bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=32,v_segments=20,radius=1); [setattr(v,"co",V((v.co.x*1.12,v.co.y*1.08,HT+.02+max(0,v.co.z)*1.02))) for v in bm.verts]; dome=obj("dome",bm)
for x,y,z,w,d in roofs: cut(wall,roof((x,y,z),w,d))
# buttressed foot, like hand-smoothed mud plaster
door=(-W*.22,.0,.98,1.92); wins={1:[(W*.12,1.25,.46,.72),(W*.34,1.25,.46,.72),(W*.20,HT+.75,.50,.80)],2:[(W*.24,1.2,.55,.75)],3:[(W*.10,1.2,.48,.74),(W*.33,1.2,.48,.74),(W*.5+.75,1.05,.5,.7)]}[n]
fy=lambda x,z: (DP*.13-DP*.35 if n==1 and z>HT else .25-1.15 if n==3 and x>W*.5 else F)
cut(wall,arch(door[0],-.3,door[2],door[3]+.3,F,.34))
for x,z,w,h in wins: cut(wall,arch(x,z,w,h,fy(x,z),.24))
r=wall.modifiers.new("r","REMESH"); r.mode="VOXEL"; r.voxel_size=.055; s=wall.modifiers.new("s","SMOOTH"); s.iterations=3; s.factor=.5; freeze(wall)
NR=[v.normal.copy() for v in wall.data.vertices]
for v,nr in zip(wall.data.vertices,NR):
    c=v.co; k=noise.noise(c*1.1)*.035+noise.noise(c*3.1)*.012; foot=max(0,1-max(0,c.z)/.5)**2*.10; d=V((c.x/W,c.y/DP,0)); d=d.normalized() if d.length>.01 else V((0,0,0)); v.co=c+nr*k+(d*foot if abs(nr.z)<.7 else V((0,0,0)))
if n==2: cut(wall,dome,"UNION") if False else None
t=sum(len(p.vertices)-2 for p in wall.data.polygons); m=wall.modifiers.new("d","DECIMATE"); m.ratio=min(1,4200/t); freeze(wall); wall.data.materials.clear(); wall.data.materials.append(M["wall"])
bm=bmesh.new(); bm.from_mesh(wall.data); bmesh.ops.delete(bm,geom=[f for f in bm.faces if f.calc_center_median().z<-.3],context="FACES"); bm.to_mesh(wall.data); bm.free()
walls=[wall]
if n==2: dome.data.materials.clear(); dome.data.materials.append(M["wall"]); walls.append(dome); bits.append(obj("knob",tube([((0,0,HT+1.0),(.10,0,0),(0,.10,0)),((0,0,HT+1.12),(.07,0,0),(0,.07,0)),((0,0,HT+1.24),(.01,0,0),(0,.01,0))],10),M["timber"]))
# door, lintel, shutters
bits+=[box((door[0],F+.26,door[3]/2),(door[2]+.1,.06,door[3]),M["dark"])]
for i in range(4): bits.append(box((door[0]-door[2]*.5+.13+i*.245,F+.20,door[3]*.46),(.225,.05,door[3]*(.86 if i in(0,3) else .97)),M["timber"],.012))
bits+=[box((door[0],F+.165,z),(door[2]*.96,.03,.09),M["dark"]) for z in (.45,1.30)]
bits.append(box((door[0],F-.03,door[3]+.13),(door[2]+.46,.20,.16),M["timber"],.03,(random.uniform(-.02,.02),"Y")))
for x,z,w,h in wins:
    y=fy(x,z); bits+=[box((x,y+.19,z+h/2),(w+.06,.04,h+.04),M["glow"]),box((x,y+.10,z+h*.45),(.035,.04,h*.95),M["timber"]),box((x,y+.10,z+h*.45),(w,.04,.035),M["timber"]),box((x,y-.06,z-.05),(w+.22,.20,.08),M["timber"],.02)]
    if w<.5 or n==2:
        for s in (1,-1): bits.append(box((x+s*(w*.5+.14),y-.045,z+h*.47),(.23,.05,h*.98),M["awning"] if n!=2 else M["timber"],.012,(s*.06,"Z") if False else None))
for x in (V((-W*.42,0,0))+V((W*.84*i/6,0,0)) for i in range(7)): bits.append(rod((x.x,F+.1,HT-.18),(x.x+random.uniform(-.02,.02),F-.30-random.uniform(0,.08),HT-.20),.055,M["timber"]))
def potty(x,y,s,flower=False):
    bits.append(obj("pot",tube([((x,y,z*s),(r*s,0,0),(0,r*s,0)) for z,r in ((0,.13),(.12,.21),(.28,.235),(.42,.18),(.50,.13),(.56,.16),(.57,.13))],14),M["pot"]))
    if flower: foliage([(x,y,.60*s+.10)],.20*s,26); [bits.append(leafy((x+random.uniform(-.17,.17)*s,y+random.uniform(-.17,.17)*s,.66*s+random.uniform(.06,.24)*s),.07*s,M["bloom"])) for _ in range(9)]
def leafy(c,r,m):
    bm=bmesh.new(); q=Quaternion(V((random.uniform(-1,1),random.uniform(-1,1),random.uniform(-1,1))).normalized(),random.uniform(0,6)).to_matrix(); vs=[bm.verts.new(V(c)+q@V(p)*r) for p in ((-1,0,0),(0,-.55,.2),(1,0,0),(0,.55,.2))]; bm.faces.new(vs); return obj("leaf",bm,m)
def foliage(cs,r,k):
    for c in cs:
        for _ in range(k): d=V((random.gauss(0,1),random.gauss(0,1),random.gauss(0,1))).normalized()*random.uniform(.55,1)*r; bits.append(leafy(V(c)+d,r*random.uniform(.30,.48),M["leaf"]))
def cloth_roof(x,y,z,w,d,drop,m):
    bm=bmesh.new(); g=[[bm.verts.new((x-w/2+w*i/12,y-d*j/8,z-drop*j/8-.10*math.sin(math.pi*i/12)*math.sin(math.pi*j/8)-(.035*(i%2) if j==8 else 0))) for i in range(13)] for j in range(9)]
    for j in range(8):
        for i in range(12): bm.faces.new((g[j][i],g[j+1][i],g[j+1][i+1],g[j][i+1]))
    o=obj("awn",bm,m); s=o.modifiers.new("s","SOLIDIFY"); s.thickness=.03; freeze(o); [setattr(p,"use_smooth",True) for p in o.data.polygons]; bits.append(o)
if n==1:
    cloth_roof(door[0],F-.02,2.42,1.75,1.25,.42,M["awning"]); bits+=[rod((door[0]+s*.83,F-1.24,0),(door[0]+s*.83,F-1.24,2.04),.04,M["timber"]) for s in (1,-1)]; potty(door[0]+.82,F-.38,1.0,True); potty(door[0]-.85,F-.36,.8); potty(W*.36,F-.35,.85)
if n==2:
    # outside stair to the flat roof
    for i in range(9): bits.append(box((W/2+.36,DP*.42-i*.0-.26*(8-i),.14+.29*i-.14*i*.0),(.72,.34,.29),M["step"],.03)); bits.append(box((W/2+.36,DP*.42-.26*(8-i),(.29*i)/2),(.68,.27,max(.05,.29*i)),M["step"]))
    potty(-W*.44,F-.34,1.0,True); potty(door[0]+.80,F-.34,.75); foliage([(W*.24+dx,F-.10,1.12) for dx in (-.2,0,.2)],.13,14); [bits.append(leafy((W*.24+random.uniform(-.32,.32),F-.17,1.16+random.uniform(-.05,.12)),.06,M["bloom"])) for _ in range(12)]
if n==3:
    # vine pergola over the door
    x0,x1=door[0]-1.0,door[0]+1.15; bits+=[rod((x,F-1.45,0),(x,F-1.45,2.28),.055,M["timber"]) for x in (x0,x1)]+[rod((x0-.2,F-1.45,2.30),(x1+.2,F-1.45,2.30),.05,M["timber"])]+[rod((x0+(x1-x0)*i/5,F+.1,2.42),(x0+(x1-x0)*i/5,F-1.72,2.33),.035,M["timber"]) for i in range(6)]
    foliage([(x0+random.uniform(-.1,2.25),F-random.uniform(.1,1.6),2.46+random.uniform(-.04,.10)) for _ in range(17)]+[(x0,F-1.45,2.0),(x0+.03,F-1.45,1.6),(x0,F-1.42,1.2)],.25,17); potty(x1-.05,F-.40,.95); potty(x1+.42,F-.42,.7); potty(W*.36,F-.36,.9,True)
for o in walls: ao(o,(.66,.56,.58))
for o in walls:
    for v,d in zip(o.data.vertices,o.data.color_attributes["Shade"].data):
        c=v.co; damp=max(0,1-max(0,c.z)/.7)**1.5*(.7+.5*noise.noise(c*2.3)); patch=max(0,noise.noise(c*.9+V((n*7,0,0)))-.12)*1.3; top=max(0,noise.noise(V((c.x*2.2,c.y*2.2,c.z*.35)))-.1)*.5; k=min(1,max(0,damp*.55+patch*.6+top*.4)); d.color=(*[a*(1+(b-1)*k) for a,b in zip(d.color[:3],(.80,.62,.50))],1)
for o in bits:
    a=o.data.color_attributes.new("Shade","FLOAT_COLOR","POINT"); o.data.color_attributes.active_color=a; f=random.uniform(.78,1); 
    for v,d in zip(o.data.vertices,a.data): d.color=(f,f,f,1)
    if o.name.startswith("leaf"): f=random.uniform(.55,1); [setattr(d,"color",(f*random.uniform(.9,1),f,f*.85,1)) for d in a.data]
al=walls+bits; active(al[0]); [o.select_set(True) for o in al]; bpy.ops.object.join(); H=bpy.context.object; H.name=KIND; H.modifiers.clear()
[H.data.uv_layers.remove(u) for u in list(H.data.uv_layers)]
print("FIG",KIND,"tris",sum(len(p.vertices)-2 for p in H.data.polygons)); export([H],KIND+".glb")
for m in H.data.materials:
    t=m.node_tree; b=t.nodes["Principled BSDF"]; a=t.nodes.new("ShaderNodeVertexColor"); a.layer_name="Shade"; x=t.nodes.new("ShaderNodeVectorMath"); x.operation="MULTIPLY"; x.inputs[0].default_value=b.inputs["Base Color"].default_value[:3]; t.links.new(a.outputs[0],x.inputs[1]); t.links.new(x.outputs[0],b.inputs["Base Color"])
shoot(ROOT+f"work/{KIND}_",[((-3.5,-11,3.2),(0,0,1.8),46),((door[0]-.8,-6.2,1.9),(door[0]+.4,F,1.35),42),((8,-8.5,5.5),(0,0,1.6),46)],(520,760))
