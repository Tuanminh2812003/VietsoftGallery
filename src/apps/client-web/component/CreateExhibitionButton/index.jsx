import React, { useState } from "react";
import CreateExhibitionInfoModal from "../CreateExhibitionInfoModal"; 

export default function CreateExhibitionButton({ onSuccess }) {
  const [mode, setMode] = useState("blank"); // 'blank' | 'template'
  const [isVisible, setIsVisible] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState(null);

  const openModal = (template = null) => {
    setSelectedTemplate(template);
    setMode(template ? "template" : "blank");
    setIsVisible(true);
  };

  const closeModal = () => {
    setIsVisible(false);
    setSelectedTemplate(null);
    setMode("blank");
  };

  return (
    <div className="CreateExhibitionPanel">
      <button
        className="px-4 py-2 rounded text-white bg-[#9E312C] hover:opacity-90"
        onClick={() => openModal(null)}
      >
        + Tạo phòng trống
      </button>

      <CreateExhibitionInfoModal
        isVisible={isVisible}
        onClose={closeModal}
        template={selectedTemplate}
        mode={mode}
        onSuccess={onSuccess}
      />
    </div>
  );
}
