import React, { useEffect, useState } from "react";
import { getAllRoomTemplates } from "../../../../api/roomTemplateApi";
import { createExhibition } from "../../../../api/exhibitionApi";
import { Link } from "react-router-dom";

export default function TemplateList() {
    const [templates, setTemplates] = useState([]);
    const [showPopup, setShowPopup] = useState(false);
    const [selectedTemplate, setSelectedTemplate] = useState(null);
    const [form, setForm] = useState({
        title: "",
        description: "",
        status: "draft",
        category: "",
        tags: "",
        cover_image: null,
        thumbnail: null,
    });
    const [loading, setLoading] = useState(false);

    // Load template list
    useEffect(() => {
        const fetchTemplates = async () => {
        try {
            const data = await getAllRoomTemplates();
            setTemplates(data);
        } catch (err) {
            console.error("Error fetching templates:", err);
        }
        };
        fetchTemplates();
    }, []);

    const closePopup = () => {
        setShowPopup(false);
        setSelectedTemplate(null);
        setForm({
        title: "",
        description: "",
        status: "draft",
        category: "",
        tags: "",
        cover_image: null,
        thumbnail: null,
        });
    };

    const handleFormChange = (e) => {
        const { name, value, files } = e.target;
        setForm((prev) => ({
        ...prev,
        [name]: files ? files[0] : value,
        }));
    };

    const handleSubmit = async () => {
        if (!selectedTemplate) return;
        setLoading(true);
        try {
        const payload = {
            title: form.title || null,
            description: form.description || selectedTemplate.description || "",
            status: form.status,
            category: form.category || selectedTemplate.category || "",
            tags: form.tags
            ? form.tags.split(",").map((t) => t.trim())
            : selectedTemplate.tags || [],
            room_template_id: selectedTemplate.id,
            cover_image: form.cover_image || null,
            thumbnail: form.thumbnail || selectedTemplate.thumbnail_url,
            environment_config: selectedTemplate.wall_config,
        };

        const res = await createExhibition(payload);
        alert("Tạo exhibition thành công!");
        closePopup();
        } catch (err) {
        alert("Tạo exhibition thất bại: " + err.message);
        } finally {
        setLoading(false);
        }
    };

    // Khi bấm “Tạo Exhibition từ Template”
    const openPopup = (template) => {
        setSelectedTemplate(template);
        setShowPopup(true);
    };

    return (
        <div className="TemplateList">
        <h2 className="text-2xl font-semibold mb-4">Tạo triển lãm</h2>

        {/* Danh sách templates */}
        <div className="grid grid-cols-3 gap-6">
            {templates?.map((tpl) => (
            <div
                key={tpl.id}
                className="border rounded-xl shadow p-3 bg-white flex flex-col"
            >
                <img
                    src={tpl.thumbnail_url}
                    alt={tpl.name}
                    className="w-full h-40 object-cover rounded-md mb-2"
                />
                <div className="font-semibold text-lg">{tpl.name}</div>
                <div className="text-gray-600 text-sm">{tpl.description}</div>
                <div className="mt-2 text-sm text-gray-500">
                    {tpl.category} | {tpl.price || "Free"}
                </div>
                <Link to={`/template/${tpl.slug}`}
                    className="mt-auto bg-green-600 text-white py-1.5 rounded-md hover:bg-blue-700 transition"
                    >
                    Xem Template
                </Link>
                <Link to={`/template-edit/${tpl.slug}`}
                    className="mt-auto bg-red-600 text-white py-1.5 rounded-md hover:bg-blue-700 transition"
                    >
                   Sửa Template
                </Link>
                 <button
                    className="mt-auto bg-blue-600 text-white py-1.5 rounded-md hover:bg-blue-700 transition"
                    onClick={() => openPopup(tpl)}
                    >
                    Tạo Exhibition từ Template
                </button>
            </div>
            ))}
        </div>

        {/* Popup nhập thông tin Exhibition */}
        {showPopup && (
            <div className="fixed inset-0 bg-black bg-opacity-40 flex justify-center items-center z-50">
            <div className="bg-white rounded-xl p-6 w-[500px] shadow-lg relative">
                <h3 className="text-xl font-semibold mb-3">
                Tạo Exhibition từ: {selectedTemplate?.name}
                </h3>

                <div className="space-y-3">
                <input
                    name="title"
                    placeholder="Tiêu đề (tùy chọn)"
                    className="border p-2 w-full rounded"
                    value={form.title}
                    onChange={handleFormChange}
                />
                <textarea
                    name="description"
                    placeholder="Mô tả"
                    rows="3"
                    className="border p-2 w-full rounded"
                    value={form.description}
                    onChange={handleFormChange}
                />
                <input
                    name="category"
                    placeholder="Danh mục"
                    className="border p-2 w-full rounded"
                    value={form.category}
                    onChange={handleFormChange}
                />
                <input
                    name="tags"
                    placeholder="Tags (ngăn cách bằng dấu phẩy)"
                    className="border p-2 w-full rounded"
                    value={form.tags}
                    onChange={handleFormChange}
                />
                <select
                    name="status"
                    className="border p-2 w-full rounded"
                    value={form.status}
                    onChange={handleFormChange}
                >
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                </select>
                <div className="flex gap-2">
                    <label className="text-sm">Ảnh bìa:</label>
                    <input type="file" name="cover_image" onChange={handleFormChange}/>
                </div>
                <div className="flex gap-2">
                    <label className="text-sm">Thumbnail:</label>
                    <input type="file" name="thumbnail" onChange={handleFormChange} />
                </div>
                </div>

                <div className="mt-5 flex justify-end gap-3">
                <button
                    className="px-4 py-2 bg-gray-300 rounded hover:bg-gray-400"
                    onClick={closePopup}
                >
                    Hủy
                </button>
                <button
                    disabled={loading}
                    className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                    onClick={handleSubmit}
                >
                    {loading ? "Đang tạo..." : "Xác nhận"}
                </button>
                </div>
            </div>
            </div>
        )}
        </div>
    );
}
