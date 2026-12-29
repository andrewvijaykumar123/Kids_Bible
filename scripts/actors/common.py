import bpy, bmesh, math
from mathutils import Vector, Matrix, Quaternion
import os; ROOT=os.environ["ACTORS_WORKSPACE"].rstrip("/")+"/"; P=ROOT+"pack/ubc/"
def mat(name,color,rough=.9):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value=(*[((c/255+.055)/1.055)**2.4 if c>10 else c/255/12.92 for c in bytes.fromhex(color)],1); b.inputs["Roughness"].default_value=rough; return m
def obj(name,bm,m=None):
    me=bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o)
    if m: me.materials.append(m)
    for p in me.polygons: p.use_smooth=True
    return o
def active(o):
    bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active=o
def tube(rings,seg=48,caps=True):
    """rings: list of (centre, axis-u, axis-v)"""
    bm=bmesh.new(); prev=None; first=None
    for c,u,v in rings:
        r=[bm.verts.new(Vector(c)+Vector(u)*math.cos(a)+Vector(v)*math.sin(a)) for a in (i/seg*math.tau for i in range(seg))]
        if prev:
            for i in range(seg): bm.faces.new((prev[i],prev[(i+1)%seg],r[(i+1)%seg],r[i]))
        first=first or r; prev=r
    if caps: bm.faces.new(first[::-1]); bm.faces.new(prev)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); return bm
def freeze(o):
    """Turns the evaluated shape into plain geometry."""
    dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data=me
def cloth(o,**k):
    c=o.modifiers.new("cloth","CLOTH"); s=c.settings; s.quality=k.get("quality",7); s.mass=k.get("mass",.35); s.air_damping=1.5
    s.tension_stiffness=s.compression_stiffness=k.get("stiff",18); s.shear_stiffness=k.get("shear",6); s.bending_stiffness=k.get("bend",.6)
    s.tension_damping=s.compression_damping=8; s.bending_damping=.6
    q=c.collision_settings; q.distance_min=.006; q.collision_quality=4; q.use_self_collision=k.get("selfc",True); q.self_distance_min=.005; q.friction=k.get("friction",12)
    if k.get("shrink"): s.vertex_group_shrink=k["shrink"]; s.shrink_max=k.get("amount",.3); s.shrink_min=0
    if k.get("pin"): s.vertex_group_mass=k["pin"]; s.pin_stiffness=1
    c.point_cache.frame_start=1; c.point_cache.frame_end=k.get("end",110); return c
def collide(o,out=.006):
    m=o.modifiers.new("col","COLLISION"); o.collision.thickness_outer=out; o.collision.thickness_inner=.05; o.collision.cloth_friction=8; return m
def run(end):
    sc=bpy.context.scene; sc.frame_start=1; sc.frame_end=end
    for f in range(1,end+1): sc.frame_set(f)
def group(o,name,fn):
    g=o.vertex_groups.new(name=name)
    for v in o.data.vertices:
        w=fn(v.co)
        if w>0: g.add([v.index],w,"REPLACE")
    return name
def shoot(path,views,size=(600,800)):
    sc=bpy.context.scene
    if not sc.world: sc.world=bpy.data.worlds.new("w")
    sc.world.use_nodes=True; sc.world.node_tree.nodes["Background"].inputs[0].default_value=(.62,.72,.85,1)
    if "shotsun" not in bpy.data.objects:
        s=bpy.data.objects.new("shotsun",bpy.data.lights.new("shotsun","SUN")); s.data.energy=3.2; s.rotation_euler=(.8,0,-.7); sc.collection.objects.link(s)
        c=bpy.data.objects.new("shotcam",bpy.data.cameras.new("shotcam")); sc.collection.objects.link(c)
    c=bpy.data.objects["shotcam"]; sc.camera=c; sc.render.engine="BLENDER_EEVEE"; sc.render.resolution_x,sc.render.resolution_y=size; sc.view_settings.view_transform="Standard"
    for i,(at,look,l) in enumerate(views):
        c.location=at; c.data.lens=l; c.rotation_euler=(Vector(look)-Vector(at)).to_track_quat("-Z","Y").to_euler(); sc.render.filepath=f"{path}{i}.png"; bpy.ops.render.render(write_still=True)
