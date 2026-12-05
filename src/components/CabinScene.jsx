import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";

// Everything is built from local geometry; no network request or tracking is needed.
export default function CabinScene({ selected, onSelect, claimed }) {
  const container = useRef(null);
  const state = useRef({ selected, onSelect, claimed });
  state.current = { selected, onSelect, claimed };
  const [unavailable, setUnavailable] = useState(false);
  useEffect(() => {
    const host = container.current;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: "low-power",
      });
    } catch {
      setUnavailable(true);
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    host.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#141b24");
    const camera = new THREE.PerspectiveCamera(39, 1, 0.1, 80);
    camera.position.set(0, 5.2, 13.4);
    camera.lookAt(0, 2.25, -1.1);
    scene.add(new THREE.HemisphereLight(0x9ecbe3, 0x46231a, 1.15));
    const warm = new THREE.PointLight(0xffb75f, 70, 24);
    warm.position.set(-2.6, 3.8, 0);
    scene.add(warm);
    const fireLight = new THREE.PointLight(0xff7c27, 18, 8);
    fireLight.position.set(-3.3, 1.1, -3.1);
    scene.add(fireLight);
    const moon = new THREE.DirectionalLight(0x8db9ed, 1.4);
    moon.position.set(5, 8, 5);
    moon.castShadow = true;
    moon.shadow.mapSize.set(1024, 1024);
    Object.assign(moon.shadow.camera, {
      left: -8,
      right: 8,
      top: 8,
      bottom: -8,
      near: 0.1,
      far: 30,
    });
    scene.add(moon);
    const mats = {};
    const mat = (color, extra = {}) =>
      new THREE.MeshStandardMaterial({ color, roughness: 0.88, ...extra });
    // Procedural grain is local, deterministic and costs no network request.
    const grainCanvas = document.createElement("canvas");
    grainCanvas.width = 512;
    grainCanvas.height = 128;
    const g = grainCanvas.getContext("2d");
    g.fillStyle = "#d1a580";
    g.fillRect(0, 0, 512, 128);
    let seed = 19;
    const rnd = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < 90; i++) {
      const y = rnd() * 128;
      g.strokeStyle = `rgba(70,35,15,${0.025 + rnd() * 0.075})`;
      g.lineWidth = 0.4 + rnd() * 2;
      g.beginPath();
      g.moveTo(0, y);
      g.bezierCurveTo(
        140,
        y + rnd() * 5 - 2,
        340,
        y + rnd() * 6 - 3,
        512,
        y + rnd() * 5 - 2,
      );
      g.stroke();
    }
    const grainTexture = new THREE.CanvasTexture(grainCanvas);
    grainTexture.colorSpace = THREE.SRGBColorSpace;
    mats.wood = mat("#75452a", { map: grainTexture });
    mats.wood2 = mat("#9a6239", { map: grainTexture });
    mats.dark = mat("#3b241a");
    mats.gold = mat("#e4b456", { metalness: 0.58, roughness: 0.35 });
    mats.cream = mat("#efddba");
    const cube = (x, y, z, w, h, d, material, parent = scene) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    };
    // Floorboards and log walls, with deep seams and exposed framing.
    for (let i = 0; i < 18; i++)
      cube(
        -4.9 + i * 0.58,
        -0.14,
        -0.8,
        0.55,
        0.26,
        9.5,
        i % 3 === 0 ? mats.wood2 : mats.wood,
      );
    for (let i = 0; i < 11; i++) {
      cube(
        0,
        0.24 + i * 0.52,
        -4.9,
        10,
        0.49,
        0.42,
        i % 2 ? mats.wood : mats.wood2,
      );
      cube(-5, 0.24 + i * 0.52, -0.7, 0.42, 0.49, 8.6, mats.wood);
      cube(5, 0.24 + i * 0.52, -0.7, 0.42, 0.49, 8.6, mats.wood);
    }
    for (let x = 0; x < 14; x++)
      cube(
        -4.72 + x * 0.72,
        5.65,
        2.3,
        0.68,
        0.18,
        15.2,
        x % 2 ? mats.wood : mats.wood2,
      );
    for (const x of [-4.65, 0, 4.65])
      cube(x, 5.35, 2.2, 0.3, 0.4, 15, mats.dark);
    cube(0, 5.3, -4.55, 10, 0.3, 0.45, mats.dark);
    // Fine grain and framed pictures bring warmth to the timber walls.
    const grain = mat("#b77748");
    for (let row = 0; row < 10; row++) {
      for (let n = 0; n < 8; n++) {
        const x = -4.35 + n * 1.16 + (row % 2) * 0.2;
        cube(
          x,
          0.1 + row * 0.52,
          -4.675,
          0.55 + ((row + n) % 3) * 0.12,
          0.012,
          0.012,
          grain,
        );
      }
    }
    const wreath = new THREE.Mesh(
      new THREE.TorusGeometry(0.53, 0.14, 10, 32),
      mat("#22583d"),
    );
    wreath.position.set(-1.35, 3.75, -4.43);
    scene.add(wreath);
    for (let i = 0; i < 6; i++) {
      const berry = new THREE.Mesh(
        new THREE.SphereGeometry(0.055, 8, 6),
        mat("#c64432"),
      );
      const a = (i * Math.PI) / 3;
      berry.position.set(
        -1.35 + 0.53 * Math.cos(a),
        3.75 + 0.53 * Math.sin(a),
        -4.25,
      );
      scene.add(berry);
    }
    // Window and snowy night beyond the glass.
    cube(2.8, 3.0, -4.57, 2.5, 2.35, 0.12, mats.dark);
    const view = document.createElement("canvas");
    view.width = 1024;
    view.height = 768;
    const sky = view.getContext("2d");
    const night = sky.createLinearGradient(0, 0, 0, 768);
    night.addColorStop(0, "#101d37");
    night.addColorStop(0.65, "#355b76");
    night.addColorStop(1, "#a0c4ca");
    sky.fillStyle = night;
    sky.fillRect(0, 0, 1024, 768);
    sky.fillStyle = "#faf0c8";
    sky.beginPath();
    sky.arc(748, 146, 53, 0, Math.PI * 2);
    sky.fill();
    for (let i = 0; i < 55; i++) {
      sky.globalAlpha = 0.35 + rnd() * 0.55;
      sky.beginPath();
      sky.arc(rnd() * 1024, rnd() * 360, 1 + rnd() * 2, 0, Math.PI * 2);
      sky.fill();
    }
    sky.globalAlpha = 1;
    const mountain = (base, peaks, color) => {
      sky.fillStyle = color;
      sky.beginPath();
      sky.moveTo(0, 768);
      sky.lineTo(0, base);
      for (const [x, y] of peaks) sky.lineTo(x, y);
      sky.lineTo(1024, base);
      sky.lineTo(1024, 768);
      sky.closePath();
      sky.fill();
    };
    mountain(
      550,
      [
        [80, 400],
        [210, 505],
        [385, 290],
        [585, 485],
        [710, 365],
        [960, 520],
      ],
      "#648da3",
    );
    mountain(
      630,
      [
        [0, 575],
        [170, 430],
        [315, 600],
        [510, 415],
        [680, 585],
        [890, 450],
        [1024, 560],
      ],
      "#aec9d0",
    );
    mountain(
      710,
      [
        [0, 650],
        [220, 610],
        [430, 665],
        [680, 605],
        [1024, 660],
      ],
      "#d7e6e4",
    );
    for (let i = 0; i < 34; i++) {
      const x = i * 34 - 25 + rnd() * 25;
      const y = 590 + rnd() * 90;
      const height = 110 + rnd() * 150;
      const width = height * 0.37;
      sky.fillStyle = i % 2 ? "#183c49" : "#245160";
      sky.beginPath();
      sky.moveTo(x, y - height);
      sky.lineTo(x - width, y);
      sky.lineTo(x + width, y);
      sky.closePath();
      sky.fill();
      sky.strokeStyle = "#c5dddc";
      sky.lineWidth = 3;
      for (let n = 0; n < 3; n++) {
        const py = y - height * (0.25 + n * 0.2);
        sky.beginPath();
        sky.moveTo(x - width * (0.18 + n * 0.16), py);
        sky.lineTo(x, py + 8);
        sky.lineTo(x + width * (0.18 + n * 0.16), py);
        sky.stroke();
      }
    }
    const windowTexture = new THREE.CanvasTexture(view);
    windowTexture.colorSpace = THREE.SRGBColorSpace;
    const winterView = new THREE.Mesh(
      new THREE.PlaneGeometry(2.16, 2.03),
      new THREE.MeshBasicMaterial({ map: windowTexture }),
    );
    winterView.position.set(2.8, 3.0, -4.47);
    scene.add(winterView);
    cube(2.8, 3, -4.35, 0.12, 2.2, 0.14, mats.wood2);
    cube(2.8, 3, -4.34, 2.35, 0.12, 0.14, mats.wood2);
    cube(2.8, 1.85, -4.35, 2.65, 0.16, 0.5, mats.dark);
    // Fireplace, mantel, logs, warm fire and stockings.
    const stone = mat("#77706a");
    const stone2 = mat("#90857b");
    cube(-3.25, 1.35, -4.25, 2.5, 2.7, 0.8, stone);
    for (let y = 0; y < 5; y++)
      for (let x = 0; x < 4; x++)
        cube(
          -4.3 + x * 0.7 + (y % 2) * 0.06,
          0.25 + y * 0.5,
          -3.82,
          0.64,
          0.44,
          0.12,
          (x + y) % 2 ? stone : stone2,
        );
    cube(-3.25, 0.75, -3.72, 1.6, 1.35, 0.16, mat("#241b1a"));
    cube(-3.25, 2.65, -3.65, 2.8, 0.22, 1.1, mats.dark);
    for (let i = 0; i < 3; i++) {
      let log = cube(-3.65 + i * 0.36, 0.35, -3.5, 0.85, 0.15, 0.2, mats.wood);
      log.rotation.z = (i - 1) * 0.13;
    }
    for (let i = 0; i < 5; i++) {
      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.13 + i * 0.025, 0.55 + i * 0.08, 6),
        mat(i % 2 ? "#ffd66b" : "#f17830", {
          emissive: i % 2 ? "#ff9800" : "#d94808",
          emissiveIntensity: 0.8,
        }),
      );
      flame.position.set(-3.75 + i * 0.25, 0.75, -3.45);
      scene.add(flame);
    }
    for (const x of [-4, -2.45]) {
      const sockShape = new THREE.Shape();
      sockShape.moveTo(-0.14, 0.32);
      sockShape.lineTo(0.14, 0.32);
      sockShape.lineTo(0.14, -0.16);
      sockShape.quadraticCurveTo(0.2, -0.24, 0.33, -0.24);
      sockShape.quadraticCurveTo(0.43, -0.26, 0.42, -0.36);
      sockShape.quadraticCurveTo(0.4, -0.46, 0.25, -0.45);
      sockShape.lineTo(-0.04, -0.45);
      sockShape.quadraticCurveTo(-0.14, -0.44, -0.14, -0.28);
      sockShape.closePath();
      const sock = new THREE.Mesh(
        new THREE.ExtrudeGeometry(sockShape, {
          depth: 0.07,
          bevelEnabled: true,
          bevelSize: 0.025,
          bevelThickness: 0.02,
          bevelSegments: 2,
        }),
        mat("#9d302a"),
      );
      sock.position.set(x, 2.15, -3.53);
      scene.add(sock);
      cube(x, 2.47, -3.45, 0.38, 0.14, 0.12, mats.cream);
    }
    // Spruce garlands soften the mantel and window frames.
    const pine = mat("#183f2d");
    for (let i = 0; i < 25; i++) {
      const sprig = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.52, 7), pine);
      sprig.position.set(
        -4.52 + i * 0.105,
        2.82 + Math.sin(i * 0.35) * 0.035,
        -3.5,
      );
      sprig.rotation.z = Math.PI / 2 + (i % 2 ? 0.3 : -0.3);
      scene.add(sprig);
    }
    for (const x of [-4.1, -3.25, -2.4]) {
      cube(x, 2.95, -3.58, 0.1, 0.24, 0.1, mats.cream);
      const flame = new THREE.Mesh(
        new THREE.SphereGeometry(0.05, 10, 8),
        mat("#ffe0a0", { emissive: "#ff942c", emissiveIntensity: 1.5 }),
      );
      flame.position.set(x, 3.1, -3.58);
      scene.add(flame);
    }
    // Tree with layered branches, individual ornaments and star.
    cube(0, 0.26, -3.55, 0.32, 0.52, 0.32, mats.dark);
    const green = [mat("#174a36"), mat("#1e6043"), mat("#22674a")];
    for (let i = 0; i < 4; i++) {
      const branches = new THREE.Mesh(
        new THREE.ConeGeometry(1.25 - i * 0.22, 1.35, 9),
        green[i % 3],
      );
      branches.position.set(0, 0.85 + i * 0.58, -3.55);
      branches.castShadow = true;
      scene.add(branches);
    }
    for (let level = 0; level < 4; level++) {
      const radius = 0.85 - level * 0.17;
      for (let n = 0; n < 10; n++) {
        const angle = (n * Math.PI * 2) / 10 + level * 0.3;
        const branch = new THREE.Mesh(
          new THREE.SphereGeometry(1, 12, 8),
          green[(n + level) % green.length],
        );
        branch.position.set(
          Math.cos(angle) * radius,
          0.9 + level * 0.55,
          -3.55 + Math.sin(angle) * radius,
        );
        branch.scale.set(0.36 - level * 0.045, 0.22, 0.36 - level * 0.045);
        branch.castShadow = true;
        scene.add(branch);
      }
    }
    const bulbMats = [
      mat("#cf4939", { metalness: 0.35 }),
      mats.gold,
      mat("#dfd5bc"),
    ];
    for (let i = 0; i < 20; i++) {
      let a = i * 2.4,
        r = 0.28 + (i % 4) * 0.19;
      let ball = new THREE.Mesh(
        new THREE.SphereGeometry(0.07, 12, 8),
        bulbMats[i % 3],
      );
      ball.position.set(
        Math.sin(a) * r,
        0.9 + (i % 5) * 0.42,
        -3.55 + Math.cos(a) * r,
      );
      scene.add(ball);
    }
    const starShape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const angle = (i * Math.PI) / 5 + Math.PI / 2;
      const radius = i % 2 ? 0.11 : 0.25;
      const x = Math.cos(angle) * radius,
        y = Math.sin(angle) * radius;
      if (i === 0) starShape.moveTo(x, y);
      else starShape.lineTo(x, y);
    }
    starShape.closePath();
    const star = new THREE.Mesh(
      new THREE.ExtrudeGeometry(starShape, {
        depth: 0.08,
        bevelEnabled: true,
        bevelSize: 0.025,
        bevelThickness: 0.03,
      }),
      mats.gold,
    );
    star.position.set(0, 3.4, -3.45);
    scene.add(star);
    for (let i = 0; i < 48; i++) {
      const y = 0.65 + i * 0.047;
      const radius = 1.12 - (y - 0.65) * 0.34;
      const angle = i * 0.58;
      const light = new THREE.Mesh(
        new THREE.SphereGeometry(0.035, 8, 6),
        mats.gold,
      );
      light.position.set(
        Math.sin(angle) * radius,
        y,
        -3.55 + Math.cos(angle) * radius,
      );
      scene.add(light);
    }
    // A string of warm lights runs along the beam.
    for (let i = 0; i < 15; i++) {
      const glow = new THREE.Mesh(
        new THREE.SphereGeometry(0.045, 10, 8),
        mat(i % 3 ? "#f6c777" : "#e87860", {
          emissive: i % 3 ? "#cc7438" : "#a53220",
          emissiveIntensity: 0.8,
        }),
      );
      glow.position.set(
        -4.3 + i * 0.61,
        4.85 - 0.12 * Math.sin(i * 0.65),
        -4.28,
      );
      scene.add(glow);
    }
    const lampStand = mat("#876239", { metalness: 0.45 });
    const lampBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.35, 0.4, 0.08, 20),
      lampStand,
    );
    lampBase.position.set(-4.2, 0.08, 0.3);
    scene.add(lampBase);
    const lampPost = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.045, 2.5, 12),
      lampStand,
    );
    lampPost.position.set(-4.2, 1.3, 0.3);
    scene.add(lampPost);
    const shade = new THREE.Mesh(
      new THREE.CylinderGeometry(0.26, 0.58, 0.65, 24, 1, true),
      mat("#f0ca8b", {
        side: THREE.DoubleSide,
        emissive: "#a7612a",
        emissiveIntensity: 0.55,
      }),
    );
    shade.position.set(-4.2, 2.5, 0.3);
    scene.add(shade);
    const lampLight = new THREE.PointLight(0xffb766, 12, 5);
    lampLight.position.set(-4.2, 2.3, 0.35);
    scene.add(lampLight);
    // Braided rug and gifts in the foreground.
    const rug = new THREE.Mesh(
      new THREE.CylinderGeometry(2.35, 2.35, 0.035, 48),
      mat("#7a3028"),
    );
    rug.position.set(0.45, 0.015, -0.3);
    rug.scale.z = 0.63;
    scene.add(rug);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.93, 0.025, 8, 64),
      mats.gold,
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0.45, 0.045, -0.3);
    ring.scale.y = 0.63;
    scene.add(ring);
    const gifts = [];
    const defs = [
      [-1.0, 0.52, 0, "#ae332f", "#e6c16b", "ep"],
      [0.4, 0.42, 0.35, "#25725d", "#f2dca6", "coins"],
      [1.75, 0.57, -0.15, "#394f89", "#d9b25b", "boost"],
    ];
    defs.forEach(([x, h, z, color, ribbon, id]) => {
      const group = new THREE.Group();
      group.position.set(x, h / 2 + 0.07, z);
      const box = mat(color);
      const rib = mat(ribbon, { metalness: 0.25 });
      cube(0, 0, 0, 1, h, 0.85, box, group);
      cube(0, h / 2 + 0.035, 0, 1.09, 0.12, 0.94, box, group);
      cube(0, 0, 0.435, 0.15, h + 0.03, 0.025, rib, group);
      cube(0, h / 2 + 0.1, 0, 0.15, 0.025, 0.96, rib, group);
      cube(0, h / 2 + 0.1, 0, 1.1, 0.025, 0.15, rib, group);
      for (const dir of [-1, 1]) {
        const loop = new THREE.Mesh(
          new THREE.TorusGeometry(0.13, 0.035, 8, 20),
          rib,
        );
        loop.position.set(dir * 0.15, h / 2 + 0.22, 0);
        loop.rotation.y = dir * 0.5;
        group.add(loop);
      }
      group.traverse((o) => {
        o.userData.giftId = id;
      });
      scene.add(group);
      gifts.push({ id, group, box });
    });
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let down;
    function click(event) {
      if (
        down &&
        Math.hypot(event.clientX - down[0], event.clientY - down[1]) > 8
      )
        return;
      const r = renderer.domElement.getBoundingClientRect();
      pointer.set(
        ((event.clientX - r.left) / r.width) * 2 - 1,
        -((event.clientY - r.top) / r.height) * 2 + 1,
      );
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster.intersectObjects(
        gifts.map((g) => g.group),
        true,
      )[0];
      if (hit?.object.userData.giftId)
        state.current.onSelect(hit.object.userData.giftId);
    }
    const canvas = renderer.domElement;
    const pointerDown = (e) => {
      down = [e.clientX, e.clientY];
    };
    canvas.addEventListener("pointerdown", pointerDown);
    canvas.addEventListener("pointerup", click);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    const resize = () => {
      const w = host.clientWidth || 1,
        h = host.clientHeight || 1;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      const portrait = w / h < 1.3;
      camera.position.set(
        portrait ? 0.4 : 0.8,
        portrait ? 4.4 : 4.6,
        portrait ? 10.5 : 10.7,
      );
      camera.fov = portrait ? 55 : 46;
      camera.lookAt(0, portrait ? 2.1 : 2.05, -2.3);
      camera.updateProjectionMatrix();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    resize();
    function render(t) {
      for (const gift of gifts) {
        const picked = state.current.selected === gift.id;
        const opened = state.current.claimed.includes(gift.id);
        gift.box.emissive.set(picked ? "#3d2b12" : "#000000");
        gift.box.color.set(
          opened ? "#665846" : defs.find((def) => def[5] === gift.id)[3],
        );
        gift.group.scale.setScalar(picked ? 1.08 : 1);
        gift.group.rotation.y = reduced.matches
          ? 0
          : Math.sin(t * 0.001 + gift.group.position.x) * 0.025;
        gift.group.visible = true;
      }
      fireLight.intensity = reduced.matches ? 18 : 18 + Math.sin(t * 0.006) * 2;
      renderer.render(scene, camera);
      frame = requestAnimationFrame(render);
    }
    frame = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      canvas.removeEventListener("pointerdown", pointerDown);
      canvas.removeEventListener("pointerup", click);
      scene.traverse((o) => {
        o.geometry?.dispose();
        if (o.material) {
          for (const material of Array.isArray(o.material)
            ? o.material
            : [o.material])
            material.dispose();
        }
      });
      grainTexture.dispose();
      windowTexture.dispose();
      renderer.dispose();
      canvas.remove();
    };
  }, []);
  return (
    <div className="cabin-scene" ref={container} aria-hidden="true">
      {unavailable && (
        <div className="cabin-scene-fallback">
          ✦ 🎄 ✦<br />
          The wooden cabin is ready.
          <br />
          <small>Select a present below.</small>
        </div>
      )}
    </div>
  );
}
