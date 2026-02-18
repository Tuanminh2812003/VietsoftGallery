import React, { useEffect, useState } from "react";
import { getExhibitionByUserId, getAllExhibitions } from "../../../../api/exhibitionApi";
import { useNavigate } from "react-router-dom";

export default function MyExhibitions() {
  const [exhibitions, setExhibitions] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  // Lấy danh sách exhibition của user
  useEffect(() => {
    const fetchData = async () => {
      try {
        const data = await getAllExhibitions();
        setExhibitions(data);

      } catch (err) {
        console.error("Lỗi khi tải danh sách exhibition:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) return <div className="p-6 text-center">Đang tải danh sách...</div>;

  return (
    <div className="container mx-auto p-6">
      <h2 className="text-2xl font-semibold mb-6">🎨 Danh sách Exhibition của bạn</h2>

      {exhibitions.length === 0 ? (
        <div className="text-gray-500">Chưa có exhibition nào.</div>
      ) : (
        <div className="grid grid-cols-3 gap-6">
          {exhibitions.map((ex) => (
            <div
              key={ex.id}
              className="border rounded-xl bg-white shadow hover:shadow-lg transition p-4 flex flex-col"
            >
              <img
                src={ex.thumbnail_url || ex.thumbnail || ex.cover_image_url || "/placeholder.jpg"}
                alt={ex.title}
                className="w-full h-40 object-cover rounded-md mb-3"
              />
              <div className="font-semibold text-lg line-clamp-1">{ex.title}</div>
              <div className="text-gray-600 text-sm line-clamp-2">{ex.description}</div>
              <div className="mt-2 text-sm text-gray-500">
                <span className="font-medium text-blue-600">{ex.status}</span> |{" "}
                {ex.category || "Không có danh mục"}
              </div>

              <div className="mt-auto flex justify-between items-center pt-3 border-t border-gray-200">
                <button
                  onClick={() => navigate(`/exhibition-edit/${ex.slug}`)}
                  className="px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700 transition"
                >
                  Chỉnh sửa phòng
                </button>
                <a
                  href={`/exhibition/${ex.slug}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sm text-blue-500 hover:underline"
                >
                  Xem công khai →
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
