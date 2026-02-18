// SceneGround.jsx
import { useEffect, useMemo } from "react";
import { useLoader } from "@react-three/fiber";
import { MeshReflectorMaterial, useTexture } from "@react-three/drei";
import * as THREE from "three";

export default function SceneGround({
  mode,
  groundRef,
  isReflective,
  groundSettings,
  groundSettingMode,
  groundTexture,
  hideGround = false,
}) {
  // ====== FILE MODE: load 1 texture image ======
  const groundTextureUrl = groundTexture?.image;
  const loadedGroundTexture = useLoader(
    THREE.TextureLoader,
    groundTextureUrl || "/textures/default/tex_default_alb.jpg"
  );

  const ground_Texture = useMemo(() => {
    const t = loadedGroundTexture?.clone?.() ?? loadedGroundTexture;
    if (!t) return null;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(40, 40);
    return t;
  }, [loadedGroundTexture]);

  // ====== PRESET MODE: load alb/nor/orm ======
  const albUrl = groundTexture?.alb || "/textures/default/tex_default_alb.jpg";
  const norUrl = groundTexture?.nor || "/textures/default/tex_default_nor.jpg";
  const ormUrl = groundTexture?.orm || "/textures/default/tex_default_orm.jpg";

  const [albedoTex, normalTex, ormTex] = useTexture([albUrl, norUrl, ormUrl]);

  const { clonedAlbedo, clonedNormal, clonedOrm } = useMemo(() => {
    const a = albedoTex?.clone?.() ?? albedoTex;
    const n = normalTex?.clone?.() ?? normalTex;
    const o = ormTex?.clone?.() ?? ormTex;

    [a, n, o].forEach((tex) => {
      if (!tex) return;
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(40, 40);
      tex.anisotropy = 16;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
    });

    return { clonedAlbedo: a, clonedNormal: n, clonedOrm: o };
  }, [albedoTex, normalTex, ormTex]);

  useEffect(() => {
    if (!groundRef?.current) return;
    groundRef.current.layers.set(0);

    if (groundSettingMode === "preset") {
      const geo = groundRef.current.geometry;
      if (geo?.attributes?.uv && !geo.attributes.uv2) {
        geo.setAttribute("uv2", geo.attributes.uv);
      }
    }
  }, [groundRef, groundSettingMode]);

  // ========== RENDER ==========
  if (groundSettingMode === "ground") {
    return (
      <mesh receiveShadow ref={groundRef} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[200, 200]} />
        {hideGround ? (
          <meshBasicMaterial transparent opacity={0} colorWrite={false} />
        ) : (
          <MeshReflectorMaterial
            blur={groundSettings?.blur}
            resolution={groundSettings?.resolution}
            mixBlur={groundSettings?.mixBlur}
            mixStrength={groundSettings?.mixStrength}
            roughness={groundSettings?.roughness}
            depthScale={groundSettings?.depthScale}
            minDepthThreshold={groundSettings?.minDepthThreshold}
            maxDepthThreshold={groundSettings?.maxDepthThreshold}
            metalness={groundSettings?.metalness}
            color={groundSettings?.color}
          />
        )}
      </mesh>
    );
  }

  if (groundSettingMode === "file") {
    return (
      <mesh receiveShadow ref={groundRef} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[200, 200]} />
        {hideGround ? (
          <meshBasicMaterial transparent opacity={0} colorWrite={false} />
        ) : (
          <MeshReflectorMaterial map={ground_Texture} roughness={1} metalness={0} />
        )}
      </mesh>
    );
  }

  // preset
  if (groundSettingMode === "preset") {
    return (
      <mesh receiveShadow ref={groundRef} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[200, 200]} />
        {hideGround ? (
          <meshBasicMaterial transparent opacity={0} colorWrite={false} />
        ) : (
          <meshStandardMaterial
            map={clonedAlbedo}
            normalMap={clonedNormal}
            aoMap={clonedOrm}
            roughnessMap={clonedOrm}
            metalnessMap={clonedOrm}
            color={groundSettings?.color}
          />
        )}
      </mesh>
    );
  }

  return null;
}
