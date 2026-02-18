import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./exhibitionBox.scss";
import { deleteExhibition } from "@/api/exhibitionApi";
import EditExhibitionInfoModal from "@/apps/client-web/component/EditExhibitionInfoModal"; 

function ExhibitionBox({ exhibitions, mode }) {
  const navigate = useNavigate();

  const [showEditPopup, setShowEditPopup] = useState(false);
  const [editingExhibition, setEditingExhibition] = useState(null);

  const openEditPopup = (exhibition) => {
    setEditingExhibition(exhibition);
    setShowEditPopup(true);
    };

  const closeEditPopup = () => {
    setShowEditPopup(false);
    setEditingExhibition(null);
    };

  const handleDelete = async (id) => {
    if (!window.confirm("Bạn có chắc chắn muốn xóa triển lãm này?")) return;

    try {
      await deleteExhibition(id);
      alert("Đã xóa thành công!");
      window.location.reload();
    } catch (err) {
      console.error(err);
      alert("Xóa thất bại!");
    }
  };

  return (
    <>
      {mode === "profile" ? (
        <div className="container_base my-8 pb-8">
          {exhibitions?.length === 0 ? (
            <div className="text-center text-gray-500">Chưa có triển lãm nào.</div>
          ) : (
            <div className="grid grid-cols-4 gap-6">
              {exhibitions?.map((exhibition) => (
                <div key={exhibition.id} className="exhibitionBox">
                  <div className="exhibitionBox__back">
                    <div className="exhibitionBox__back__inner"></div>
                  </div>

                  <div
                    className="exhibitionBox__image"
                    style={{
                      backgroundImage: `url(${
                        exhibition.thumbnail_url ||
                        exhibition.cover_image_url ||
                        "/images/default.jpg"
                      })`,
                    }}
                  ></div>

                  <div className="exhibitionBox__text">
                    <div className="exhibitionBox__text__title">
                      {exhibition.title || "Không có tiêu đề"}
                    </div>
                    <div className="exhibitionBox__text__author">
                      {exhibition.author || exhibition.username || "Không có tác giả"}
                    </div>
                  </div>

                  <div
                    className="exhibitionBox__button1"
                    onClick={() => openEditPopup(exhibition)}
                  >
                    Sửa Phòng
                  </div>

                  <div
                    className="exhibitionBox__button2"
                    onClick={() => handleDelete(exhibition.id)}
                  >
                    Xóa Phòng
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="container_base my-8 pb-8">
          {exhibitions?.length === 0 ? (
            <div className="text-center text-gray-500">Chưa có triển lãm nào.</div>
          ) : (
            <div className="grid grid-cols-4 gap-6">
              {exhibitions?.map((exhibition) => (
                <div key={exhibition.id} className="exhibitionBox">
                  <div className="exhibitionBox__back">
                    <div className="exhibitionBox__back__inner"></div>
                  </div>

                  <div
                    className="exhibitionBox__image"
                    style={{
                      backgroundImage: `url(${
                        exhibition.thumbnail_url ||
                        exhibition.cover_image_url ||
                        "/images/default.jpg"
                      })`,
                    }}
                  ></div>

                  <div className="exhibitionBox__text">
                    <div className="exhibitionBox__text__title">
                      {exhibition.title || "Không có tiêu đề"}
                    </div>
                    <div className="exhibitionBox__text__author">
                      {exhibition.author || exhibition.username || "Không có tác giả"}
                    </div>
                  </div>

                  <div
                    className="exhibitionBox__button"
                    onClick={() => navigate(`/exhibition/${exhibition.slug}`)}
                  >
                    Xem
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <EditExhibitionInfoModal
        isVisible={showEditPopup}
        onClose={closeEditPopup}
        exhibition={editingExhibition}
        onSuccess={() => window.location.reload()}
        />
    </>
  );
}

export default ExhibitionBox;
