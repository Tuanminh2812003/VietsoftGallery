import { useNavigate } from "react-router-dom";
import "./exhibitionBox.scss";
import React, { useState } from "react";
import { deleteRoomTemplate } from "@/api/roomTemplateApi";

import CreateExhibitionInfoModal from "@/apps/client-web/component/CreateExhibitionInfoModal";
import EditRoomTemplateInfoModal from "@/apps/client-web/component/EditRoomTemplateInfoModal";

function ExhibitionBox({ exhibitions, mode }) {
  const navigate = useNavigate();

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createFromTemplate, setCreateFromTemplate] = useState(null);

  const [showEditModal, setShowEditModal] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState(null);

  const openCreate = (template) => {
    setCreateFromTemplate(template);
    setShowCreateModal(true);
  };

  const closeCreate = () => {
    setShowCreateModal(false);
    setCreateFromTemplate(null);
  };

  const openEdit = (template) => {
    setEditingTemplate(template);
    setShowEditModal(true);
  };

  const closeEdit = () => {
    setShowEditModal(false);
    setEditingTemplate(null);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Bạn có chắc chắn muốn xóa template này?")) return;

    try {
      await deleteRoomTemplate(id);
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
            <div className="text-center text-gray-500">Chưa có template nào.</div>
          ) : (
            <div className="grid grid-cols-4 gap-6">
              {exhibitions?.map((tpl) => (
                <div key={tpl.id} className="exhibitionBox">
                  <div className="exhibitionBox__back">
                    <div className="exhibitionBox__back__inner"></div>
                  </div>

                  <div
                    className="exhibitionBox__image"
                    onClick={() => navigate(`/template-edit/${tpl.slug}`)}
                    style={{
                      cursor: "pointer",
                      backgroundImage: `url(${tpl.thumbnail_url || tpl.cover_image_url || "/images/default.jpg"})`,
                    }}
                  ></div>

                  <div className="exhibitionBox__text">
                    <div className="exhibitionBox__text__title">
                      {tpl.name || "Không có tiêu đề"}
                    </div>
                    <div className="exhibitionBox__text__author">Phòng mẫu</div>
                  </div>

                  <div className="exhibitionBox__button1" onClick={() => openEdit(tpl)}>
                    Sửa Phòng
                  </div>

                  <div className="exhibitionBox__button2" onClick={() => handleDelete(tpl.id)}>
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
            <div className="text-center text-gray-500">Chưa có template nào.</div>
          ) : (
            <div className="grid grid-cols-4 gap-6">
              {exhibitions?.map((tpl) => (
                <div key={tpl.id} className="exhibitionBox">
                  <div className="exhibitionBox__back">
                    <div className="exhibitionBox__back__inner"></div>
                  </div>

                  <div
                    className="exhibitionBox__image"
                    style={{
                      backgroundImage: `url(${tpl.thumbnail_url || tpl.cover_image_url || "/images/default.jpg"})`,
                    }}
                  ></div>

                  <div className="exhibitionBox__text">
                    <div className="exhibitionBox__text__title">
                      {tpl.name || "Không có tiêu đề"}
                    </div>
                    <div className="exhibitionBox__text__author">Phòng mẫu</div>
                  </div>

                  <div className="exhibitionBox__button1" onClick={() => navigate(`/template/${tpl.slug}`)}>
                    Xem trước
                  </div>

                  <div className="exhibitionBox__button2" onClick={() => openCreate(tpl)}>
                    Tạo từ mẫu
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <CreateExhibitionInfoModal
        isVisible={showCreateModal}
        onClose={closeCreate}
        template={createFromTemplate}
        mode="template"
        onSuccess={() => window.location.reload()}
      />

      {/* Modal EDIT template info */}
      <EditRoomTemplateInfoModal
        isVisible={showEditModal}
        onClose={closeEdit}
        template={editingTemplate}
        onSuccess={() => window.location.reload()}
        goToTemplateEditAfterSave={false}
      />
    </>
  );
}

export default ExhibitionBox;
