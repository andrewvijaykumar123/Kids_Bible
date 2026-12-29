"""Shrinks the exported GLBs: small number types for shading data, fewer animation samples, sparse blink."""
import sys,json,struct,os,numpy as np
SRC=os.environ["ACTORS_WORKSPACE"].rstrip("/")+"/work/"; OUT=sys.argv[1]
T={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32}; N={"SCALAR":1,"VEC2":2,"VEC3":3,"VEC4":4,"MAT4":16}
MX={5120:127,5121:255,5122:32767,5123:65535}
def pack(k):
    b=open(SRC+k+".glb","rb").read(); n=struct.unpack("<I",b[12:16])[0]; g=json.loads(b[20:20+n]); bn=b[28+n:]
    def get(i):
        a=g["accessors"][i]
        if "sparse" in a or "bufferView" not in a:
            x=np.zeros((a["count"],N[a["type"]]),np.float32); z=a.get("sparse")
            if z:
                w=g["bufferViews"]; I,O=z["indices"],z["values"]; ii=np.frombuffer(bn,T[I["componentType"]],z["count"],w[I["bufferView"]].get("byteOffset",0)+I.get("byteOffset",0)); x[ii]=np.frombuffer(bn,np.float32,z["count"]*x.shape[1],w[O["bufferView"]].get("byteOffset",0)+O.get("byteOffset",0)).reshape(-1,x.shape[1])
            return x
        v=g["bufferViews"][a["bufferView"]]; c=N[a["type"]]; t=np.dtype(T[a["componentType"]]); o=v.get("byteOffset",0)+a.get("byteOffset",0)
        assert not v.get("byteStride") or v["byteStride"]==t.itemsize*c; x=np.frombuffer(bn,t,a["count"]*c,o).reshape(a["count"],c)
        return x.astype(np.float32)/MX[a["componentType"]] if a.get("normalized") else x
    out=bytearray(); views=[]; acc=[]; memo={}
    def view(x,target=None,stride=None):
        while len(out)%4: out.append(0)
        v={"buffer":0,"byteOffset":len(out),"byteLength":x.nbytes}; 
        if target: v["target"]=target
        if stride: v["byteStride"]=stride
        out.extend(x.tobytes()); views.append(v); return len(views)-1
    def put(x,ty,ct,norm=False,mm=False,target=None):
        stride=None
        if target==34962 and x.shape[1]*x.dtype.itemsize%4: x=np.concatenate([x,np.zeros((len(x),1),x.dtype)],1); stride=x.shape[1]*x.dtype.itemsize
        a={"bufferView":view(x,target,stride),"componentType":ct,"count":len(x),"type":ty}
        if norm: a["normalized"]=True
        if mm: a["min"]=x.min(0).tolist(); a["max"]=x.max(0).tolist()
        acc.append(a); return len(acc)-1
    for m in g["meshes"]:
        for p in m["primitives"]:
            A=p["attributes"]; q={}
            keep_uv="TEXCOORD_0" in A and g["materials"][p["material"]]["name"] in ("skin","eyes")
            for s,i in A.items():
                x=get(i)
                if s=="POSITION": q[s]=put(x,"VEC3",5126,mm=True,target=34962)
                elif s=="NORMAL": q[s]=put(np.round(x*127).astype(np.int8),"VEC3",5120,True,target=34962)
                elif s=="JOINTS_0": q[s]=put(x.astype(np.uint8),"VEC4",5121,target=34962)
                elif s=="WEIGHTS_0":
                    w=np.round(x/np.maximum(1e-6,x.sum(1,keepdims=True))*255).astype(int); w[np.arange(len(w)),w.argmax(1)]+=255-w.sum(1); q[s]=put(w.astype(np.uint8),"VEC4",5121,True,target=34962)
                elif s=="COLOR_0": q[s]=put(np.round(np.clip(x[:,:3],0,1)*255).astype(np.uint8),"VEC3",5121,True,target=34962)
                elif s=="TEXCOORD_0" and keep_uv: q[s]=put(x.astype(np.float32),"VEC2",5126,target=34962)
            p["attributes"]=q; ix=get(p["indices"]).astype(np.uint32); big=len(get(A["POSITION"]))>65535
            p["indices"]=put(ix if big else ix.astype(np.uint16),"SCALAR",5125 if big else 5123,target=34963)
            if "targets" in p:
                x=get(p["targets"][0]["POSITION"]); hit=np.flatnonzero(np.abs(x).max(1)>1e-5).astype(np.uint16)
                if len(hit)==0: hit=np.array([0],np.uint16)
                acc.append({"componentType":5126,"count":len(x),"type":"VEC3","min":x.min(0).tolist(),"max":x.max(0).tolist(),"sparse":{"count":len(hit),"indices":{"bufferView":view(hit),"componentType":5123},"values":{"bufferView":view(x[hit])}}}); p["targets"]=[{"POSITION":len(acc)-1}]
    for s in g.get("skins",[]): s["inverseBindMatrices"]=put(get(s["inverseBindMatrices"]),"MAT4",5126)
    for an in g.get("animations",[]):
        ch=[]; ss=[]
        for c in an["channels"]:
            path=c["target"]["path"]; s=an["samplers"][c["sampler"]]; t,x=get(s["input"]),get(s["output"])
            if path in("weights",): continue
            node=g["nodes"][c["target"]["node"]]; rest={"rotation":[0,0,0,1],"translation":[0,0,0],"scale":[1,1,1]}[path]; rest=np.array(node.get(path,rest),np.float32)
            if np.abs(x-rest).max()<2e-4: continue
            if np.abs(x-x[0]).max()<1e-5: t,x=t[:1],x[:1]
            elif len(t)>8: ii=np.unique(np.append(np.arange(0,len(t),4),len(t)-1)); t,x=t[ii],x[ii]
            key=t.tobytes(); memo[key]=memo.get(key) if key in memo else put(t.astype(np.float32),"SCALAR",5126,mm=True)
            o=put(np.round(x*32767).astype(np.int16),"VEC4",5122,True) if path=="rotation" else put(x.astype(np.float32),"VEC3",5126)
            ss.append({"input":memo[key],"output":o,"interpolation":"LINEAR"}); ch.append({"sampler":len(ss)-1,"target":c["target"]})
        an["channels"],an["samplers"]=ch,ss
    for m in g["materials"]:
        r=m.get("pbrMetallicRoughness",{}); r.pop("baseColorTexture",None); r.pop("metallicRoughnessTexture",None); m.pop("normalTexture",None); m.pop("extensions",None)
    for x in("textures","images","samplers"): g.pop(x,None)
    g["accessors"],g["bufferViews"]=acc,views
    while len(out)%4: out.append(0)
    g["buffers"]=[{"byteLength":len(out)}]; g["extensionsUsed"]=["KHR_mesh_quantization"]; g["extensionsRequired"]=["KHR_mesh_quantization"]
    j=json.dumps(g,separators=(",",":")).encode(); j+=b" "*(-len(j)%4)
    d=struct.pack("<III",0x46546C67,2,28+len(j)+len(out))+struct.pack("<II",len(j),0x4E4F534A)+j+struct.pack("<II",len(out),0x4E4942)+bytes(out); open(f"{OUT}/{k}.glb","wb").write(d)
    import gzip; print(k,len(b)//1024,"->",len(d)//1024,"KB, gz",len(gzip.compress(d))//1024,"mats",[m["name"] for m in g["materials"]],"clips",[a["name"] for a in g.get("animations",[])])
for k in sys.argv[2:]: pack(k)
