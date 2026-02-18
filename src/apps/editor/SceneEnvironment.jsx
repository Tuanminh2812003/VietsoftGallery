// SceneEnvironment.jsx
import { useEffect, useMemo, useRef } from "react";
import { useThree, useFrame } from "@react-three/fiber";
import { Environment, Sky } from "@react-three/drei";
import * as THREE from "three";

// ===== Helpers =====
const safeParseJson = (v) => {
  if (!v) return null;
  if (typeof v === "object") return v;
  try {
    return JSON.parse(v);
  } catch {
    return null;
  }
};

const normalizeKey = (s) => (s ?? "").toString().trim().toLowerCase();

// Tìm environment mà metadata.preset[] có chứa presetName
const toArray = (v) => (Array.isArray(v) ? v : v ? [v] : []);

const findEnvByKey = (environments, keyRaw) => {
  if (!Array.isArray(environments) || !keyRaw) return null;
  const key = normalizeKey(keyRaw);

  return (
    environments.find((env) => {
      const meta = safeParseJson(env?.metadata) || {};
      const presets = toArray(meta.preset);
      const names = toArray(meta.name);

      // match theo preset hoặc theo name
      return (
        presets.some((p) => normalizeKey(p) === key) ||
        names.some((n) => normalizeKey(n) === key)
      );
    }) || null
  );
};

/**
 * SkyboxRenderer
 * - preset: load cubemap từ environments theo metadata.preset[] chứa preset
 * - filePath: equirect jpg/png/webp OR folder cubemap local
 * - setBackground: có set scene.background không
 * - setEnvironment: có set scene.environment không
 */
const SkyboxRenderer = ({
  preset,
  filePath,
  environments,
  setBackground = true,
  setEnvironment = true,
}) => {
  const { scene } = useThree();

  useEffect(() => {
    if (!preset && !filePath) {
      // chỉ clear nếu component đang quản lý (an toàn hơn)
      if (setBackground) scene.background = null;
      if (setEnvironment) scene.environment = null;
      return;
    }

    let cleanupFn = null;

    // =========================
    // FILE PATH MODE
    // =========================
    if (filePath) {
      // equirectangular image
      if (filePath.match(/\.(jpg|jpeg|png|webp)$/i)) {
        const textureLoader = new THREE.TextureLoader();
        const texture = textureLoader.load(
          filePath,
          (loadedTexture) => {
            loadedTexture.mapping = THREE.EquirectangularReflectionMapping;
            if (setBackground) scene.background = loadedTexture;
            if (setEnvironment) scene.environment = loadedTexture;
          },
          undefined,
          (error) => {
            console.warn("Failed to load custom skybox file:", filePath, error);
          }
        );

        cleanupFn = () => {
          if (setBackground) scene.background = null;
          if (setEnvironment) scene.environment = null;
          if (texture) texture.dispose();
        };

        return cleanupFn;
      }

      // folder cubemap local
      const filename = filePath.split("/").pop();
      const nameWithoutExt = filename.split(".")[0];
      const folderPath = `/hdri/${
        nameWithoutExt.charAt(0).toUpperCase() + nameWithoutExt.slice(1)
      }/`;

      const imagePaths = [
        `${folderPath}px.jpg`,
        `${folderPath}nx.jpg`,
        `${folderPath}py.jpg`,
        `${folderPath}ny.jpg`,
        `${folderPath}pz.jpg`,
        `${folderPath}nz.jpg`,
      ];

      const loader = new THREE.CubeTextureLoader();
      const cubeTexture = loader.load(
        imagePaths,
        (tex) => {
          if (setBackground) scene.background = tex;
          if (setEnvironment) scene.environment = tex;
        },
        undefined,
        (error) => console.warn("Failed to load cubemap skybox:", error)
      );

      cleanupFn = () => {
        if (setBackground) scene.background = null;
        if (setEnvironment) scene.environment = null;
        if (cubeTexture) cubeTexture.dispose();
      };

      return cleanupFn;
    }

    // =========================
    // PRESET MODE: load shared cubemap from API env
    // =========================
    if (preset) {
      const env = findEnvByKey(environments, preset);

      const urlPaths = env
        ? [env.px_url, env.nx_url, env.py_url, env.ny_url, env.pz_url, env.nz_url]
        : null;

      const hasAllUrls = urlPaths && urlPaths.every(Boolean);

      if (hasAllUrls) {
        const loader = new THREE.CubeTextureLoader();
        loader.setCrossOrigin("anonymous");

        const cubeTexture = loader.load(
          urlPaths,
          (tex) => {
            if (setBackground) scene.background = tex;
            if (setEnvironment) scene.environment = tex;
          },
          undefined,
          (error) =>
            console.warn("Failed to load shared skybox urls:", error, env)
        );

        cleanupFn = () => {
          if (setBackground) scene.background = null;
          if (setEnvironment) scene.environment = null;
          if (cubeTexture) cubeTexture.dispose();
        };

        return cleanupFn;
      }

      console.warn("Shared cubemap missing for preset:", preset, env);
      return () => {};
    }

    return cleanupFn;
  }, [preset, filePath, environments, scene, setBackground, setEnvironment]);

  return null;
};

