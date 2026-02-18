import React, { useState, useEffect, useRef, useCallback } from "react";
import "./ObjectPopup.css";

// Reusable ColorInput component with command system support
const ColorInput = ({ value, onChange, onChangeCommand }) => {
  const [internalValue, setInternalValue] = useState(value);
  const dragStartValue = useRef(value);
  const currentValue = useRef(value);
  const commitTimeoutRef = useRef(null);
  const hasCommittedRef = useRef(false);

  useEffect(() => {
    setInternalValue(value);
    currentValue.current = value;
  }, [value]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (commitTimeoutRef.current) {
        clearTimeout(commitTimeoutRef.current);
      }
    };
  }, []);

  const commitCommand = () => {
    if (!hasCommittedRef.current && currentValue.current !== dragStartValue.current) {
      onChangeCommand?.(dragStartValue.current, currentValue.current);
      hasCommittedRef.current = true;
      dragStartValue.current = currentValue.current;
    }
  };

  const handleInput = (e) => {
    const newColor = e.target.value;
    setInternalValue(newColor);
    currentValue.current = newColor;

    if (commitTimeoutRef.current) {
      clearTimeout(commitTimeoutRef.current);
    }
    hasCommittedRef.current = false;

    // Preview the change immediately
    onChange?.(newColor);

    // Debounce: commit after 150ms of no input
    commitTimeoutRef.current = setTimeout(() => {
      commitCommand();
    }, 150);
  };

  const handleFocus = () => {
    dragStartValue.current = internalValue;
    currentValue.current = internalValue;
    hasCommittedRef.current = false;
  };

  const handleBlur = () => {
    if (commitTimeoutRef.current) {
      clearTimeout(commitTimeoutRef.current);
    }
    commitCommand();
  };

  return (
    <input
      type="color"
      value={internalValue}
      onFocus={handleFocus}
      onInput={handleInput}
      onBlur={handleBlur}
      style={{
        width: "50px",
        height: "30px",
        border: "1px solid #ccc",
        borderRadius: "4px",
        cursor: "pointer",
        padding: 0,
      }}
    />
  );
};

// Reusable SliderInput component with command system support
const SliderInput = ({ label, value, onChange, onChangeCommand, min = 0, max = 1, step = 0.01 }) => {
  const [internalValue, setInternalValue] = useState(value);
  const dragStartValue = useRef(value);
  const currentValue = useRef(value);
  const isDragging = useRef(false);

  useEffect(() => {
    setInternalValue(value);
    currentValue.current = value;
  }, [value]);

  const handleMouseDown = () => {
    isDragging.current = true;
    dragStartValue.current = internalValue;
  };

  const handleChange = (e) => {
    const newVal = parseFloat(e.target.value);
    setInternalValue(newVal);
    currentValue.current = newVal;
    
    // Preview the change immediately
    onChange?.(newVal);
  };

  const handleMouseUp = () => {
    if (isDragging.current) {
      isDragging.current = false;
      // Create ONE command when drag ends - only if value actually changed
      if (currentValue.current !== dragStartValue.current) {
        onChangeCommand?.(dragStartValue.current, currentValue.current);
      }
    }
  };

  // Also commit on blur in case mouseup happens outside the slider
  const handleBlur = () => {
    if (isDragging.current) {
      isDragging.current = false;
      if (currentValue.current !== dragStartValue.current) {
        onChangeCommand?.(dragStartValue.current, currentValue.current);
      }
    }
  };

  return (
    <div>
      <label style={{ display: "block", marginBottom: "5px" }}>
        {label}: {internalValue.toFixed(2)}
      </label>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={internalValue}
        onMouseDown={handleMouseDown}
        onTouchStart={handleMouseDown}
        onChange={handleChange}
        onMouseUp={handleMouseUp}
        onTouchEnd={handleMouseUp}
        onBlur={handleBlur}
      />
    </div>
  );
};

