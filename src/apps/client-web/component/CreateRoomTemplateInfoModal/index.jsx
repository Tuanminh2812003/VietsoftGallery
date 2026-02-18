import { useMemo, useState } from "react";
import Modal from "../Modal";
import { createRoomTemplate } from "../../../../api/roomTemplateApi";

export default function CreateRoomTemplateInfoModal({
  isVisible,
  onClose,
  onSuccess,
}) {
  const api = {
    success: ({ message, description }) => alert(`${message}\n${description || ""}`),
    error: ({ message, description }) => alert(`${message}\n${description || ""}`),
  };

  const [isLoading, setIsLoading] = useState(false);
  const [thumbnailPreview, setThumbnailPreview] = useState("");

  const emptyForm = useMemo(
    () => ({
      name: "",
      room_type: "default",
      description: "",
      category: "",
      tags: "",
      price: 0,
      is_free: true,
      is_official: false,
      status: "draft",
      thumbnail: null, // File | string | null
    }),
    []
  );

  const [form, setForm] = useState(emptyForm);

  const handleClose = () => {
    setIsLoading(false);
    setThumbnailPreview("");
    setForm(emptyForm);
    onClose?.();
  };

  const handleChange = (e) => {
    const { name, value, type, checked, files } = e.target;

    setForm((prev) => {
      const next = { ...prev };

      if (type === "checkbox") {
        next[name] = checked;

        if (name === "is_free") {
          next.price = checked ? 0 : prev.price;
        }
        return next;
      }

      if (files && files[0]) {
        const file = files[0];
        next[name] = file;

        if (name === "thumbnail") {
          setThumbnailPreview(URL.createObjectURL(file));
        }
        return next;
      }

      if (name === "price") {
        const num = Number(value);
        next.price = Number.isFinite(num) ? num : 0;
        next.is_free = next.price === 0;
        return next;
      }

      next[name] = value;
      return next;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isLoading) return;

    setIsLoading(true);
    try {
      const payload = {
        name: form.name || null,
        room_type: form.room_type,
        description: form.description || "",
        category: form.category || "",
        tags: form.tags ? form.tags.split(",").map((t) => t.trim()).filter(Boolean) : [],
        dimensions: { x: 0, y: 0, z: 0 },
        price: form.price || 0,
        is_free: !!form.is_free,
        is_official: !!form.is_official,
        status: form.status,
        thumbnail: form.thumbnail || null,
      };

      await createRoomTemplate(payload);

      api.success({ message: "Thành công", description: "Đã tạo Room Template." });
      onSuccess?.();
      handleClose();
    } catch (err) {
      console.error(err);
      api.error({
        message: "Lỗi",
        description: err?.message || "Tạo Room Template thất bại.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal isVisible={isVisible} onClose={handleClose}>
      <div className="text-2xl font-semibold text-[#2e2e2e] w-full mb-4">
        TẠO ROOM TEMPLATE
      </div>

      <form className="flex flex-col w-full mt-4" onSubmit={handleSubmit}>
        <label className="mb-2">Tên Template</label>
        <input
          name="name"
          disabled={isLoading}
          className="bg-gray-200 p-3 mb-4 text-[16px] outline-none w-full"
          value={form.name}
          onChange={handleChange}
          placeholder="Tên template (tùy chọn)"
        />

        <label className="mb-2">Mô tả</label>
        <textarea
          name="description"
          disabled={isLoading}
          className="bg-gray-200 p-3 mb-4 text-[16px] outline-none w-full min-h-[100px]"
          value={form.description}
          onChange={handleChange}
          placeholder="Mô tả"
        />

        <label className="mb-2">Thể loại phòng</label>
        <select
          name="room_type"
          disabled={isLoading}
          value={form.room_type}
          onChange={handleChange}
          className="bg-gray-200 p-3 mb-4 text-[16px] outline-none w-full"
        >
          <option value="default">Mặc định</option>
          <option value="gallery">Phòng trưng bày (Gallery)</option>
          <option value="hall">Phòng hội trường (Hall)</option>
          <option value="museum">Phòng bảo tàng (Museum)</option>
          <option value="custom">Phòng tùy chỉnh (Custom)</option>
        </select>

        <label className="mb-2">Danh mục</label>
        <input
          name="category"
          disabled={isLoading}
          className="bg-gray-200 p-3 mb-4 text-[16px] outline-none w-full"
          value={form.category}
          onChange={handleChange}
          placeholder="Danh mục"
        />

        <label className="mb-2">Gắn thẻ</label>
        <input
          name="tags"
          disabled={isLoading}
          className="bg-gray-200 p-3 mb-4 text-[16px] outline-none w-full"
          value={form.tags}
          onChange={handleChange}
          placeholder="Tags (ngăn cách bằng dấu phẩy)"
        />

        <label className="mb-2">Giá</label>
        <input
          type="number"
          name="price"
          disabled={isLoading || form.is_free}
          className="bg-gray-200 p-3 mb-4 text-[16px] outline-none w-full"
          value={form.price}
          onChange={handleChange}
        />

        <div className="flex gap-6 mb-4">
          <label className="flex items-center gap-2 text-[16px]">
            <input
              type="checkbox"
              name="is_free"
              checked={form.is_free}
              onChange={handleChange}
              disabled={isLoading}
            />
            <span>Miễn phí</span>
          </label>

          <label className="flex items-center gap-2 text-[16px]">
            <input
              type="checkbox"
              name="is_official"
              checked={form.is_official}
              onChange={handleChange}
              disabled={isLoading}
            />
            <span>Chính thức</span>
          </label>
        </div>

        <label className="mb-2">Trạng thái</label>
        <select
          name="status"
          disabled={isLoading}
          value={form.status}
          onChange={handleChange}
          className="bg-gray-200 p-3 mb-4 text-[16px] outline-none w-full"
        >
          <option value="draft">Draft</option>
          <option value="published">Published</option>
        </select>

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
          name="thumbnail"
          disabled={isLoading}
          onChange={handleChange}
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
          {isLoading ? "ĐANG TẠO..." : "XÁC NHẬN"}
        </button>
      </form>
    </Modal>
  );
}