export default function SceneEnvironment({
  skySettingMode,
  skySettings,
  hdri,
  environments,
}) {
  const sunLightRef = useRef(null);
  const frameCounter = useRef(0);

  // ===== preset env resolve =====
  const resolvedEnv = useMemo(() => {
    if (skySettingMode !== "preset") return null;
    if (!hdri || hdri.startsWith("/")) return null;
    return findEnvByKey(environments, hdri);
  }, [skySettingMode, hdri, environments]);

  const envMeta = useMemo(() => safeParseJson(resolvedEnv?.metadata) || {}, [resolvedEnv]);

  const cubeUrls = useMemo(() => {
    if (!resolvedEnv) return null;
    return [resolvedEnv.px_url, resolvedEnv.nx_url, resolvedEnv.py_url, resolvedEnv.ny_url, resolvedEnv.pz_url, resolvedEnv.nz_url];
  }, [resolvedEnv]);

  const hasCube = !!(cubeUrls && cubeUrls.every(Boolean));
  const hasHdri = !!resolvedEnv?.hdri_url;

  useFrame(() => {
    if (!sunLightRef.current) return;
    frameCounter.current += 1;
    if (frameCounter.current % 10 !== 0) return;

    const distance = skySettings?.distance || 450000;
    const phi = THREE.MathUtils.degToRad(90 - (skySettings?.inclination ?? 0));
    const theta = THREE.MathUtils.degToRad(skySettings?.azimuth ?? 0);

    const dynamicSunPos = new THREE.Vector3().setFromSphericalCoords(distance, phi, theta);

    const useDynamic =
      (skySettings?.inclination ?? 0) !== 0 || (skySettings?.azimuth ?? 0) !== 0;

    const sunPos = useDynamic
      ? dynamicSunPos
      : new THREE.Vector3(...(skySettings?.sunPosition ?? [0, 1, 0]));

    const sunNormalized = sunPos.clone().normalize();
    const sunHeight = sunNormalized.y;

    const baseIntensity = Math.max(0.5, sunHeight * 30 + 15);
    const turbidityFactor = Math.max(0.2, 1 - ((skySettings?.turbidity ?? 1) - 1) / 25);
    const exposureFactor = Math.pow(2, skySettings?.exposure ?? 0);

    const distFromOrigin = sunPos.length();
    const k = 0.0001;
    const falloff = 1 / (1 + k * distFromOrigin * distFromOrigin);

    const finalIntensity = baseIntensity * turbidityFactor * exposureFactor * falloff;

    sunLightRef.current.intensity = finalIntensity;
    sunLightRef.current.position.copy(sunPos);

    if (sunLightRef.current.target) {
      sunLightRef.current.target.position.set(0, 0, 0);
      sunLightRef.current.target.updateMatrixWorld();
    }

    const warmColor = new THREE.Color(1, 0.8, 0.6);
    const neutralColor = new THREE.Color(1, 0.95, 0.9);
    const coolColor = new THREE.Color(0.8, 0.9, 1);

    let sunColor;
    if (sunHeight < 0.1) sunColor = warmColor;
    else if (sunHeight > 0.7) {
      const t = Math.min(1, (sunHeight - 0.7) / 0.3);
      sunColor = neutralColor.clone().lerp(coolColor, t);
    } else {
      const t = (sunHeight - 0.1) / 0.6;
      sunColor = warmColor.clone().lerp(neutralColor, t);
    }

    const atmosphereEffect = (skySettings?.rayleigh ?? 0) / 10;
    sunColor.lerp(coolColor, Math.min(0.3, atmosphereEffect));

    const mieEffect = (skySettings?.mieCoefficient ?? 0) * 10;
    const hazy = new THREE.Color(0.9, 0.9, 0.8);
    sunColor.lerp(hazy, Math.min(0.2, mieEffect));

    sunLightRef.current.color = sunColor;
  });

  return (
    <>
      {/* ===== SKY MODE ===== */}
      {skySettingMode === "sky" && (
        <>
          {hdri ? (
            <Sky {...skySettings} visible={false} />
          ) : (
            <Sky {...skySettings} />
          )}

          <directionalLight
            ref={sunLightRef}
            position={skySettings?.sunPosition}
            intensity={20}
            castShadow
            shadow-mapSize={[4096, 4096]}
            shadow-camera-near={0.1}
            shadow-camera-far={200}
            shadow-camera-left={-50}
            shadow-camera-right={50}
            shadow-camera-top={50}
            shadow-camera-bottom={-50}
            shadow-bias={-0.0001}
          />

          <ambientLight
            intensity={Math.max(
              0.2,
              ((skySettings?.rayleigh ?? 0) / 10) +
                Math.pow(2, skySettings?.exposure ?? 0) * 0.3
            )}
            color={skySettings?.ambientColor ?? "#ffffff"}
          />

          <SkyboxRenderer
            preset={hdri}
            environments={environments}
            setBackground
            setEnvironment={false}
          />
        </>
      )}

      {/* ===== PRESET MODE (theo 3 rule bạn yêu cầu) ===== */}
      {skySettingMode === "preset" && hdri && !hdri.startsWith("/") && (
        <>
          <ambientLight
            intensity={skySettings?.exposure ?? 0}
            color={skySettings?.ambientColor ?? "#ffffff"}
          />

          {/* ---------- CASE A: chỉ có HDRI ---------- */}
          {hasHdri && !hasCube && (
            <Environment files={resolvedEnv.hdri_url} background/>
          )}

          {/* ---------- CASE B: HDRI + cubemap ---------- */}
          {hasHdri && hasCube && (
            <>
              {/* HDRI chỉ làm environment */}
              <Environment files={resolvedEnv.hdri_url} background={false} />
              {/* Cubemap làm skybox background */}
              <SkyboxRenderer
                preset={hdri}
                environments={environments}
                setBackground
                setEnvironment={false}
              />
            </>
          )}

          {/* ---------- CASE C: chỉ có cubemap ---------- */}
          {!hasHdri && hasCube && (
            <>
              {/* C1: nếu metadata.preset có -> dùng preset environment như đang làm */}
              {Array.isArray(envMeta?.preset) && envMeta.preset.length > 0 ? (
                <>
                  <Environment preset={hdri} background={false} />
                  <SkyboxRenderer
                    preset={hdri}
                    environments={environments}
                    setBackground
                    setEnvironment={false}
                  />
                </>
              ) : (
                <>
                  {/* C2: không có metadata.preset -> dùng cubemap làm environment (files array) */}
                  <Environment files={cubeUrls} background={false} />
                  <SkyboxRenderer
                    preset={hdri}
                    environments={environments}
                    setBackground
                    setEnvironment={false}
                  />
                </>
              )}
            </>
          )}

          {/* Fallback cuối: nếu không có env API hoặc thiếu dữ liệu, vẫn dùng preset drei */}
          {!resolvedEnv && (
            <Environment preset={"sunset"} background />
          )}
        </>
      )}

      {/* ===== FILE MODE ===== */}
      {skySettingMode === "file" && hdri && (
        <>
          {hdri.match(/\.(hdr|exr)$/i) ? (
            <Environment files={hdri} background />
          ) : (
            <SkyboxRenderer filePath={hdri} />
          )}

          <ambientLight
            intensity={skySettings?.exposure ?? 0}
            color={skySettings?.ambientColor ?? "#ffffff"}
          />
        </>
      )}
    </>
  );
}
