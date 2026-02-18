// environmentApi.jsx
import { fetchWithAuth, forceLogout } from "./authApi.jsx";

const BASE_URL = "https://nsumwobjesbawigigfwy.functions.supabase.co";
const PUBLIC_API_KEY = "3D_GALLERY_PUBLIC_API_2025_VS";

/**
 * Lấy toàn bộ danh sách environment public (không cần token)
 * GET /public-env
 * @returns {Promise<Array>}
 */
export async function getAllPublicEnvironments() {
  try {
    const res = await fetch(`${BASE_URL}/public-environment`, {
      method: "GET",
      headers: {
        "x-api-key": PUBLIC_API_KEY,
      },
    });

    const data = await res.json();

    if (!res.ok || !data.success) {
      throw new Error(data.message || "Lấy danh sách environment public thất bại");
    }

    return data?.data || [];
  } catch (err) {
    console.error("getAllPublicEnvironments error:", err);
    throw err;
  }
}

/**
 * Lấy danh sách environment (cần token)
 * GET /env?...
 * @param {Object} params - object query (vd: { page, limit, keyword, user_id, ... })
 * @returns {Promise<Array>}
 */
export async function getEnvironmentByUserId(params = {}) {
  try {
    const query = new URLSearchParams(params).toString();
    const res = await fetchWithAuth(`/env${query ? `?${query}` : ""}`, {
      method: "GET",
    });

    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || "Lấy danh sách environment thất bại");
    }

    console.log("Environment list:", data);
    return data?.data?.results || [];
  } catch (err) {
    console.error("getEnvironmentByUserId error:", err);
    forceLogout();
    throw err;
  }
}

/**
 * Lấy chi tiết environment theo ID (cần token)
 * GET /env?env_id=...
 * @param {string} envId
 * @returns {Promise<Object|null>}
 */
export async function getEnvironmentDetail(envId) {
  try {
    if (!envId) throw new Error("Thiếu env_id");

    const res = await fetchWithAuth(`/env?env_id=${envId}`, {
      method: "GET",
    });

    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || "Lấy chi tiết environment thất bại");
    }

    console.log("Environment detail:", data);
    return data?.data || null;
  } catch (err) {
    console.error("getEnvironmentDetail error:", err);
    throw err;
  }
}

/**
 * Tạo environment (cần token)
 * POST /env
 * @param {Object} payload - dữ liệu env (tùy backend), ví dụ:
 *  { title, env_for, hdr_url, skybox_urls, intensity, rotation, is_public, ... }
 * @returns {Promise<Object>}
 */
export async function createEnvironment(payload = {}) {
  try {
    const res = await fetchWithAuth(`/environment`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || "Tạo environment thất bại");
    }

    console.log("Tạo environment thành công:", data);
    return data;
  } catch (err) {
    console.error("createEnvironment error:", err);
    throw err;
  }
}

/**
 * Cập nhật environment theo ID (cần token)
 * PUT /env?env_id=...
 * @param {string} envId
 * @param {Object} payload - fields cần update
 * @returns {Promise<Object>}
 */
export async function updateEnvironment(envId, payload = {}) {
  try {
    if (!envId) throw new Error("Thiếu env_id để cập nhật");

    const res = await fetchWithAuth(`/env?env_id=${envId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || "Cập nhật environment thất bại");
    }

    console.log(`Cập nhật environment ${envId} thành công:`, data);
    return data;
  } catch (err) {
    console.error("updateEnvironment error:", err);
    throw err;
  }
}

/**
 * Xóa một hoặc nhiều environment (cần token)
 * DELETE /env
 * body: { env_ids: [...] }
 * @param {string|string[]} envIds
 * @returns {Promise<Object>}
 */
export async function deleteEnvironment(envIds) {
  try {
    if (!envIds || (Array.isArray(envIds) && envIds.length === 0)) {
      throw new Error("Thiếu env_ids để xóa");
    }

    const ids = Array.isArray(envIds) ? envIds : [envIds];

    const res = await fetchWithAuth(`/environment`, {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ env_ids: ids }),
    });

    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || "Xóa environment thất bại");
    }

    console.log("Đã xóa environment:", ids);
    return data;
  } catch (err) {
    console.error("deleteEnvironment error:", err);
    throw err;
  }
}
