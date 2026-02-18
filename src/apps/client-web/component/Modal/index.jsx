import React, { useEffect } from "react";
import { createPortal } from "react-dom";
import "./Modal.scss";
import { X } from "lucide-react";

const Modal = ({ isVisible, onClose, children }) => {
  useEffect(() => {
    if (!isVisible) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isVisible]);

  if (!isVisible) return null;

  return createPortal(
    <>
      <div className="backModal" onMouseDown={onClose} />

      <div className="innerModal" onMouseDown={(e) => e.stopPropagation()}>
        <div className="innerModal--buttonClose" onClick={onClose}>
          <X />
        </div>
        <div className="innerModal--content">{children}</div>
      </div>
    </>,
    document.body
  );
};

export default Modal;