const ObjectPopup = (props) => {
  const {
    visible,
    mousePosition,
    objects,
    selectedId,
    setSelectedId,
    onClose,
    setGizmoMode,
    onDelete,
    wallTextureList,
    pagination,
    setPage,
    page,
    pageSize,
    loadMediaPage,
    mediaCacheRef,
    cacheVersion,
  } = props;

  const [showColorPicker, setShowColorPicker] = useState(false);
  const [currentColor, setCurrentColor] = useState("#ffffff");
  const [showCanvasColorPicker, setShowCanvasColorPicker] = useState(false);
  const [currentCanvasColor, setCurrentCanvasColor] = useState("#ffffff");
  const [showTexturePicker, setShowTexturePicker] = useState(false);
  const [textureCenter, setTextureCenter] = useState(null);
  const [showFramePicker, setShowFramePicker] = useState(false);
  const [frameCenter, setFrameCenter] = useState(null);
  const [showImagePicker, setShowImagePicker] = useState(false);
  const [activeSlider, setActiveSlider] = useState(null);
  const [sliderValue, setSliderValue] = useState(1);
  const [showAddSubmenu, setShowAddSubmenu] = useState(false);
  const [addMenuCenter, setAddMenuCenter] = useState(null);
  const [showAudioPicker, setShowAudioPicker] = useState(false);
  const [audioUrl, setAudioUrl] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [debounced, setDebounced] = useState("");
  const [searchPage, setSearchPage] = useState(1);
  const [showMetadataEditor, setShowMetadataEditor] = useState(false);
  const [metadataForm, setMetadataForm] = useState({
    title: "",
    alt: "",
    description: {},
    showImageDescription: true
  });

  // Extract soundController from props  
  const soundController = props.soundController;

  const startAngle = -90;
  const selectedObject = objects.find((obj) => obj.id === selectedId);

  // ===== SEARCH + CACHE RESULT (FE search) =====
useEffect(() => {
  const t = setTimeout(() => setDebounced(searchText.trim().toLowerCase()), 250);
  return () => clearTimeout(t);
}, [searchText]);

useEffect(() => {
  setSearchPage(1);
}, [debounced]);

const cachedAll = React.useMemo(() => {
  void cacheVersion; // để memo chạy lại khi cache cập nhật
  const map = mediaCacheRef?.current;
  if (!map) return [];
  return Array.from(map.values()).flat();
}, [mediaCacheRef, cacheVersion]);

const isSearching = !!debounced;

const searchResults = React.useMemo(() => {
  if (!isSearching) return [];
  return cachedAll.filter((media) => {
    const name =
      media.metadata?.tieu_de ||
      media.title ||
      media.original_filename ||
      "";
    return name.toLowerCase().includes(debounced);
  });
}, [isSearching, cachedAll, debounced]);

const totalSearchPages = React.useMemo(() => {
  if (!isSearching) return 0;
  return Math.max(1, Math.ceil(searchResults.length / pageSize));
}, [isSearching, searchResults.length, pageSize]);

const visibleImages = React.useMemo(() => {
  if (!isSearching) return props.images || [];

  // search => paginate trên cache
  const start = (searchPage - 1) * pageSize;
  return searchResults.slice(start, start + pageSize);
}, [isSearching, props.images, searchResults, searchPage, pageSize]);

const imagesToRender = visibleImages;

  // Initialize audio URL when audio picker opens
  useEffect(() => {
    if (showAudioPicker && selectedObject) {
      let existingMarker;
      if (selectedObject.type === "tourmarker") {
        existingMarker = props.tourMarkers?.find(marker => marker.id === selectedId);
      } else {
        existingMarker = props.tourMarkers?.find(marker => marker.imageId === selectedId);
      }
      
      if (existingMarker?.audio) {
        setAudioUrl(existingMarker.audio);
      } else {
        setAudioUrl(null);
      }
    }
  }, [showAudioPicker, selectedObject, props.tourMarkers, selectedId]);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(searchText.trim().toLowerCase()), 250);
    return () => clearTimeout(t);
  }, [searchText]);

  useEffect(() => {
    setSearchPage(1);
  }, [debounced]);

  useEffect(() => {
    if (!debounced) return;
    const total = pagination?.total_pages;
    if (!total) return;

    let cancelled = false;

    const run = async () => {
      const concurrency = 3;          // mỗi lượt gọi 3 trang
      const start = 1;      
      const end = total;

      // tạo list page chưa có cache
      const need = [];
      for (let p = start; p <= end; p++) {
        if (!mediaCacheRef?.current?.has(p)) need.push(p);
      }

      for (let i = 0; i < need.length; i += concurrency) {
        if (cancelled) return;
        const batch = need.slice(i, i + concurrency);
        await Promise.all(batch.map(p => loadMediaPage?.(p).catch(() => null)));
      }
    };

    run();
    return () => { cancelled = true; };
  }, [debounced, pagination?.total_pages, loadMediaPage, mediaCacheRef]);

  useEffect(() => {
    if (selectedId) {
      // Recalculate selectedObject from current objects array to ensure fresh data
      const currentSelectedObject = objects.find((obj) => obj.id === selectedId);
      if (currentSelectedObject?.color) {
        setCurrentColor(currentSelectedObject.color);
      }
      // Sync canvas color for images
      if (currentSelectedObject?.type === 'image') {
        const canvasColor = currentSelectedObject?.canvasColor || '#ffffff';
        setCurrentCanvasColor(canvasColor);
      }
    }
  }, [selectedId, objects]);



  // Cleanup audio when popup closes or component unmounts
  useEffect(() => {
    return () => {
      if (soundController && selectedId) {
        const audioId = `object_audio_${selectedId}`;
        soundController.stopAudio?.(audioId);
      }
      setIsPlaying(false);
    };
  }, [selectedId, soundController]);

  // Stop audio when popup becomes invisible
  useEffect(() => {
    if (!visible && isPlaying && soundController && selectedId) {
      const audioId = `object_audio_${selectedId}`;
      soundController.stopAudio?.(audioId);
      setIsPlaying(false);
    }
  }, [visible, isPlaying, soundController, selectedId]);

  const handleColorPickerClose = () => {
    setShowColorPicker(false);
  };

  const getAttributesByType = (type, src) => {
    switch (type) {
      case "wall":
        return ["Vị Trí", "Xoay", "Kích Thước", "Màu Sắc", "Kết Cấu", "Xóa"];

      case "image": {
        // Nếu là frame (ảnh khung PNG)
        if (src?.includes("imageFrame")) {
          return ["Vị Trí", "Xoay", "Chọn hình ảnh", "Xóa"];
        }
        // Nếu là ảnh bình thường
        return ["Vị Trí", "Xoay", "Kích Thước", "Màu Sắc", "Thêm", "Xóa"];
      }

      case "spotLight":
        return ["Vị Trí", "Xoay", "Độ Sáng", "Màu Sắc", "Góc", "Độ Mờ", "Xóa"];

      case "spawn":
        return ["Vị Trí", "Xoay"];

      case "tourmarker": {
        // Check if it's a camera marker or image marker
        const tourMarker = props.tourMarkers?.find(m => m.id === selectedId);
        if (tourMarker?.type === 'camera') {
          return ["Vị Trí", "Xoay", "Âm Thanh", "Xóa"];
        } else {
          // Image marker - position, audio and delete
          return ["Vị Trí", "Âm Thanh", "Xóa"];
        }
      }

      default:
        return [];
    }
  };

  const menuItems = selectedObject ? getAttributesByType(selectedObject.type, selectedObject.src || '') : [];

  if (!selectedId || !selectedObject) return null;

  return (
    <>
      {/* Overlay */}
      <div
        className="popup-overlay"
        onClick={() => {
          setGizmoMode("");
          onClose();
        }}
      ></div>

      {/* Popup chính */}
      <div
        className={`object-popup ${visible ? "show" : "hide"}`}
        style={{
          left: `${mousePosition.x - 25}px`,
          top: `${mousePosition.y - 20}px`,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="popup-circle-menu">
          {/* Menu chính */}
          {!showTexturePicker && !showFramePicker && !showAddSubmenu &&
            menuItems.map((item, index) => {
              const angle = startAngle + (360 / menuItems.length) * index;
              const radius = 100;
              const x = radius * Math.cos((angle * Math.PI) / 180);
              const y = radius * Math.sin((angle * Math.PI) / 180);

              return (
                <button
                  key={item}
                  className="circle-button"
                  style={{
                    transform: `translate(${x}px, ${y}px)`,
                    animationDelay: `${index * 50}ms`,
                    "--x": `${x}px`,
                    "--y": `${y}px`,
                  }}
                  title={item}
                  onClick={(e) => {
                    switch (item) {
                      case "Vị Trí":
                        setGizmoMode("translate");
                        onClose();
                        break;
                      case "Xoay":
                        setGizmoMode("rotate");
                        onClose();
                        break;
                      case "Kích Thước":
                        setGizmoMode("scale");
                        onClose();
                        break;
                      case "Màu Sắc":
                        setShowColorPicker(!showColorPicker);
                        break;
                      case "Kết Cấu": {
                        const rect = e.currentTarget.getBoundingClientRect();
                        const cx = rect.left + rect.width / 2;
                        const cy = rect.top + rect.height / 2;
                        setTextureCenter({ x: cx, y: cy });
                        setShowTexturePicker(true);
                        break;
                      }
                      case "Thêm": {
                        const rect = e.currentTarget.getBoundingClientRect();
                        const cx = rect.left + rect.width / 2;
                        const cy = rect.top + rect.height / 2;
                        setAddMenuCenter({ x: cx, y: cy });
                        setShowAddSubmenu(true);
                        break;
                      }
                      case "Độ Sáng":
                        setActiveSlider("intensity");
                        setSliderValue(selectedObject?.intensity ?? 1);
                        break;
                      case "Góc":
                        setActiveSlider("angle");
                        setSliderValue(selectedObject?.angle ?? 30);
                        break;
                      case "Độ Mờ":
                        setActiveSlider("penumbra");
                        setSliderValue(selectedObject?.penumbra ?? 0.5);
                        break;
                      case "Xóa":
                        onDelete();
                        onClose();
                        break;
                      case "Chọn hình ảnh":
                        setShowImagePicker(!showImagePicker);
                        break;
                      case "Âm Thanh":
                        setShowAudioPicker(true);
                        break;
                      default:
                        setSelectedId(null);
                        onClose();
                        break;
                    }
                  }}
                >
                  {item}
                </button>
              );
            })}
        </div>
      </div>

      {/* Menu con Texture */}
      {showTexturePicker &&
        textureCenter &&
        wallTextureList.map((texture, index) => {
          const angle = startAngle + (360 / wallTextureList.length) * index;
          const radius = 80;

          const x = textureCenter.x + radius * Math.cos((angle * Math.PI) / 180);
          const y = textureCenter.y + radius * Math.sin((angle * Math.PI) / 180);

          return (
            <button
              key={texture.id}
              className="circle-button"
              style={{
                position: "fixed",
                zIndex: 10001,
                left: `${x-25}px`,
                top: `${y-20}px`,
                transform: "translate(-50%, -50%)",
                animationDelay: `${index * 50}ms`,
              }}
              title={texture.title}
              onClick={() => {
                if (props.selectedId) {
                  props.onTextureChange?.(texture);
                }
                setShowTexturePicker(false);
                onClose();
              }}
            >
              {texture.title}
            </button>
          );
        })
      }

      {showAddSubmenu && addMenuCenter && (
        (() => {
          // Check if current image is already in tour
          const isImageInTour = props.tempTourIndices && props.tempTourIndices.has(selectedId) && props.tempTourIndices.get(selectedId) > -1;
          // Create submenu items array, excluding Tour if image is already in tour
          const submenuItems = ["Khung", "Thông Tin", "Đèn", "Âm Thanh"];
          if (!isImageInTour) {
            submenuItems.push("Tour");
          }
          
          return submenuItems.map((item, index) => {
            const angle = startAngle + (360 / submenuItems.length) * index;
            const radius = 80;
            const x = addMenuCenter.x + radius * Math.cos((angle * Math.PI) / 180);
            const y = addMenuCenter.y + radius * Math.sin((angle * Math.PI) / 180);

          return (
            <button
              key={item}
              className="circle-button"
              style={{
                position: "fixed",
                zIndex: 10001,
                left: `${x - 25}px`,
                top: `${y - 20}px`,
                transform: "translate(-50%, -50%)",
                animationDelay: `${index * 50}ms`,
              }}
              title={item}
              onClick={(e) => {
                switch (item) {
                  case "Khung":
                    const rect = e.currentTarget.getBoundingClientRect();
                    const cx = rect.left + rect.width / 2;
                    const cy = rect.top + rect.height / 2;
                    setFrameCenter({ x: cx, y: cy });
                    setShowFramePicker(true);
                    setShowAddSubmenu(false);
                    break;
                  case "Thông Tin":
                    // Initialize metadata form with current image values
                    if (selectedObject?.type === "image") {
                      setMetadataForm({
                        title: selectedObject.title || "",
                        alt: selectedObject.alt || "",
                        description: selectedObject.description || {},
                        showImageDescription: selectedObject.showImageDescription ?? true
                      });
                      setShowMetadataEditor(true);
                    }
                    setShowAddSubmenu(false);
                    break;
                  case "Đèn":
                    if (props.selectedId) {
                      // Gọi hàm Scene qua ref cha
                      props.handleCreateSpotLightForImage?.(props.selectedId);
                    }
                    setShowAddSubmenu(false);
                    onClose();
                    break;
                  case "Âm Thanh": {
                    setShowAddSubmenu(false);
                    setShowAudioPicker(true);
                    break;
                  }
                  case "Tour": {
                    // Add image to tour markers at the bottom of the list
                    if (selectedObject?.type === "image" && props.onUpdateTourMarkers && props.tourMarkers) {
                      // Check if image is already in tour
                      const existingMarkerIndex = props.tourMarkers.findIndex(
                        marker => marker.imageId === selectedId || marker.linkedImage === selectedId
                      );
                      
                      if (existingMarkerIndex === -1) {
                        // Create new tour marker for this image
                        const newMarker = {
                          id: `tourmarker-${selectedId}`,
                          imageId: selectedId,
                          linkedImage: selectedId,
                          type: "image",
                          index: props.tourMarkers.length, // Add to bottom
                          position: selectedObject.position || [0, 0, 0],
                          rotation: selectedObject.rotation || [0, 0, 0],
                        };
                        
                        // Add to tour markers
                        if (props.onAddAudioMarkerCommand) {
                          props.onAddAudioMarkerCommand(newMarker);
                        } else {
                          props.onUpdateTourMarkers([...props.tourMarkers, newMarker]);
                        }
                        
                        // Switch to tour tab in toolbox
                        if (props.onSwitchToTourTab) {
                          props.onSwitchToTourTab();
                        }
                      }
                    }
                    setShowAddSubmenu(false);
                    onClose();
                    break;
                  }
                  default:
                    setShowAddSubmenu(false);
                }
              }}
            >
              {item}
            </button>
          );
        });
        })()
      )}
      
      {showFramePicker && frameCenter &&
        props.frameList.map((frame, index) => {
          const angle = startAngle + (360 / props.frameList.length) * index;
          const radius = 80;
          const x = frameCenter.x + radius * Math.cos((angle * Math.PI) / 180);
          const y = frameCenter.y + radius * Math.sin((angle * Math.PI) / 180);

          return (
            <button
              key={frame.id}
              className="circle-button"
              style={{
                position: "fixed",
                zIndex: 10001,
                left: `${x-25}px`,
                top: `${y-20}px`,
                transform: "translate(-50%, -50%)",
                animationDelay: `${index * 50}ms`,
              }}
              title={frame.id}
              onClick={() => {
                props.onFrameChange?.(frame);
                setShowFramePicker(false);
                onClose();
              }}
            >
              {frame.id}
            </button>
          );
        })}

      {/* Color Picker */}
      {showColorPicker && (
        <>
          {/* Backdrop to detect clicks outside */}
          <div
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 9999,
            }}
            onClick={handleColorPickerClose}
          />
          <div
            style={{
              position: "fixed",
              left: `${mousePosition.x + 140}px`,
              top: `${mousePosition.y + 100}px`,
              transform: "translateX(-50%)",
              background: "#fff",
              padding: "12px",
              borderRadius: "8px",
              boxShadow: "0 2px 8px rgba(0,0,0,0.2)",
              zIndex: 10000,
              display: "flex",
              flexDirection: "column",
              gap: "10px",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Frame/Object Color */}
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <span style={{ fontSize: "12px", minWidth: "60px", color: "#333" }}>
                {selectedObject?.type === "image" ? "Màu khung:" : "Màu sắc:"}
              </span>
              <ColorInput
                value={currentColor}
                onChange={(color) => {
                  setCurrentColor(color);
                  props.onColorChange?.(color);
                }}
                onChangeCommand={(oldColor, newColor) => {
                  props.onColorChangeCommand?.(newColor, oldColor);
                }}
              />
            </div>
            {/* Canvas Color - only for images */}
            {selectedObject?.type === "image" && (
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <span style={{ fontSize: "12px", minWidth: "60px", color: "#333" }}>Màu nền:</span>
                <ColorInput
                  value={currentCanvasColor}
                  onChange={(color) => {
                    setCurrentCanvasColor(color);
                    props.onCanvasColorChange?.(color);
                  }}
                  onChangeCommand={(oldColor, newColor) => {
                    props.onCanvasColorChangeCommand?.(oldColor, newColor);
                  }}
                />
              </div>
            )}
          </div>
        </>
      )}
      {/* Image Picker (tab cuộn danh sách ảnh) */}
      {showImagePicker && (
        <div
          style={{
            position: "fixed",
            left: `${mousePosition.x + 45}px`,
            top: `${mousePosition.y + 50}px`,
            width: "320px",
            height: "300px",
            background: "rgba(255, 255, 255, 0.97)",
            borderRadius: "8px",
            boxShadow: "0 4px 10px rgba(0,0,0,0.25)",
            overflowY: "auto",
            padding: "10px",
            display: "flex",
            flexDirection: "column",
            gap: "8px",
            zIndex: 10001,
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <h4 style={{ margin: "0 0 8px 0", fontSize: "14px", fontWeight: "600" }}>
            Chọn một hình ảnh
          </h4>
          <input
              type="text"
              placeholder="Tìm kiếm ảnh..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              style={{
                padding: "6px 8px",
                border: "1px solid #ccc",
                borderRadius: "6px",
                marginBottom: "10px",
                fontSize: "12px",
              }}
            />
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(90px, 1fr))",
              gap: "8px",
            }}
          >
            {imagesToRender && imagesToRender.length > 0 ? (
              imagesToRender.map((media) => {
                const isVideo = /\.(mp4|webm|ogg|mov)$/i.test(media.file_url);
                return (
                  <div
                    key={media.id}
                    style={{
                      border: "2px solid transparent",
                      borderRadius: "6px",
                      cursor: "pointer",
                      overflow: "hidden",
                      background: "#f9f9f9",
                    }}
                    onClick={() => {
                      // Đổi ảnh hoặc video của frame đang chọn
                      if (props.selectedId) {
                        props.replaceImageOnFrame?.(props.selectedId, media);
                      }
                      setShowImagePicker(false);
                      onClose();
                    }}
                    onMouseEnter={(e) =>
                      (e.currentTarget.style.border = "2px solid #4cc9f0")
                    }
                    onMouseLeave={(e) =>
                      (e.currentTarget.style.border = "2px solid transparent")
                    }
                  >
                    {isVideo ? (
                      <video
                        src={media.file_url}
                        title={media.title || "video"}
                        muted
                        preload="metadata"
                        style={{
                          width: "100%",
                          height: "70px",
                          objectFit: "cover",
                          display: "block",
                          backgroundColor: "#000",
                        }}
                        onMouseEnter={(e) => e.currentTarget.play()}
                        onMouseLeave={(e) => {
                          e.currentTarget.pause();
                          e.currentTarget.currentTime = 0;
                        }}
                      />
                    ) : (
                      <img
                        src={media.thumbnail ? `${media.thumbnail}&width=200` : media.file_url}
                        alt={media.title || "image"}
                        style={{
                          width: "100%",
                          height: "100px",
                          objectFit: "contain",
                          display: "block",
                        }}
                      />
                    )}
                    <p
                      style={{
                        fontSize: "10px",
                        textAlign: "center",
                        color: "#333",
                        margin: "4px 0",
                      }}
                    >
                      {media.metadata.tieu_de || (isVideo ? "video" : "image")}
                    </p>
                  </div>
                );
              })
            ) : (
              <p style={{ color: "#666", fontSize: "12px" }}>Không có phương tiện nào</p>
            )}
          </div>
          {pagination && setPage && (
            <div style={{
              marginTop: "10px",
              display: "flex",
              justifyContent: "space-between",
              fontSize: "12px",
              alignItems: "center"
            }}>
               <button
                disabled={isSearching ? searchPage <= 1 : !pagination.has_prev}
                onClick={() => {
                  if (isSearching) setSearchPage(p => Math.max(1, p - 1));
                  else setPage(page - 1);
                }}
              >
                ◀ Trước
              </button>

              <span>
                {isSearching
                  ? `KQ ${searchPage} / ${totalSearchPages} (đã tải ${cachedAll.length} items)`
                  : `Trang ${pagination.page} / ${pagination.total_pages}`}
              </span>

              <button
                disabled={isSearching ? searchPage >= totalSearchPages : !pagination.has_next}
                onClick={() => {
                  if (isSearching) setSearchPage(p => Math.min(totalSearchPages, p + 1));
                  else setPage(page + 1);
                }}
              >
                Tiếp ▶
              </button>
            </div>
          )}
        </div>
      )}

      {/* Audio picker for images and tour markers */}
      {showAudioPicker && selectedObject && (selectedObject.type === "image" || selectedObject.type === "tourmarker") && (
        <div
          style={{
            position: "fixed",
            left: `${mousePosition.x + 170}px`,
            top: `${mousePosition.y + 100}px`,
            transform: "translateX(-50%)",
            background: "#fff",
            padding: "12px",
            borderRadius: "8px",
            boxShadow: "0 2px 8px rgba(0,0,0,0.2)",
            zIndex: 10000,
            width: "260px",
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <h4 style={{ margin: "0 0 8px", fontSize: "14px" }}>
            🎧 Âm thanh cho {selectedObject.type === "tourmarker" ? "điểm đánh dấu tour" : "hình ảnh"}
          </h4>

          {(() => {
            let existingMarker;
            if (selectedObject.type === "tourmarker") {
              existingMarker = props.tourMarkers?.find(marker => marker.id === selectedId);
            } else {
              existingMarker = props.tourMarkers?.find(marker => marker.imageId === selectedId);
            }

            const originalAudio = existingMarker?.audio || "";
            const currentValue = audioUrl ?? originalAudio;
            const hasChanged = currentValue !== originalAudio;

            return (
              <>
                {/* Dropdown audio selection */}
                <div style={{ marginBottom: "10px" }}>
                  <label style={{ display: "block", fontSize: "12px", marginBottom: "4px", color: "#444" }}>
                    Chọn tệp âm thanh:
                  </label>
                  <select
                    style={{
                      width: "100%",
                      padding: "5px",
                      fontSize: "12px",
                      border: "1px solid #ccc",
                      borderRadius: "4px",
                      marginBottom: "8px",
                    }}
                    value={currentValue}
                    onChange={(e) => setAudioUrl(e.target.value)}
                  >
                    <option value="">Không có</option>
                    {props.audios?.map((audio) => (
                      <option key={audio.id} value={audio.file_url}>
                        {audio.original_filename}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Play button if selected */}
                {currentValue && (
                  <div style={{ marginBottom: "10px" }}>
                    <button
                      style={{
                        padding: "5px 10px",
                        borderRadius: "6px",
                        border: "1px solid #ccc",
                        background: "#f3f3f3",
                        cursor: "pointer",
                      }}
                      onClick={async () => {
                        const audioId = `object_audio_${selectedId}`;
                        if (isPlaying) {
                          soundController?.stopAudio?.(audioId);
                          setIsPlaying(false);
                        } else {
                          try {
                            await soundController?.ensureInitialized?.();
                            await soundController?.playAudio(currentValue, {
                              id: audioId,
                              volume: 0.7,
                              onEnded: () => setIsPlaying(false),
                            });
                            setIsPlaying(true);
                          } catch (error) {
                            console.warn("Failed to play audio:", error);
                            setIsPlaying(false);
                          }
                        }
                      }}
                    >
                      {isPlaying ? "⏸ Tạm dừng" : "▶ Phát"}
                    </button>
                  </div>
                )}

                {/* Save button only if changed */}
                {hasChanged && (
                  <button
                    style={{
                      background: "#4cc9f0",
                      border: "none",
                      color: "#fff",
                      padding: "6px 10px",
                      borderRadius: "4px",
                      cursor: "pointer",
                      width: "100%",
                    }}
                    onClick={() => {
                      if (!selectedId) return;

                      if (existingMarker) {
                        // Update existing marker audio with command support
                        const oldMarker = { ...existingMarker };
                        const newMarker = { ...existingMarker, audio: currentValue || undefined };
                        
                        if (props.onAudioChangeCommand) {
                          props.onAudioChangeCommand(existingMarker.id, oldMarker, newMarker);
                        } else if (props.onUpdateTourMarkers) {
                          // Fallback to direct update
                          const updatedMarkers = props.tourMarkers.map((marker) =>
                            marker.id === existingMarker.id ? newMarker : marker
                          );
                          props.onUpdateTourMarkers(updatedMarkers);
                        }
                      } else if (selectedObject.type === "image" && currentValue) {
                        // Create new marker for image audio
                        const newMarker = {
                          id: `tourmarker-${selectedId}`,
                          imageId: selectedId,
                          type: "image",
                          audio: currentValue,
                          index: -1,
                        };
                        
                        if (props.onAddAudioMarkerCommand) {
                          props.onAddAudioMarkerCommand(newMarker);
                        } else if (props.onUpdateTourMarkers && props.tourMarkers) {
                          // Fallback to direct update
                          props.onUpdateTourMarkers([...props.tourMarkers, newMarker]);
                        }
                      }

                      setShowAudioPicker(false);
                      setAudioUrl(null);
                    }}
                  >
                    Lưu Âm Thanh
                  </button>
                )}

                <div style={{ textAlign: "right", marginTop: "10px" }}>
                  <button
                    style={{
                      border: "none",
                      background: "transparent",
                      color: "#999",
                      cursor: "pointer",
                    }}
                    onClick={() => {
                      setShowAudioPicker(false);
                      setAudioUrl(null);
                    }}
                  >
                    Đóng
                  </button>
                </div>
              </>
            );
          })()}
        </div>
      )}

      {/* Metadata Editor Panel */}
      {showMetadataEditor && selectedObject?.type === "image" && (
        <div
          style={{
            position: "fixed",
            left: "50%",
            top: "50%",
            transform: "translate(-50%, -50%)",
            background: "#fff",
            padding: "20px",
            borderRadius: "12px",
            boxShadow: "0 4px 20px rgba(0,0,0,0.3)",
            zIndex: 10002,
            width: "450px",
            maxHeight: "80vh",
            overflowY: "auto"
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <h3 style={{ margin: "0 0 16px 0", fontSize: "18px", fontWeight: "bold" }}>
            Chỉnh sửa thông tin ảnh
          </h3>
          
          {/* Title */}
          <div style={{ marginBottom: "12px" }}>
            <label style={{ display: "block", marginBottom: "4px", fontWeight: "500" }}>
              Tiêu đề
            </label>
            <input
              type="text"
              value={metadataForm.title}
              onChange={(e) => setMetadataForm(prev => ({ ...prev, title: e.target.value }))}
              style={{
                width: "100%",
                padding: "8px 12px",
                border: "1px solid #ccc",
                borderRadius: "6px",
                fontSize: "14px",
                boxSizing: "border-box"
              }}
              placeholder="Nhập tiêu đề..."
            />
          </div>
          
          {/* Author (alt) */}
          <div style={{ marginBottom: "12px" }}>
            <label style={{ display: "block", marginBottom: "4px", fontWeight: "500" }}>
              Tác giả
            </label>
            <input
              type="text"
              value={metadataForm.alt}
              onChange={(e) => setMetadataForm(prev => ({ ...prev, alt: e.target.value }))}
              style={{
                width: "100%",
                padding: "8px 12px",
                border: "1px solid #ccc",
                borderRadius: "6px",
                fontSize: "14px",
                boxSizing: "border-box"
              }}
              placeholder="Nhập tên tác giả..."
            />
          </div>
          
          {/* Show Description Toggle */}
          <div style={{ marginBottom: "12px" }}>
            <label style={{ display: "flex", alignItems: "center", cursor: "pointer" }}>
              <input
                type="checkbox"
                checked={metadataForm.showImageDescription}
                onChange={(e) => setMetadataForm(prev => ({ 
                  ...prev, 
                  showImageDescription: e.target.checked 
                }))}
                style={{ marginRight: "8px" }}
              />
              <span>Hiển thị thông tin khi xem ảnh</span>
            </label>
          </div>
          
          {/* Description fields - only show if showImageDescription is true */}
          {metadataForm.showImageDescription && (
            <div style={{ marginBottom: "12px" }}>
              <label style={{ display: "block", marginBottom: "8px", fontWeight: "500" }}>
                Thông tin chi tiết
              </label>
              <div style={{ 
                border: "1px solid #eee", 
                borderRadius: "8px", 
                padding: "12px",
                background: "#f9f9f9",
                maxHeight: "200px",
                overflowY: "auto"
              }}>
                {Object.entries(metadataForm.description || {}).map(([key, value]) => {
                  // Skip internal fields
                  if (key === "phong_dang_chua_tranh") return null;
                  
                  const defaultLabels = {
                    tieu_de: "Tiêu đề",
                    tac_gia: "Tác giả",
                    chat_lieu: "Chất liệu",
                    nam_sang_tac: "Năm sáng tác",
                    kich_thuoc_trong_khong_gian: "Kích thước",
                    kich_thuoc: "Kích thước",
                    chieu_dai: "Chiều ngang (cm)",
                    chieu_rong: "Chiều dọc (cm)"
                  };
                  
                  const isDefaultField = defaultLabels.hasOwnProperty(key);
                  
                  return (
                    <div key={key} style={{ marginBottom: "8px", display: "flex", alignItems: "flex-end", gap: "8px" }}>
                      <div style={{ flex: 1 }}>
                        {isDefaultField ? (
                          <label style={{ 
                            display: "block", 
                            marginBottom: "2px", 
                            fontSize: "12px",
                            color: "#666",
                            textTransform: "capitalize"
                          }}>
                            {defaultLabels[key]}
                          </label>
                        ) : (
                          <input
                            type="text"
                            value={key.replace(/_/g, " ")}
                            onChange={(e) => {
                              // Rename the key
                              const newKey = e.target.value.trim().replace(/\s+/g, "_").toLowerCase();
                              if (newKey && newKey !== key) {
                                setMetadataForm(prev => {
                                  const newDesc = { ...prev.description };
                                  const oldValue = newDesc[key];
                                  delete newDesc[key];
                                  newDesc[newKey] = oldValue;
                                  return { ...prev, description: newDesc };
                                });
                              }
                            }}
                            placeholder="Tên thuộc tính"
                            style={{
                              width: "100%",
                              padding: "4px 8px",
                              border: "1px solid #ddd",
                              borderRadius: "4px",
                              fontSize: "12px",
                              color: "#666",
                              marginBottom: "2px",
                              boxSizing: "border-box"
                            }}
                          />
                        )}
                        <input
                          type="text"
                          value={value || ""}
                          onChange={(e) => {
                            setMetadataForm(prev => ({
                              ...prev,
                              description: {
                                ...prev.description,
                                [key]: e.target.value
                              }
                            }));
                          }}
                          style={{
                            width: "100%",
                            padding: "6px 10px",
                            border: "1px solid #ddd",
                            borderRadius: "4px",
                            fontSize: "13px",
                            boxSizing: "border-box"
                          }}
                        />
                      </div>
                      {!isDefaultField && (
                        <button
                          onClick={() => {
                            setMetadataForm(prev => {
                              const newDesc = { ...prev.description };
                              delete newDesc[key];
                              return { ...prev, description: newDesc };
                            });
                          }}
                          style={{
                            padding: "6px 10px",
                            border: "none",
                            borderRadius: "4px",
                            background: "#ff4444",
                            color: "white",
                            cursor: "pointer",
                            fontSize: "12px"
                          }}
                          title="Xóa thuộc tính"
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  );
                })}
                {(!metadataForm.description || Object.keys(metadataForm.description).length === 0) && (
                  <p style={{ color: "#999", fontStyle: "italic", margin: 0 }}>
                    Không có thông tin chi tiết
                  </p>
                )}
                
                {/* Add new field button */}
                <button
                  onClick={() => {
                    const newKey = `thuoc_tinh_${Date.now()}`;
                    setMetadataForm(prev => ({
                      ...prev,
                      description: {
                        ...prev.description,
                        [newKey]: ""
                      }
                    }));
                  }}
                  style={{
                    marginTop: "8px",
                    padding: "6px 12px",
                    border: "1px dashed #ccc",
                    borderRadius: "4px",
                    background: "transparent",
                    color: "#666",
                    cursor: "pointer",
                    fontSize: "13px",
                    width: "100%"
                  }}
                >
                  + Thêm thuộc tính mới
                </button>
              </div>
            </div>
          )}
          
          {/* Actions */}
          <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
            <button
              style={{
                padding: "8px 16px",
                border: "1px solid #ccc",
                borderRadius: "6px",
                background: "#f5f5f5",
                cursor: "pointer",
                fontSize: "14px"
              }}
              onClick={() => setShowMetadataEditor(false)}
            >
              Hủy
            </button>
            <button
              style={{
                padding: "8px 16px",
                border: "none",
                borderRadius: "6px",
                background: "#4CAF50",
                color: "white",
                cursor: "pointer",
                fontSize: "14px"
              }}
              onClick={() => {
                // Save metadata changes
                if (props.onMetadataChange && selectedId) {
                  props.onMetadataChange(selectedId, {
                    title: metadataForm.title,
                    alt: metadataForm.alt,
                    description: metadataForm.description,
                    showImageDescription: metadataForm.showImageDescription
                  });
                }
                setShowMetadataEditor(false);
              }}
            >
              Lưu
            </button>
          </div>
        </div>
      )}
      
      {/* Metadata Editor Backdrop */}
      {showMetadataEditor && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(0,0,0,0.4)",
            zIndex: 10001
          }}
          onClick={() => setShowMetadataEditor(false)}
        />
      )}

      {activeSlider && (
        <div
          style={{
            position: "fixed",
            left: `${mousePosition.x - 280}px`,
            top: `${mousePosition.y + 70}px`,
            background: "#fff",
            padding: "10px",
            borderRadius: "8px",
            boxShadow: "0 2px 8px rgba(0,0,0,0.2)",
            zIndex: 10000,
            width: "200px"
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <SliderInput
            label={activeSlider}
            value={sliderValue}
            min={0}
            max={activeSlider === "angle" ? 180 : activeSlider === "intensity" ? 1000 : 1}
            step={0.01}
            onChange={(newVal) => {
              setSliderValue(newVal);
              // Preview only - no command
              if (props.onLightChange && props.selectedId) {
                props.onLightChange(props.selectedId, {
                  [activeSlider]: newVal,
                });
              }
            }}
            onChangeCommand={(oldVal, newVal) => {
              // Create command on drag end
              if (props.onLightChangeCommand && props.selectedId) {
                props.onLightChangeCommand(props.selectedId, activeSlider, oldVal, newVal);
              }
            }}
          />
        </div>
      )}
    </>
  );
};

export default ObjectPopup;