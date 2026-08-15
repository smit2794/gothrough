import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

export default function Hero3D() {
  const mountRef = useRef(null);
  const [webglSupported, setWebglSupported] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    // Check prefers-reduced-motion
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mediaQuery.matches) {
      setReducedMotion(true);
      return;
    }

    // Check WebGL support
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
      if (!gl) {
        setWebglSupported(false);
        return;
      }
    } catch {
      setWebglSupported(false);
      return;
    }

    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 440;
    const height = container.clientHeight || 400;

    // 1. Scene, Camera, Renderer
    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(0, 2.5, 7.5);
    camera.lookAt(0, 0.3, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.appendChild(renderer.domElement);

    // 2. Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.85);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 1.5);
    dirLight.position.set(5, 8, 5);
    dirLight.castShadow = true;
    scene.add(dirLight);

    const orangeRimLight = new THREE.PointLight(0xea580c, 3.5, 10);
    orangeRimLight.position.set(-4, 2, -2);
    scene.add(orangeRimLight);

    const blueRimLight = new THREE.PointLight(0x38bdf8, 2.5, 10);
    blueRimLight.position.set(4, 3, 3);
    scene.add(blueRimLight);

    // 3. Procedural 3D Bus + Parcel Model Group
    const busGroup = new THREE.Group();

    // Bus Main Body
    const bodyGeo = new THREE.BoxGeometry(3.0, 1.2, 1.4);
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.2,
      metalness: 0.8,
    });
    const busBody = new THREE.Mesh(bodyGeo, bodyMat);
    busBody.position.y = 0.8;
    busBody.castShadow = true;
    busGroup.add(busBody);

    // Bus Orange Brand Stripe
    const stripeGeo = new THREE.BoxGeometry(3.02, 0.22, 1.42);
    const stripeMat = new THREE.MeshStandardMaterial({
      color: 0xea580c,
      roughness: 0.3,
      metalness: 0.4,
    });
    const stripe = new THREE.Mesh(stripeGeo, stripeMat);
    stripe.position.y = 0.7;
    busGroup.add(stripe);

    // Bus Windows
    const windowGeo = new THREE.BoxGeometry(2.4, 0.45, 1.44);
    const windowMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.1,
      metalness: 0.9,
    });
    const windows = new THREE.Mesh(windowGeo, windowMat);
    windows.position.set(0.1, 1.05, 0);
    busGroup.add(windows);

    // Headlights
    const headlightGeo = new THREE.SphereGeometry(0.12, 16, 16);
    const headlightMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    
    const headlightLeft = new THREE.Mesh(headlightGeo, headlightMat);
    headlightLeft.position.set(-1.51, 0.65, 0.45);
    busGroup.add(headlightLeft);

    const headlightRight = new THREE.Mesh(headlightGeo, headlightMat);
    headlightRight.position.set(-1.51, 0.65, -0.45);
    busGroup.add(headlightRight);

    // Wheels
    const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.24, 24);
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.8 });

    const wheelPositions = [
      [-0.9, 0.32, 0.65],
      [0.9, 0.32, 0.65],
      [-0.9, 0.32, -0.65],
      [0.9, 0.32, -0.65],
    ];

    wheelPositions.forEach(([x, y, z]) => {
      const wheel = new THREE.Mesh(wheelGeo, wheelMat);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(x, y, z);
      wheel.castShadow = true;
      busGroup.add(wheel);
    });

    // Parcel Box on Roof
    const parcelGeo = new THREE.BoxGeometry(0.7, 0.5, 0.7);
    const parcelMat = new THREE.MeshStandardMaterial({ color: 0xd35400, roughness: 0.4 });
    const parcel = new THREE.Mesh(parcelGeo, parcelMat);
    parcel.position.set(0.4, 1.65, 0);
    parcel.rotation.y = 0.2;
    parcel.castShadow = true;
    busGroup.add(parcel);

    // Ribbon on Parcel
    const ribbonGeo = new THREE.BoxGeometry(0.72, 0.52, 0.12);
    const ribbonMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const ribbon = new THREE.Mesh(ribbonGeo, ribbonMat);
    ribbon.position.set(0.4, 1.65, 0);
    ribbon.rotation.y = 0.2;
    busGroup.add(ribbon);

    // Circular Glowing Base Platform
    const platformGeo = new THREE.CylinderGeometry(2.6, 2.6, 0.08, 32);
    const platformMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.4,
      metalness: 0.6,
    });
    const platform = new THREE.Mesh(platformGeo, platformMat);
    platform.position.y = 0.04;
    platform.receiveShadow = true;
    busGroup.add(platform);

    // Glowing Ring around Platform
    const ringGeo = new THREE.RingGeometry(2.62, 2.7, 32);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xea580c, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.09;
    busGroup.add(ring);

    scene.add(busGroup);

    // 4. Scroll-Driven Animation & Render Loop Controller
    let animationFrameId;
    let isIntersecting = true;
    let targetRotationY = 0;
    let targetRotationX = 0;

    const handleScroll = () => {
      const heroEl = document.querySelector('.home-hero');
      if (!heroEl) return;

      const rect = heroEl.getBoundingClientRect();
      const heroHeight = rect.height || 600;
      // Calculate progress 0.0 (top of hero) to 1.0 (scrolled past hero)
      const progress = Math.max(0, Math.min(1, -rect.top / heroHeight));

      targetRotationY = progress * Math.PI * 1.6;
      targetRotationX = progress * 0.2;
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();

    // 5. IntersectionObserver to pause rendering when hero is offscreen
    const observer = new IntersectionObserver(
      ([entry]) => {
        isIntersecting = entry.isIntersecting;
        if (isIntersecting) {
          renderLoop();
        } else {
          cancelAnimationFrame(animationFrameId);
        }
      },
      { threshold: 0.05 }
    );

    observer.observe(container);

    const renderLoop = () => {
      if (!isIntersecting) return;

      // Smooth lerp rotation towards scroll target
      busGroup.rotation.y += (targetRotationY - busGroup.rotation.y) * 0.08;
      busGroup.rotation.x += (targetRotationX - busGroup.rotation.x) * 0.08;

      // Continuous subtle breathing motion at rest
      busGroup.position.y = Math.sin(Date.now() * 0.0018) * 0.08;
      busGroup.rotation.z = Math.sin(Date.now() * 0.0012) * 0.02;

      renderer.render(scene, camera);
      animationFrameId = requestAnimationFrame(renderLoop);
    };

    renderLoop();

    // Resize handler
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
      observer.disconnect();
      if (container && renderer.domElement) {
        container.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, []);

  if (!webglSupported || reducedMotion) {
    return (
      <div
        style={{
          width: '100%',
          height: '380px',
          borderRadius: '20px',
          background: 'linear-gradient(135deg, #0a1628, #1e293b)',
          border: '1px solid rgba(255,255,255,0.1)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justify: 'center',
          boxShadow: '0 12px 32px rgba(0,0,0,0.2)',
          color: '#ffffff',
          textAlign: 'center',
          padding: '2rem',
        }}
      >
        <div style={{ fontSize: '3.5rem', marginBottom: '0.75rem' }}>🚌📦</div>
        <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#f8fafc' }}>
          Intercity Bus Delivery Network
        </div>
        <div style={{ fontSize: '0.875rem', color: '#94a3b8', marginTop: '4px', maxWidth: '300px' }}>
          Fast, affordable parcel transport using daily scheduled bus luggage space.
        </div>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      style={{
        width: '100%',
        height: '420px',
        position: 'relative',
        cursor: 'grab',
      }}
    />
  );
}
