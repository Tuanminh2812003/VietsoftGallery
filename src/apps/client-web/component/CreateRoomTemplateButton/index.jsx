import React, { useState } from "react";
import CreateRoomTemplateInfoModal from "../CreateRoomTemplateInfoModal";

export default function CreateRoomTemplateButton({ onSuccess }) {
  const [isVisible, setIsVisible] = useState(false);

  const openPopup = () => setIsVisible(true);
  const closePopup = () => setIsVisible(false);

  return (
    <div className="CreateRoomTemplatePopup p-6">
      <button
        className="bg-blue-600 text-white px-5 py-2 rounded-md hover:bg-blue-700 transition"
        onClick={openPopup}
      >
        + Tạo Room Template mới
      </button>

      <CreateRoomTemplateInfoModal
        isVisible={isVisible}
        onClose={closePopup}
        onSuccess={onSuccess}
      />
    </div>
  );
}
