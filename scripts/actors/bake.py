from common import *
def ao(o,dark,only=None):
    """Soft shading in creases, stored on the vertices."""
    sc=bpy.context.scene; sc.render.engine="CYCLES"; sc.cycles.samples=48; sc.cycles.device="CPU"
    me=o.data; a=me.color_attributes.new("Shade","FLOAT_COLOR","POINT"); me.color_attributes.active_color=a; me.color_attributes.render_color_index=me.color_attributes.active_color_index
    active(o); sc.render.bake.target="VERTEX_COLORS"
    if not sc.world: sc.world=bpy.data.worlds.new("w")
    sc.world.light_settings.distance=.22
    bpy.ops.object.bake(type="AO",target="VERTEX_COLORS")
    keep=set()
    if only is not None:
        ok={i for i,m in enumerate(me.materials) if m and m.name in only}
        for p in me.polygons:
            if p.material_index not in ok: keep.update(p.vertices)
    for i,d in enumerate(a.data):
        t=min(1,max(0,(d.color[0]-.25)/.6)); t=t*t*(3-2*t)
        d.color=(1,1,1,1) if i in keep else (*[k+(1-k)*t for k in dark],1)
    print("ao",o.name)
def export(objs,name):
    active(objs[0]); [o.select_set(True) for o in objs]
    bpy.ops.export_scene.gltf(filepath=ROOT+"work/"+name,export_format="GLB",use_selection=True,export_yup=True,export_animations=True,export_animation_mode="NLA_TRACKS",export_image_format="NONE",export_vertex_color="ACTIVE",export_all_vertex_colors=False,export_morph=True,export_morph_normal=False,export_skins=True,export_tangents=False,export_force_sampling=True,export_optimize_animation_size=True,export_def_bones=False)
    import os; print("EXPORT",name,os.path.getsize(ROOT+"work/"+name)//1024,"KB")
