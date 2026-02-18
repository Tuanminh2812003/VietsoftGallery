import { useEffect, useMemo, useState } from "react";
import Modal from "../Modal";
import { updateExhibition } from "@/api/exhibitionApi";
import { useNavigate } from "react-router-dom";

export default function EditExhibitionInfoModal({
  isVisible,
  onClose,
  exhibition,            // object exhibition đang sửa
  onSuccess,
  goToRoomEditAfterSave = false,
}) {
  const navigate = useNavigate();

  const api = {
    success: ({ message, description }) => alert(`${message}\n${description || ""}`),
    error: ({ message, description }) => alert(`${message}\n${description || ""}`),
  };

  const emptyForm = useMemo(
    () => ({
      title: "",
      description: "",
      status: "draft",
      category: "",
      tags: "",
      cover_image: null,   // File | string | null
      thumbnail: null,     // File | string | null
    }),
    []
  );

  const [isLoading, setIsLoading] = useState(false);
  const [form, setForm] = useState(emptyForm);

  const [coverPreview, setCoverPreview] = useState("");
  const [thumbnailPreview, setThumbnailPreview] = useState("");

  useEffect(() => {
    if (!isVisible) return;

    setCoverPreview("");
    setThumbnailPreview("");

    if (!exhibition) {
      setForm(emptyForm);
      return;
    }

    setForm({
      title: exhibition?.title || "",
      description: exhibition?.description || "",
      status: exhibition?.status || "draft",
      category: exhibition?.category || "",
      tags: Array.isArray(exhibition?.tags)
        ? exhibition.tags.join(", ")
        : (exhibition?.tags || ""),
      cover_image: exhibition?.cover_image_url || null,   
      thumbnail: exhibition?.thumbnail_url || null,
    });
  }, [exhibition, emptyForm, isVisible]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (isLoading || !exhibition?.id) return;

    setIsLoading(true);
    try {
      const payload = {
        title: form.title || null,
        description: form.description || "",
        status: form.status,
        category: form.category || "",
        tags: form.tags
          ? form.tags.split(",").map((t) => t.trim()).filter(Boolean)
          : [],
      };

      if (form.cover_image instanceof File) payload.cover_image = form.cover_image;
      if (form.thumbnail instanceof File) payload.thumbnail = form.thumbnail;

      await updateExhibition(exhibition.id, payload);

      api.success({ message: "Thành công", description: "Đã cập nhật Exhibition." });

      onSuccess?.();
      onClose?.();

      if (goToRoomEditAfterSave) {
        navigate(`/exhibition-edit/${exhibition.slug}`);
      }
    } catch (err) {
      console.error(err);
      api.error({
        message: "Lỗi",
        description: err?.message || "Không thể cập nhật Exhibition. Vui lòng thử lại.",
      });
    } finally {
      setIsLoading(false);
    }
  }

  function handleClose() {
    setIsLoading(false);
    setForm(emptyForm);
    setCoverPreview("");
    setThumbnailPreview("");
    onClose?.();
  }

  return (
    <Modal isVisible={isVisible} onClose={handleClose}>
      <div className="text-2xl font-semibold text-[#2e2e2e] w-full mb-4">
        CẬP NHẬT EXHIBITION
        {exhibition?.title ? (
          <span>
            {" "}
            – <span className="underline">{exhibition.title}</span>
          </span>
        ) : null}
      </div>

      <form className="flex flex-col w-full mt-4" onSubmit={handleSubmit}>
        {/* Title */}
        <label className="mb-2">Tiêu đề</label>
        <input
          type="text"
          disabled={isLoading}
          className="bg-gray-200 p-3 mb-4 text-[16px] outline-none w-full"
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          placeholder="Tiêu đề (tùy chọn)"
        />

        {/* Description */}
        <label className="mb-2">Mô tả</label>
        <textarea
          disabled={isLoading}
          className="bg-gray-200 p-3 mb-4 text-[16px] outline-none w-full min-h-[100px]"
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          placeholder="Mô tả"
        />

        {/* Category */}
        <label className="mb-2">Danh mục</label>
        <input
          type="text"
          disabled={isLoading}
          className="bg-gray-200 p-3 mb-4 text-[16px] outline-none w-full"
          value={form.category}
          onChange={(e) => setForm({ ...form, category: e.target.value })}
          placeholder="Danh mục"
        />

        {/* Tags */}
        <label className="mb-2">Tags</label>
        <input
          type="text"
          disabled={isLoading}
          className="bg-gray-200 p-3 mb-4 text-[16px] outline-none w-full"
          value={form.tags}
          onChange={(e) => setForm({ ...form, tags: e.target.value })}
          placeholder="Tags (ngăn cách bằng dấu phẩy)"
        />

        {/* Status */}
        <label className="mb-2">Trạng thái</label>
        <select
          disabled={isLoading}
          value={form.status}
          onChange={(e) => setForm({ ...form, status: e.target.value })}
          className="bg-gray-200 p-3 mb-4 text-[16px] outline-none w-full"
        >
          <option value="draft">Draft</option>
          <option value="published">Published</option>
        </select>

        {/* Cover */}
        <label className="mb-2">Ảnh bìa (Cover)</label>
        {(coverPreview || (typeof form.cover_image === "string" && form.cover_image)) && (
          <img
            src={coverPreview || form.cover_image}
            className="w-full h-40 object-cover border mb-3"
            alt="Cover"
          />
        )}

        <input
          type="file"
          disabled={isLoading}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) {
              setCoverPreview(URL.createObjectURL(file));
              setForm({ ...form, cover_image: file });
            }
          }}
          className="mb-4 w-full"
        />

        {/* Thumbnail */}
        <label className="mb-2">Thumbnail</label>
        {(thumbnailPreview || (typeof form.thumbnail === "string" && form.thumbnail)) && (
          <img
            src={thumbnailPreview || form.thumbnail}
            className="w-full h-40 object-cover border mb-3"
            alt="Thumbnail"
          />
        )}

        <input
          type="file"
          disabled={isLoading}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) {
              setThumbnailPreview(URL.createObjectURL(file));
              setForm({ ...form, thumbnail: file });
            }
          }}
          className="mb-4 w-full"
        />

        <button
          className={`primary-button mt-2 flex justify-center items-center gap-2 transition-all ${
            isLoading ? "opacity-70 cursor-not-allowed" : ""
          }`}
          disabled={isLoading}
        >
          {isLoading && (
            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
          )}
          {isLoading ? "ĐANG LƯU..." : "LƯU THAY ĐỔI"}
        </button>
        <div
          onClick={() => navigate(`/exhibition-edit/${exhibition.slug}`)}
        >
          Sửa phòng 3D
        </div>
      </form>
    </Modal>
  );
}
