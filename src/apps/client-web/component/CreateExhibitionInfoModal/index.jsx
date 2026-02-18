import { useEffect, useMemo, useState } from "react";
import Modal from "../Modal";
import { createExhibition } from "../../../../api/exhibitionApi";

export default function CreateExhibitionInfoModal({
  isVisible,
  onClose,
  template,
  onSuccess,
  mode = "blank", // 'blank' | 'template'
}) {
  const api = {
    success: ({ message, description }) => alert(`${message}\n${description || ""}`),
    error: ({ message, description }) => alert(`${message}\n${description || ""}`),
    };
  const [isLoading, setIsLoading] = useState(false);

  const emptyForm = useMemo(
    () => ({
      title: "",
      description: "",
      status: "draft",
      category: "",
      tags: "",
      cover_image: null, // File | string | null
      thumbnail: null,   // File | string | null
    }),
    []
  );

  const [form, setForm] = useState(emptyForm);

  const [coverPreview, setCoverPreview] = useState("");
  const [thumbnailPreview, setThumbnailPreview] = useState("");

  useEffect(() => {
    // reset mỗi khi đổi template / mở lại
    setForm(emptyForm);
    setCoverPreview("");
    setThumbnailPreview("");

    if (!template) return;

    const templateTitle = template?.name || template?.title || "";
    setForm({
      title: templateTitle ? `Bản sao của ${templateTitle}` : "",
      description: template?.description || "",
      status: "draft",
      category: template?.category || "",
      tags: Array.isArray(template?.tags) ? template.tags.join(", ") : (template?.tags || ""),
      cover_image: template?.cover_image_url || template?.cover_image || null,
      thumbnail: template?.thumbnail_url || template?.thumbnail || null,
    });
  }, [template, emptyForm]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (isLoading) return;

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
        cover_image: form.cover_image || null,
        thumbnail: form.thumbnail || null,

        environment_config: template?.wall_config,
      };

      if (template?.id) payload.room_template_id = template.id;

      await createExhibition(payload);

      api.success({
        message: "Thành công",
        description:
          mode === "template"
            ? "Đã tạo Exhibition từ template."
            : "Đã tạo Exhibition trống.",
      });

      onSuccess?.();
      handleClose();
    } catch (err) {
      console.error(err);
      api.error({
        message: "Lỗi",
        description: err?.message || "Không thể tạo Exhibition. Vui lòng thử lại.",
      });
    } finally {
      setIsLoading(false);
    }
  }

  function handleClose() {
    setForm(emptyForm);
    setCoverPreview("");
    setThumbnailPreview("");
    setIsLoading(false);
    onClose?.();
  }

  return (
    <Modal isVisible={isVisible} onClose={handleClose}>

      <div className="text-2xl font-semibold text-[#2e2e2e] w-full mb-4">
        {mode === "template" ? "TẠO EXHIBITION TỪ TEMPLATE" : "TẠO EXHIBITION"}
        {template?.name || template?.title ? (
          <span>
            {" "}
            từ{" "}
            <span className="underline">{template?.name || template?.title}</span>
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

        {/* Cover image */}
        <label className="mb-2">Ảnh bìa (Cover)</label>
        {(coverPreview || (typeof form.cover_image === "string" && form.cover_image)) && (
          <img
            src={coverPreview || form.cover_image}
            className="w-full h-40 object-cover border mb-3"
            alt="Cover"
          />
        )}

        <input
          key={`cover-${form.title}`} // reset input khi reset form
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
          key={`thumb-${form.title}`}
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

        {/* BUTTON */}
        <button
          className={`primary-button mt-2 flex justify-center items-center gap-2 transition-all ${
            isLoading ? "opacity-70 cursor-not-allowed" : ""
          }`}
          disabled={isLoading}
        >
          {isLoading && (
            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
          )}
          {isLoading ? "ĐANG TẠO..." : "XÁC NHẬN"}
        </button>
      </form>
    </Modal>
  );
}
