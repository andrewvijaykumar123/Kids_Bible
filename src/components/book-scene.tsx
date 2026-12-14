"use client";

import { useEffect, useRef } from "react";
import {
  AmbientLight,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  DirectionalLight,
  DoubleSide,
  Group,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  PointsMaterial,
  Scene,
  WebGLRenderer,
} from "three";

const PAGE_W = 2;
const PAGE_D = 2.8;
const SEGMENTS = 28;

/** Floating open book that turns a curled page, with drifting gold dust. Decorative only. */
export default function BookScene() {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
    } catch {
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    el.append(renderer.domElement);
    renderer.domElement.style.cssText = "width:100%;height:100%;display:block";

    const scene = new Scene();
    const camera = new PerspectiveCamera(32, 1, 0.1, 50);
    camera.position.set(0, 3.4, 6.2);
    camera.lookAt(0, 0, 0);
    scene.add(new AmbientLight(0xfff1d6, 1.25));
    const sun = new DirectionalLight(0xffd990, 2.2);
    sun.position.set(-3, 5, 4);
    scene.add(sun);

    const book = new Group();
    scene.add(book);
    const leather = new MeshStandardMaterial({ color: new Color("#6b3f2a"), roughness: 0.75 });
    const paper = new MeshStandardMaterial({ color: new Color("#f7edd3"), roughness: 0.9, side: DoubleSide });
    const cover = new Mesh(new BoxGeometry(PAGE_W * 2 + 0.2, 0.12, PAGE_D + 0.2), leather);
    cover.position.y = -0.14;
    book.add(cover);
    for (const side of [-1, 1]) {
      const block = new Mesh(new BoxGeometry(PAGE_W, 0.16, PAGE_D), paper);
      block.position.set(side * (PAGE_W / 2), -0.02, 0);
      book.add(block);
    }

    const flip = new PlaneGeometry(PAGE_W, PAGE_D, SEGMENTS, 1);
    const base = Float32Array.from(flip.attributes.position.array);
    const flipMesh = new Mesh(flip, paper);
    book.add(flipMesh);
    const pos = flip.attributes.position as BufferAttribute;

    const dustCount = 70;
    const dustGeo = new BufferGeometry();
    const dust = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i += 1) {
      dust[i * 3] = (Math.random() - 0.5) * 7;
      dust[i * 3 + 1] = Math.random() * 3.5;
      dust[i * 3 + 2] = (Math.random() - 0.5) * 4;
    }
    dustGeo.setAttribute("position", new BufferAttribute(dust, 3));
    const dustPoints = new Points(dustGeo, new PointsMaterial({ color: 0xf5c969, size: 0.045, transparent: true, opacity: 0.85 }));
    scene.add(dustPoints);

    const resize = () => {
      const { clientWidth: w, clientHeight: h } = el;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    resize();

    let px = 0;
    let py = 0;
    const onMove = (event: PointerEvent) => {
      px = (event.clientX / window.innerWidth - 0.5) * 2;
      py = (event.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    let running = true;
    let inView = true;
    let raf = 0;
    const start = performance.now();
    const loop = (now: number) => {
      if (!running) return;
      if (inView && !document.hidden) {
        const t = (now - start) / 1000;
        const cycle = (t % 5) / 5;
        const turn = cycle < 0.55 ? Math.min(1, cycle / 0.55) : 0;
        const eased = turn * turn * (3 - 2 * turn);
        const angle = eased * Math.PI;
        const curl = Math.sin(eased * Math.PI) * 0.9;
        for (let i = 0; i < pos.count; i += 1) {
          const u = base[i * 3] + PAGE_W / 2;
          const a = angle + curl * (u / PAGE_W) * (angle < Math.PI / 2 ? 1 : -1);
          pos.setXYZ(i, u * Math.cos(a), u * Math.sin(a) + 0.07, base[i * 3 + 1]);
        }
        pos.needsUpdate = true;
        flip.computeVertexNormals();
        const attr = dustGeo.attributes.position as BufferAttribute;
        for (let i = 0; i < dustCount; i += 1) {
          attr.setY(i, (dust[i * 3 + 1] + 0.18 * t * (0.4 + (i % 5) * 0.2)) % 3.5);
          attr.setX(i, dust[i * 3] + Math.sin(t * 0.5 + i) * 0.003);
        }
        attr.needsUpdate = true;
        book.position.y = Math.sin(t * 1.2) * 0.12;
        book.rotation.y = px * 0.35;
        book.rotation.x = py * 0.12;
        renderer.render(scene, camera);
      }
      raf = requestAnimationFrame(loop);
    };
    const io = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
    });
    io.observe(el);
    raf = requestAnimationFrame(loop);

    return () => {
      running = false;
      cancelAnimationFrame(raf);
      io.disconnect();
      observer.disconnect();
      window.removeEventListener("pointermove", onMove);
      scene.traverse((obj) => {
        if (obj instanceof Mesh || obj instanceof Points) {
          obj.geometry.dispose();
        }
      });
      leather.dispose();
      paper.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div ref={host} className="hero-book" aria-hidden="true" />;
}
