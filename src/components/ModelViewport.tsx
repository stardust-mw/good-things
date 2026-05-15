"use client";

import * as React from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { TextGeometry } from "three/examples/jsm/geometries/TextGeometry.js";
import { FontLoader } from "three/examples/jsm/loaders/FontLoader.js";
import fontJson from "three/examples/fonts/helvetiker_bold.typeface.json";

import styles from "./ModelViewport.module.css";

export type ModelViewportAsset =
  | { type: "text"; value: string }
  | { type: "image"; src: string; alt?: string };

type ModelViewportProps = {
  asset: ModelViewportAsset;
};

const font = new FontLoader().parse(fontJson);

function getThemeColor(name: string, fallback: string) {
  if (typeof window === "undefined") return fallback;

  const value = getComputedStyle(document.body).getPropertyValue(name).trim();
  return value || fallback;
}

function disposeMaterial(material: THREE.Material | THREE.Material[]) {
  if (Array.isArray(material)) {
    material.forEach((item) => item.dispose());
    return;
  }

  material.dispose();
}

function ModelViewport({ asset }: ModelViewportProps) {
  const rootRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    camera.position.set(0, 0.15, 6.0);

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: "high-performance",
      preserveDrawingBuffer: true,
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.domElement.setAttribute("aria-label", asset.type === "image" ? asset.alt || "3D image preview" : `3D model of text ${asset.value}`);
    renderer.domElement.setAttribute("role", "img");
    root.appendChild(renderer.domElement);

    const foreground = new THREE.Color(getThemeColor("--theme-text", "#111111"));
    const background = new THREE.Color(getThemeColor("--theme-background", "#ffffff"));
    const border = new THREE.Color(getThemeColor("--theme-border", "#dddddd"));

    let geometry: THREE.BufferGeometry | null = null;
    let material: THREE.Material | THREE.Material[] | null = null;
    let texture: THREE.Texture | null = null;
    let mesh: THREE.Mesh | null = null;
    let isDisposed = false;

    const mountMesh = (nextGeometry: THREE.BufferGeometry, nextMaterial: THREE.Material | THREE.Material[]) => {
      if (mesh) {
        scene.remove(mesh);
        geometry?.dispose();
        if (material) disposeMaterial(material);
      }

      geometry = nextGeometry;
      material = nextMaterial;
      mesh = new THREE.Mesh(geometry, material);
      mesh.rotation.set(-0.14, 0.42, 0);
      scene.add(mesh);
    };

    if (asset.type === "text") {
      mountMesh(
        new TextGeometry(asset.value, {
          font,
          size: 2.45,
          depth: 0.62,
          curveSegments: 10,
          bevelEnabled: true,
          bevelThickness: 0.045,
          bevelSize: 0.035,
          bevelSegments: 3,
        }).center(),
        new THREE.MeshStandardMaterial({
          color: foreground,
          emissive: background,
          emissiveIntensity: 0.03,
          metalness: 0.08,
          roughness: 0.52,
        }),
      );
    } else {
      mountMesh(
        new THREE.BoxGeometry(2.4, 2.4, 0.16),
        new THREE.MeshStandardMaterial({
          color: border,
          metalness: 0.02,
          roughness: 0.7,
        }),
      );

      texture = new THREE.TextureLoader().load(asset.src, (loadedTexture) => {
        if (isDisposed) return;

        loadedTexture.colorSpace = THREE.SRGBColorSpace;
        loadedTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();

        const image = loadedTexture.image as { width?: number; height?: number } | undefined;
        const width = image?.width || 1;
        const height = image?.height || 1;
        const aspect = width / height;
        const longSide = 2.8;
        const modelWidth = aspect >= 1 ? longSide : longSide * aspect;
        const modelHeight = aspect >= 1 ? longSide / aspect : longSide;

        const sideMaterial = new THREE.MeshStandardMaterial({
          color: border,
          metalness: 0.04,
          roughness: 0.68,
        });
        const imageMaterial = new THREE.MeshStandardMaterial({
          map: loadedTexture,
          metalness: 0,
          roughness: 0.46,
        });

        mountMesh(
          new THREE.BoxGeometry(modelWidth, modelHeight, 0.16),
          [sideMaterial, sideMaterial, sideMaterial, sideMaterial, imageMaterial, imageMaterial],
        );
      });
    }

    scene.add(new THREE.HemisphereLight(0xffffff, 0x777777, 2.2));

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.8);
    keyLight.position.set(2.5, 3.2, 4);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xffffff, 1.3);
    rimLight.position.set(-3, -1.5, 3);
    scene.add(rimLight);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.enableZoom = false;
    controls.rotateSpeed = 0.7;
    controls.minPolarAngle = Math.PI * 0.18;
    controls.maxPolarAngle = Math.PI * 0.82;

    const resize = () => {
      const { width, height } = root.getBoundingClientRect();
      const nextWidth = Math.max(1, Math.floor(width));
      const nextHeight = Math.max(1, Math.floor(height));

      camera.aspect = nextWidth / nextHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(nextWidth, nextHeight, false);
    };

    const observer = new ResizeObserver(resize);
    observer.observe(root);
    resize();

    let frameId = 0;
    const render = () => {
      controls.update();
      renderer.render(scene, camera);
      frameId = window.requestAnimationFrame(render);
    };
    render();

    return () => {
      isDisposed = true;
      window.cancelAnimationFrame(frameId);
      observer.disconnect();
      controls.dispose();
      geometry?.dispose();
      if (material) disposeMaterial(material);
      texture?.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [asset]);

  return <div className={styles.root} ref={rootRef} />;
}

export default ModelViewport;
