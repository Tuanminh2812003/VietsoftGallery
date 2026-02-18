import { useState, useEffect, useRef, useCallback, useMemo, forwardRef, useImperativeHandle } from 'react';
import './Toolbox.css';;
import { Box, Plus, Menu, X, Video, GripVertical, Leaf } from "lucide-react";
import * as THREE from 'three';
import ArtworkCreateModal from "@/components/MetadataCreateModal";
import ArtworkEditModal from "@/components/MetadataEditModal";

//Input Component
const DraggableAxisInput = ({ label, value, onChange, onPreview, step = 0.01, suffix = '' }) => {
  const [internalValue, setInternalValue] = useState(value);
  const [editing, setEditing] = useState(false);
  const startX = useRef(0);
  const startValue = useRef(0);
  const dragStartValue = useRef(0);
  const isDragging = useRef(false);

  useEffect(() => {
    setInternalValue(value);
  }, [value]);

  const handleMouseDown = (e) => {
    e.preventDefault();
    isDragging.current = true; // Mark that dragging is starting
    startX.current = e.clientX;
    startValue.current = internalValue;
    dragStartValue.current = internalValue; // Store the value at start of drag

    document.body.style.cursor = 'ew-resize';
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp, { once: true }); // Use once to prevent multiple calls
  };

  const handleMouseMove = (e) => {
    const delta = e.clientX - startX.current;
    let newValue = startValue.current + delta * step;
    
    // Round to prevent floating point precision errors
    const decimalPlaces = step < 1 ? Math.max(2, -Math.floor(Math.log10(step)) + 1) : 0;
    newValue = Math.round(newValue * Math.pow(10, decimalPlaces)) / Math.pow(10, decimalPlaces);
    
    setInternalValue(newValue);
    
    // ONLY call onPreview during drag - visual update only, NO command
    if (onPreview) {
      onPreview(newValue);
    }
    // If no onPreview, do nothing during drag - command created on mouseup only
  };

  const handleMouseUp = (e) => {
    document.body.style.cursor = 'default';
    document.removeEventListener('mousemove', handleMouseMove);
    document.removeEventListener('mouseup', handleMouseUp);
    
    // Calculate final value directly to avoid React state batching issues
    const delta = (e?.clientX || startX.current) - startX.current;
    let finalValue = startValue.current + delta * step;
    
    // Round to prevent floating point precision errors
    const decimalPlaces = step < 1 ? Math.max(2, -Math.floor(Math.log10(step)) + 1) : 0;
    finalValue = Math.round(finalValue * Math.pow(10, decimalPlaces)) / Math.pow(10, decimalPlaces);
    
    // Update internal value to final position
    setInternalValue(finalValue);
    
    // Create ONE command on drag end - only if value actually changed
    if (Math.abs(finalValue - dragStartValue.current) > Number.EPSILON) {
      if (onPreview && onChange) {
        // New signature: pass (startValue, endValue) for command batching
        onChange(dragStartValue.current, finalValue);
      } else if (onChange) {
        // Backward compatible: pass single value for settings that don't use command system
        onChange(finalValue);
      }
    }
    
    // Reset drag state
    isDragging.current = false;
  };

  const handleDoubleClick = (e) => {
    e.preventDefault();
    dragStartValue.current = internalValue; // Store value before editing
    setEditing(true);
  }; //Drag to change, double click to edit

  const handleInputChange = (e) => {
    const val = e.target.value;
    setInternalValue(val);

    // During text input, use onPreview for visual updates (no command yet)
    if (!isNaN(parseFloat(val)) && isFinite(val)) {
      if (onPreview) {
        onPreview(parseFloat(val));
      }
    }
  };

  const handleInputBlur = () => {
    setEditing(false);
    
    // Don't create command if we're in the middle of a drag operation
    if (isDragging.current) {
      return;
    }
    
    // Create ONE command when text input is complete (on blur)
    const finalValue = parseFloat(internalValue);
    if (!isNaN(finalValue) && isFinite(finalValue) && finalValue !== dragStartValue.current) {
      if (onPreview) {
        // New signature: pass (startValue, endValue) for command batching
        onChange(dragStartValue.current, finalValue);
      } else {
        // Backward compatible: pass single value
        onChange(finalValue);
      }
    }
  };

  return (
    <div className="axis-input">
      <span className="axis-label">{label}</span>
      {editing ? (
        <input
          type="text"
          value={internalValue}
          step={step}
          autoFocus
          onChange={handleInputChange}
          onBlur={handleInputBlur}
          onKeyDown={(e) => {
            if ((e.ctrlKey || e.metaKey) && (e.key === 'c' || e.key === 'v')) {
              e.stopPropagation(); // ngăn sự kiện nổi lên Scene
            }
          }}
        />
      ) : (
        <div
          className="axis-value"
          onMouseDown={handleMouseDown}
          onDoubleClick={handleDoubleClick}
        >
          {typeof internalValue === 'number' ? internalValue.toFixed(2) : 'N/A'} {suffix}
        </div>
      )}
    </div>
  );
};

const ColorInput = ({ value, onChange, onPreview }) => {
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
      onChange(dragStartValue.current, currentValue.current);
      hasCommittedRef.current = true;
      // Update dragStartValue for subsequent interactions
      dragStartValue.current = currentValue.current;
    }
  };

  const handleInput = (e) => {
    const newValue = e.target.value;
    setInternalValue(newValue);
    currentValue.current = newValue;
    
    // Clear any pending commit
    if (commitTimeoutRef.current) {
      clearTimeout(commitTimeoutRef.current);
    }
    
    // Reset committed flag since we're still interacting
    hasCommittedRef.current = false;
    
    // Only call onPreview during interaction - visual update only, NO command
    if (onPreview) {
      onPreview(newValue);
    }
    
    // Debounce: commit after 150ms of no input (user stopped dragging)
    commitTimeoutRef.current = setTimeout(() => {
      commitCommand();
    }, 150);
  };

  const handleFocus = () => {
    // Capture the starting value when color picker opens
    dragStartValue.current = internalValue;
    hasCommittedRef.current = false;
  };

  const handleBlur = () => {
    // Clear pending timeout
    if (commitTimeoutRef.current) {
      clearTimeout(commitTimeoutRef.current);
    }
    // Commit immediately on blur if not already committed
    commitCommand();
  };

  return (
    <input
      type="color"
      value={internalValue}
      onFocus={handleFocus}
      onInput={handleInput}
      onBlur={handleBlur}
      className="color-input"
    />
  );
};


// Helper function to calculate position for image tour markers
const calculateImageMarkerPosition = (linkedImage, objects) => {
  if (!linkedImage || !linkedImage.position) {
    return [0, 1.7, 0]; // Default position at camera height if no linked image
  }

  // Find the parent wall if the image has one
  const parentWall = linkedImage.parent ? objects.find(obj => obj.id === linkedImage.parent) : null;
  
  if (!parentWall) {
    // If no parent wall, use simple offset (fallback for standalone images)
    const [x, y, z] = linkedImage.position;
    return [x, 1.7, z + 2]; // Simple 2 units forward in Z direction at camera height
  }

  // Use the same logic as TourMarker component for proper 3D calculation
  const MARKER_DISTANCE = 2;
  const CAMERA_HEIGHT = 1.7; // Camera/tour marker height level
  
  const wallPosition = parentWall.position || [0, 0, 0];
  const wallRotation = parentWall.rotation || [0, 0, 0];
  const wallScale = parentWall.scale || [1, 1, 1];
  const imagePosition = linkedImage.position;
  const imageRotation = linkedImage.rotation || [0, 0, 0];

  // Calculate image world position and move forward along its normal
  const wallPos = new THREE.Vector3(...wallPosition);
  const wallRot = new THREE.Euler(
    THREE.MathUtils.degToRad(wallRotation[0]),
    THREE.MathUtils.degToRad(wallRotation[1]),
    THREE.MathUtils.degToRad(wallRotation[2])
  );
  const wallQuat = new THREE.Quaternion().setFromEuler(wallRot);
  
  // Transform image position from wall-local to world space
  const imageLocalPos = new THREE.Vector3(...imagePosition);
  const imageWorldPos = imageLocalPos.clone();
  imageWorldPos.applyQuaternion(wallQuat);
  imageWorldPos.multiply(new THREE.Vector3(...wallScale));
  imageWorldPos.add(wallPos);
  
  // Calculate the image's forward direction (normal vector pointing away from wall)
  const imageRot = new THREE.Euler(
    THREE.MathUtils.degToRad(imageRotation[0]),
    THREE.MathUtils.degToRad(imageRotation[1]),
    THREE.MathUtils.degToRad(imageRotation[2])
  );
  const imageQuat = new THREE.Quaternion().setFromEuler(imageRot);
  
  // Combine wall and image rotations
  const combinedQuat = wallQuat.clone().multiply(imageQuat);
  
  // Forward direction (positive Z to point away from image surface)
  const forward = new THREE.Vector3(0, 0, 1);
  forward.applyQuaternion(combinedQuat);
  forward.multiplyScalar(MARKER_DISTANCE);
  
  // Final marker position = image world position + forward offset
  const markerPos = imageWorldPos.clone().add(forward);
  
  // Force Y position to camera height level
  return [markerPos.x, CAMERA_HEIGHT, markerPos.z];
};

const safeParseJson = (v) => {
  if (!v) return null;
  if (typeof v === "object") return v;
  try { return JSON.parse(v); } catch { return null; }
};

const normalizeKey = (s) => (s ?? "").toString().trim().toLowerCase();

const toArray = (v) => {
  if (!v) return [];
  if (Array.isArray(v)) return v;
  if (typeof v === "string") return [v];
  return [];
};

// optional: map nhãn tiếng Việt cho preset mặc định
const VN_LABELS = {
  sunset: "Hoàng Hôn",
  dawn: "Bình Minh",
  night: "Đêm",
  warehouse: "Kho Hàng",
  forest: "Rừng",
  apartment: "Căn Hộ",
  studio: "Phòng Thu",
  city: "Thành Phố",
  park: "Công Viên",
  lobby: "Sảnh",
};

const buildHdriOptionsFromEnvs = (environments) => {
  const map = new Map(); // key -> {value,label}

  (environments || []).forEach((env) => {
    const meta = safeParseJson(env?.metadata) || {};

    // metadata.preset có thể là mảng/string
    toArray(meta.preset).forEach((p) => {
      const key = normalizeKey(p);
      if (!key) return;
      if (!map.has(key)) map.set(key, { value: key, label: VN_LABELS[key] || p });
    });

    // metadata.name có thể là string
    toArray(meta.name).forEach((n) => {
      const key = normalizeKey(n);
      if (!key) return;
      if (!map.has(key)) map.set(key, { value: key, label: VN_LABELS[key] || n });
    });
  });

  return Array.from(map.values()).sort((a, b) => a.label.localeCompare(b.label, "vi"));
};

const Toolbox = forwardRef(({ onCreateWall, onCreateSpotLight, onCreateImageFrame, onCreatePhysicPlane, images, setImages, pagination, setPage, audios, setAudios, imageFrameList, onImageDragStart, onTempTourIndexChange, onCreateCameraTourMarker, onUpdateTourMarkers, onDeleteTourMarker, onMoveTourMarker, onAddImageTourMarker, setIsImageEditModalOpen, uploadMedia, deleteMedia, updateMedia, uploadAudio, deleteAudio, selectedId, setSelectedId, onTransformChange, onTransformPreview, onTransformCommit, onUpdateSkySettings, onUpdateGroundSettings, onUpdateBloomSettings, onUpdateBackgroundAudio, objects, skySettings, setSkySettings, groundSettings, setGroundSettings, bloomSettings, setBloomSettings, imageFrame, physicPlane, skySettingMode, setSkySettingMode, groundSettingMode, setGroundSettingMode, wallTextureList, groundTextureList, glbTextureList, hdri, setHdri, groundTexture, setGroundTexture, onSceneChange, onSaveScene, currentSceneFile, isEditRoom, setIsEditRoom, onShowTransparentWallsChange, tourMarkers = [], tempTourIndices, setTempTourIndices, uploadedAudioFiles = [], onAddAudio, onRemoveAudio, importGLB, typeRoom, backgroundAudio, backgroundAudioLoading, onBackgroundAudioChange, maxClimbableHeight, setMaxClimbableHeight, environments, setEnvironments, legacyEditMovement, setLegacyEditMovement }, ref) => {
  const [activeTab, setActiveTab] = useState(() => localStorage.getItem('toolboxActiveTab') || 'objects');
  const [isCollapsed, setIsCollapsed] = useState(false); // Track if the toolbox is collapsed
  const [showTransparentWalls, setShowTransparentWalls] = useState(false); // Track transparent walls visibility

  // Add state for subtabs
  const [activeSubTab, setActiveSubTab] = useState(() => localStorage.getItem('toolboxActiveSubTab') || null);
  
  // Tour management state
  const [showImageDropdown, setShowImageDropdown] = useState(false); // Show/hide dropdown
  // tempTourIndices now comes from props
  const [draggedItemId, setDraggedItemId] = useState(null); // Track which item is being dragged
  const [dragOverIndex, setDragOverIndex] = useState(null); // Track which position we're dragging over

  // tempTourIndices and setTempTourIndices now come from props

  // Audio management state
  const [currentPlayingAudio, setCurrentPlayingAudio] = useState(null);
  const audioFileInputRef = useRef(null);
  const currentAudioRef = useRef(null);

  // Track previous tab for restoration when deselecting objects
  const previousTabRef = useRef(null);

  const [showCreateArtwork, setShowCreateArtwork] = useState(false);
  const [showEditArtwork, setShowEditArtwork] = useState(false);
  const [editingArtwork, setEditingArtwork] = useState(null);

  // Command debug state
  const [commandHistory, setCommandHistory] = useState(null);
  const [autoRefresh, setAutoRefresh] = useState(false);
  
  // Flag to prevent duplicate commands during commit operations
  const isCommittingRef = useRef(false);

  // Ref for tour content container to enable scrolling
  const tourContentRef = useRef(null);

  // Expose methods to parent component via ref
  useImperativeHandle(ref, () => ({
    switchToTab: (tabId) => {
      setActiveTab(tabId);
      localStorage.setItem('toolboxActiveTab', tabId);
      
      // If switching to tour tab, scroll to bottom after content renders
      if (tabId === 'tour') {
        setTimeout(() => {
          if (tourContentRef.current) {
            tourContentRef.current.scrollTop = tourContentRef.current.scrollHeight;
          }
        }, 100); // Small delay to ensure content is rendered
      }
    }
  }));

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (showImageDropdown && !event.target.closest('.tour-dropdown-container')) {
        setShowImageDropdown(false);
      }
    };
    
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showImageDropdown]);

  // Function to get command history from global debug function
  const refreshCommandHistory = useCallback(() => {
    if (typeof window.debugCommands === 'function') {
      setCommandHistory(window.debugCommands());
    } else {
      setCommandHistory({
        error: 'Command debug function not available. Make sure you\'re in development mode.'
      });
    }
  }, []);

  // Auto refresh command history every 2 seconds if enabled
  useEffect(() => {
    let interval;
    if (autoRefresh && activeTab === 'debug' && activeSubTab === 'commands') {
      interval = setInterval(refreshCommandHistory, 2000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [autoRefresh, activeTab, activeSubTab, refreshCommandHistory]);

  // Initial load of command history when commands subtab is opened
  useEffect(() => {
    if (activeTab === 'debug' && activeSubTab === 'commands') {
      refreshCommandHistory();
    }
  }, [activeTab, activeSubTab, refreshCommandHistory]);

  // Helper functions for sky settings to match object tab pattern
  const skySettingsOriginalRef = useRef({});
  const skySettingsPreviewActiveRef = useRef(false);

  const handleSkySettingPreview = useCallback((property, value, options = {}) => {
    const { autoSwitchToSky = true } = options;

    // Capture original state on first preview if not already captured
    if (!skySettingsPreviewActiveRef.current) {
      skySettingsOriginalRef.current = { ...skySettings };
      skySettingsPreviewActiveRef.current = true;
    }

    const newSettings = { ...skySettings, [property]: value };
    setSkySettings(newSettings);

    // ✅ chỉ auto-switch khi được phép
    if (autoSwitchToSky && skySettingMode !== 'sky') {
      setSkySettingMode('sky');
    }
  }, [skySettings, setSkySettings, skySettingMode, setSkySettingMode]);

  const handleSkySettingCommit = useCallback((property, value) => {
    // Handle final commit when dragging ends (like onTransformCommit)
    if (onUpdateSkySettings && skySettingsPreviewActiveRef.current) {
      // Build newSettings from original settings plus the final value
      const oldSettings = skySettingsOriginalRef.current;
      const newSettings = Array.isArray(oldSettings[property])
        ? { ...oldSettings, [property]: value }
        : { ...oldSettings, [property]: value };
      
      onUpdateSkySettings(oldSettings, newSettings);
    }
    
    // Reset the preview tracking
    skySettingsPreviewActiveRef.current = false;
    skySettingsOriginalRef.current = {};
  }, [onUpdateSkySettings]);

  // Helper functions for ground settings to match object tab pattern
  const groundSettingsOriginalRef = useRef({});
  const groundSettingsPreviewActiveRef = useRef(false);

  const handleGroundSettingPreview = useCallback((property, value) => {
    // Capture original state on first preview if not already captured
    if (!groundSettingsPreviewActiveRef.current) {
      groundSettingsOriginalRef.current = { ...groundSettings };
      groundSettingsPreviewActiveRef.current = true;
    }

    // Handle preview during dragging (like onTransformPreview)
    const newSettings = Array.isArray(groundSettings[property]) 
      ? { ...groundSettings, [property]: value }
      : { ...groundSettings, [property]: value };
    
    setGroundSettings(newSettings);
  }, [groundSettings, setGroundSettings]);

  const handleGroundSettingCommit = useCallback((property, value) => {
    // Handle final commit when dragging ends (like onTransformCommit)
    if (onUpdateGroundSettings && groundSettingsPreviewActiveRef.current) {
      // Build newSettings from original settings plus the final value
      const oldSettings = groundSettingsOriginalRef.current;
      const newSettings = Array.isArray(oldSettings[property])
        ? { ...oldSettings, [property]: value }
        : { ...oldSettings, [property]: value };
      
      onUpdateGroundSettings(oldSettings, newSettings);
    }
    
    // Reset the preview tracking
    groundSettingsPreviewActiveRef.current = false;
    groundSettingsOriginalRef.current = {};
  }, [onUpdateGroundSettings]);

  // Legacy helper for non-draggable inputs (like ColorInput)
  const updateGroundSettingWithUndo = useCallback((newSettings) => {
    if (onUpdateGroundSettings) {
      const oldSettings = { ...groundSettings };
      onUpdateGroundSettings(oldSettings, newSettings);
    } else {
      console.warn('onUpdateGroundSettings not available, command system may not be properly initialized');
    }
  }, [groundSettings, onUpdateGroundSettings]);

  // Helper functions for bloom settings with undo support
  const bloomSettingsOriginalRef = useRef({});
  const bloomSettingsPreviewActiveRef = useRef(false);

  const handleBloomSettingPreview = useCallback((property, value) => {
    // Capture original state on first preview if not already captured
    if (!bloomSettingsPreviewActiveRef.current) {
      bloomSettingsOriginalRef.current = { ...bloomSettings };
      bloomSettingsPreviewActiveRef.current = true;
    }

    // Handle preview during dragging
    setBloomSettings(prev => ({ ...prev, [property]: value }));
  }, [bloomSettings, setBloomSettings]);

  const handleBloomSettingCommit = useCallback((property, value) => {
    // Handle final commit when dragging ends
    if (onUpdateBloomSettings && bloomSettingsPreviewActiveRef.current) {
      // Build newSettings from original settings plus the final value
      const oldSettings = bloomSettingsOriginalRef.current;
      const newSettings = { ...oldSettings, [property]: value };
      
      onUpdateBloomSettings(oldSettings, newSettings);
    }
    
    // Reset the preview tracking
    bloomSettingsPreviewActiveRef.current = false;
    bloomSettingsOriginalRef.current = {};
  }, [onUpdateBloomSettings]);

  // Legacy helper for non-draggable inputs (like checkbox)
  const updateBloomSettingWithUndo = useCallback((newSettings) => {
    if (onUpdateBloomSettings) {
      const oldSettings = { ...bloomSettings };
      onUpdateBloomSettings(oldSettings, newSettings);
    }
  }, [bloomSettings, onUpdateBloomSettings]);

  const hdriOptions = useMemo(
    () => buildHdriOptionsFromEnvs(environments),
    [environments]
  );

  // Helper functions for background audio settings
  const backgroundAudioOriginalRef = useRef('');

  // Background audio command system helper
  const handleBackgroundAudioChange = useCallback((newAudio) => {
    if (!onUpdateBackgroundAudio) {
      console.warn('onUpdateBackgroundAudio not available, falling back to direct change');
      onBackgroundAudioChange(newAudio);
      return;
    }

    // Store original value for undo
    const oldAudio = backgroundAudio;
    
    // Execute command with undo support
    onUpdateBackgroundAudio(oldAudio, newAudio);
  }, [backgroundAudio, onUpdateBackgroundAudio, onBackgroundAudioChange]);

  // Define main tabs structure
  const mainTabs = [
    { id: 'objects', label: 'Tạo', icon: Plus },
    { id: 'object', label: 'Vật Thể', icon: Box },
    { id: 'settings', label: 'Môi Trường', icon: Leaf },
    { id: 'tour', label: 'Tour', icon: Video },
    { id: 'debug', label: 'Debug', icon: Menu }
  ];

  // Define subtabs for each main tab
  const getSubTabs = (mainTabId) => {
    if (mainTabId === 'objects') {
      return [
        { id: 'walls', label: 'Cơ Bản' },
        { id: 'images', label: 'Hình Ảnh' },
        { id: 'audio', label: 'Âm Thanh' }
      ];
    } else if (mainTabId === 'object') {
      // Object settings - no subtabs needed, content depends on selected object
      return [];
    } else if (mainTabId === 'settings') {
      return [
        { id: 'sky', label: 'Bầu Trời' },
        { id: 'ground', label: 'Mặt Đất' },
        { id: 'scene', label: 'Hậu kì' }
      ];
    } else if (mainTabId === 'debug') {
      return [
        { id: 'settings', label: 'Cài Đặt' },
        { id: 'commands', label: 'Lệnh' }
      ];
    }
    return [];
  };

  // Update activeSubTab when activeTab changes
  useEffect(() => {
    const subTabs = getSubTabs(activeTab);

    if (subTabs.length > 0) {
      if (!activeSubTab || !subTabs.some(s => s.id === activeSubTab)) {
        setActiveSubTab(subTabs[0].id);
      }
    } else {
      setActiveSubTab(null);
    }
  }, [activeTab]);

  // Render functions for different content areas
  const renderObjectsContent = () => {
    if (activeSubTab === 'walls') {
      return renderWallTools();
    } else if (activeSubTab === 'images') {
      return renderImageTools();
    } else if (activeSubTab === 'audio') {
      return renderAudioTools();
    }
    return null;
  };

  const renderSettingsContent = () => {
    // Environment tab always shows environment settings
    if (activeSubTab === 'sky') {
      return renderSkySettings();
    } else if (activeSubTab === 'ground') {
      return renderGroundSettings();
    } else if (activeSubTab === 'scene') {
      return renderSceneSettings();
    }
    return null;
  };

  const renderObjectContent = () => {
    // Object tab shows selected object settings
    return renderObjectSettings();
  };

  const renderDebugContent = () => {
    if (activeSubTab === 'settings') {
      return renderDebugSettings();
    } else if (activeSubTab === 'commands') {
      return renderCommandDebug();
    }
    return null;
  };

  const renderCommandDebug = () => {
    return (
      <div className="debug-commands-panel" style={{ padding: '10px' }}>
        <h3 style={{ margin: '0 0 10px 0', fontSize: '16px' }}>Command System Debug</h3>
        
        <div style={{ marginBottom: '10px', display: 'flex', gap: '8px', alignItems: 'center' }}>
          <button 
            onClick={refreshCommandHistory}
            style={{
              padding: '4px 8px',
              background: '#4CAF50',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              fontSize: '12px'
            }}
          >
            🔄 Refresh
          </button>
          
          <label style={{ fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
            />
            Auto-refresh
          </label>

          <button 
            onClick={() => {
              if (typeof window.logCommandHistory === 'function') {
                window.logCommandHistory();
              }
            }}
            style={{
              padding: '4px 8px',
              background: '#2196F3',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              fontSize: '12px'
            }}
          >
            📝 Log to Console
          </button>
        </div>

        {commandHistory?.error ? (
          <div style={{ 
            padding: '8px', 
            background: '#ffebee', 
            color: '#c62828', 
            borderRadius: '4px',
            fontSize: '12px'
          }}>
            {commandHistory.error}
          </div>
        ) : commandHistory ? (
          <div>
            {/* Summary */}
            <div style={{ 
              marginBottom: '12px', 
              padding: '8px', 
              background: '#f5f5f5', 
              borderRadius: '4px',
              fontSize: '12px'
            }}>
              <div><strong>Can Undo:</strong> {commandHistory.canUndo ? '✅' : '❌'}</div>
              <div><strong>Can Redo:</strong> {commandHistory.canRedo ? '✅' : '❌'}</div>
              <div><strong>Undo Commands:</strong> {commandHistory.undoCount}</div>
              <div><strong>Redo Commands:</strong> {commandHistory.redoCount}</div>
              <div><strong>Total Commands:</strong> {commandHistory.totalCommands}</div>
              {commandHistory.lastCommand && (
                <div><strong>Last Command:</strong> {commandHistory.lastCommand.description}</div>
              )}
            </div>

            {/* Undo Stack */}
            {commandHistory.undoStack.length > 0 && (
              <div style={{ marginBottom: '12px' }}>
                <h4 style={{ margin: '0 0 6px 0', fontSize: '14px' }}>⬅️ Undo Stack ({commandHistory.undoStack.length})</h4>
                <div style={{ maxHeight: '120px', overflowY: 'auto', fontSize: '11px' }}>
                  {commandHistory.undoStack.map((cmd, idx) => (
                    <div key={idx} style={{ 
                      padding: '4px 6px', 
                      background: idx === commandHistory.undoStack.length - 1 ? '#e8f5e8' : '#fafafa',
                      borderLeft: idx === commandHistory.undoStack.length - 1 ? '3px solid #4CAF50' : '3px solid #ddd',
                      marginBottom: '2px'
                    }}>
                      <div><strong>{cmd.description}</strong></div>
                      <div style={{ color: '#666' }}>{cmd.command}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Redo Stack */}
            {commandHistory.redoStack.length > 0 && (
              <div style={{ marginBottom: '12px' }}>
                <h4 style={{ margin: '0 0 6px 0', fontSize: '14px' }}>➡️ Redo Stack ({commandHistory.redoStack.length})</h4>
                <div style={{ maxHeight: '120px', overflowY: 'auto', fontSize: '11px' }}>
                  {commandHistory.redoStack.map((cmd, idx) => (
                    <div key={idx} style={{ 
                      padding: '4px 6px', 
                      background: idx === 0 ? '#fff3e0' : '#fafafa',
                      borderLeft: idx === 0 ? '3px solid #ff9800' : '3px solid #ddd',
                      marginBottom: '2px'
                    }}>
                      <div><strong>{cmd.description}</strong></div>
                      <div style={{ color: '#666' }}>{cmd.command}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {commandHistory.undoStack.length === 0 && commandHistory.redoStack.length === 0 && (
              <div style={{ 
                padding: '16px', 
                textAlign: 'center', 
                color: '#666',
                fontSize: '12px',
                background: '#f5f5f5',
                borderRadius: '4px'
              }}>
                No commands in history
              </div>
            )}
          </div>
        ) : (
          <div style={{ 
            padding: '16px', 
            textAlign: 'center', 
            color: '#666',
            fontSize: '12px'
          }}>
            Loading command history...
          </div>
        )}
      </div>
    );
  };

  const renderTourContent = () => {
    return renderTourManagement();
  };

  const renderTourManagement = () => {
    // Get image objects from the objects array that are unindexed or in tour
    // Exclude physic planes (objects with src="/images/entry.jpg")
    const imageObjects = objects.filter(obj => obj.type === 'image' && obj.src !== '/images/entry.jpg');
    
    // Get images that are not in the active tour (excluding inactive markers with index -1)
    const unindexedImages = imageObjects.filter(img => {
      // Check if this image is in the temporary tour indices with an active index (>= 0)
      const tourIndex = tempTourIndices.get(img.id);
      // Only exclude if the image has an active tour index (>= 0)
      // Images with index -1 (inactive markers) should be available for adding to tour
      return tourIndex === undefined || tourIndex === -1;
    });
    
    // Build tour items from temporary indices (including both images and camera markers)
    // Filter out inactive markers (index -1) from tour sequence display
    const tourItemsFromTemp = Array.from(tempTourIndices.entries())
      .filter(([itemId, index]) => index !== -1) // Exclude inactive markers
      .sort((a, b) => a[1] - b[1]) // Sort by index
      .map(([itemId, index]) => {
        // Try to find image first
        const imageObj = imageObjects.find(img => img.id === itemId);
        if (imageObj) {
          return { ...imageObj, tourIndex: index, itemType: 'image', itemId: itemId };
        }
        
        // Try to find camera marker
        const cameraMarker = tourMarkers.find(m => {
          if (m.type === 'camera') {
            // Check both new itemId format and legacy id-based format
            return (m.itemId === itemId) || (m.id === `tourmarker-${itemId}`);
          }
          return false;
        });
        if (cameraMarker) {
          return { ...cameraMarker, tourIndex: index, itemType: 'camera', itemId: itemId };
        }
        
        return null;
      })
      .filter(Boolean);
    
    const handleAddImageToTour = (image) => {
      // Calculate new index by counting only active tour items (index >= 0)
      const activeTourItems = Array.from(tempTourIndices.values()).filter(index => index >= 0);
      const newIndex = activeTourItems.length;
      
      setShowImageDropdown(false);
      
      // Check if this image has an inactive marker reference (index -1) and reassign it
      const existingMarker = tourMarkers.find(marker => 
        marker.imageId === image.id && marker.index === -1
      );
      
      if (existingMarker && onUpdateTourMarkers) {
        // Update the marker's index from -1 to the new tour position
        const updatedTourMarkers = tourMarkers.map(marker => 
          marker.imageId === image.id && marker.index === -1
            ? { ...marker, index: newIndex }
            : marker
        );
        onUpdateTourMarkers(updatedTourMarkers);
      } else {
        // Create a new tour marker for this image if none exists
        const newImageMarker = {
          id: `tourmarker-image-${image.id}-${Date.now()}`,
          type: 'image',
          imageId: image.id,
          itemId: image.id, // Unified identifier
          index: newIndex,
          audio: null, // No audio initially
          position: null, // Image position will be used from scene
          rotation: null, // No specific camera rotation for image-only markers
          isImageMarker: true
        };
        
        // Use command system for undo/redo support
        if (onAddImageTourMarker) {
          onAddImageTourMarker(newImageMarker);
        }
      }
    };

    const handleRemoveFromTour = (itemId) => {
      const newTempIndices = new Map(tempTourIndices);
      const removedIndex = newTempIndices.get(itemId);
      
      // Check if this item is an image with audio
      const itemToRemove = tourItemsFromTemp.find(item => item.itemId === itemId);
      const hasAudio = tourMarkers.find(marker => 
        marker.imageId === itemId && marker.audio
      );
      
      if (itemToRemove && itemToRemove.itemType === 'image' && hasAudio) {
        // For images with audio, set to inactive (index -1) instead of removing completely
        newTempIndices.set(itemId, -1);
        
        // Update the tour marker to inactive status
        if (onUpdateTourMarkers) {
          const updatedTourMarkers = tourMarkers.map(marker => 
            marker.imageId === itemId 
              ? { ...marker, index: -1 }
              : marker
          );
          onUpdateTourMarkers(updatedTourMarkers);
        }
      } else {
        // For camera markers or images without audio, remove completely
        newTempIndices.delete(itemId);
        
        // For camera markers, remove from tourMarkers array
        if (itemToRemove && itemToRemove.itemType === 'camera') {
          const markerId = `tourmarker-${itemId}`;
          const markerToDelete = tourMarkers.find(marker => marker.id === markerId);
          
          if (markerToDelete) {
            if (onDeleteTourMarker) {
              // Use command system for undo support - index captured inside command
              onDeleteTourMarker(markerToDelete);
            } else if (onUpdateTourMarkers) {
              // Fallback to direct update
              const updatedTourMarkers = tourMarkers.filter(marker => marker.id !== markerId);
              onUpdateTourMarkers(updatedTourMarkers);
            }
          }
        }
        
        // For image markers without audio, also remove from tourMarkers array
        if (itemToRemove && itemToRemove.itemType === 'image' && !hasAudio) {
          // For image markers, find the marker by imageId (not by constructing marker ID)
          const markerToDelete = tourMarkers.find(marker => marker.imageId === itemId);
          
          if (markerToDelete) {
            if (onDeleteTourMarker) {
              // Use command system for undo support - index captured inside command
              onDeleteTourMarker(markerToDelete);
            } else if (onUpdateTourMarkers) {
              // Fallback to direct update
              const updatedTourMarkers = tourMarkers.filter(marker => marker.imageId !== itemId);
              onUpdateTourMarkers(updatedTourMarkers);
            }
          }
        }
      }
      
      // Reorder remaining indices to fill the gap (exclude inactive markers)
      const reorderedIndices = new Map();
      let currentIndex = 0;
      
      Array.from(newTempIndices.entries())
        .filter(([id, index]) => index !== -1) // Exclude inactive markers from reordering
        .sort((a, b) => a[1] - b[1])
        .forEach(([id]) => {
          reorderedIndices.set(id, currentIndex++);
        });
      
      // Add back inactive markers with index -1
      Array.from(newTempIndices.entries())
        .filter(([id, index]) => index === -1)
        .forEach(([id]) => {
          reorderedIndices.set(id, -1);
        });
      
      setTempTourIndices(reorderedIndices);
      
      // Notify parent component of temporary changes
      if (onTempTourIndexChange) {
        if (hasAudio && itemToRemove && itemToRemove.itemType === 'image') {
          // Set to inactive instead of removing
          onTempTourIndexChange(itemId, -1);
        } else {
          // For items without audio (images or camera markers), remove completely
          // Use special value -999 to indicate complete removal
          onTempTourIndexChange(itemId, -999);
        }
        // Update indices for remaining active items
        reorderedIndices.forEach((index, id) => {
          if (index !== -1) { // Only update active items
            onTempTourIndexChange(id, index);
          }
        });
      }
    };

    const handleDragStart = (e, itemId, index) => {
      e.dataTransfer.setData('text/plain', JSON.stringify({ itemId, index }));
      e.dataTransfer.effectAllowed = 'move';
      setDraggedItemId(itemId);
    };

    const handleDragOver = (e) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
    };

    const handleDragEnter = (e, index) => {
      e.preventDefault();
      setDragOverIndex(index);
    };

    const handleDragLeave = (e) => {
      // Only clear if we're leaving the container entirely
      if (!e.currentTarget.contains(e.relatedTarget)) {
        setDragOverIndex(null);
      }
    };

    const handleDragEnd = (e) => {
      // Clear all drag states when drag operation ends
      setDraggedItemId(null);
      setDragOverIndex(null);
    };

    const handleDrop = (e, targetIndex) => {
      e.preventDefault();
      const data = JSON.parse(e.dataTransfer.getData('text/plain'));
      const { itemId, index: sourceIndex } = data;
      
      if (sourceIndex === targetIndex) return;
      
      // Use command system for moving tour marker with undo/redo support
      if (onMoveTourMarker) {
        onMoveTourMarker(itemId, sourceIndex, targetIndex);
      }

      // Clear drag states
      setDraggedItemId(null);
      setDragOverIndex(null);
    };

    return (
      <div>
        <div className='create-title'>
          Quản Lý Tour
        </div>
        
        <div className="tour-management-container">
          {/* Tour Images Table */}
          <div className="tour-table-container">
            {/* Table Header */}
            <div className="tour-table-header">
              Thứ Tự Tour
            </div>
            
            {/* Table Content */}
            <div className="tour-table-content" ref={tourContentRef}>
              {tourItemsFromTemp.length === 0 ? (
                <div className="tour-empty-message">
                  Không có điểm Tour trong Tour
                </div>
              ) : (
                tourItemsFromTemp.map((item, index) => (
                  <div 
                    key={`${item.id}-${index}`} 
                    className={`tour-item ${draggedItemId === item.itemId ? 'dragging' : ''} ${dragOverIndex === index ? 'drag-over' : ''} tour-item-container`}
                    onDragOver={handleDragOver}
                    onDragEnter={(e) => handleDragEnter(e, index)}
                    onDragLeave={handleDragLeave}
                    onDrop={(e) => {
                      handleDrop(e, index);
                    }}
                  >
                    {/* Drag Indicator */}
                    <div
                      className="drag-handle tour-drag-handle"
                      draggable
                      onDragStart={(e) => {
                        handleDragStart(e, item.itemId, index);
                      }}
                      onDragEnd={handleDragEnd}
                    >
                      <GripVertical className="tour-drag-icon" />
                    </div>
                    
                    <span className="tour-item-number">
                      {index + 1}.
                    </span>
                    
                    {/* Display different content based on item type */}
                    {item.itemType === 'camera' ? (
                      // Camera marker display
                      <>
                        <div 
                          className="tour-item-image"
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            backgroundColor: '#4CAF50',
                            borderRadius: '4px'
                          }}
                        >
                          <span style={{ fontSize: '16px' }}>🎥</span>
                        </div>
                        <div className="tour-item-info">
                          <div className="tour-item-title">Điểm Camera</div>
                          <div className="tour-item-alt">
                            [{item.position?.map(v => v.toFixed(1)).join(', ')}]
                          </div>
                        </div>
                      </>
                    ) : (
                      // Image display
                      <>
                        <img 
                          src={item.src} 
                          alt={item.alt}
                          className="tour-item-image"
                        />
                        <div className="tour-item-info">
                          <div className="tour-item-title">{item.title}</div>
                          <div className="tour-item-alt">{item.alt}</div>
                        </div>
                      </>
                    )}
                    
                    {/* X Button in top right corner */}
                    <button
                      className="tour-remove-btn tour-remove-button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        handleRemoveFromTour(item.itemId);
                      }}
                      title="Remove from tour"
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))
              )}
              
              {/* Bottom Drop Zone */}
              {tourItemsFromTemp.length > 0 && (
                <div
                  className={`bottom-drop-zone tour-bottom-drop-zone ${dragOverIndex === tourItemsFromTemp.length ? 'drag-over' : ''}`}
                  onDragOver={handleDragOver}
                  onDragEnter={(e) => handleDragEnter(e, tourItemsFromTemp.length)}
                  onDragLeave={handleDragLeave}
                  onDrop={(e) => {
                    handleDrop(e, tourItemsFromTemp.length);
                  }}
                />
              )}
              
              {/* Add Buttons Row */}
              <div className="tour-dropdown-container">
                <div className="tour-buttons-row" style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
                  <button
                    onClick={() => setShowImageDropdown(!showImageDropdown)}
                    disabled={unindexedImages.length === 0}
                    className={`tour-add-button ${unindexedImages.length > 0 ? 'enabled' : 'disabled'}`}
                    style={{ flex: 1, fontSize: '12px' }}
                    title={`Add image to tour sequence (${unindexedImages.length} available)`}
                  >
                    Thêm Điểm Tranh {unindexedImages.length > 0 ? `(${unindexedImages.length})` : '(0)'}
                  </button>

                  <button
                    onClick={() => {
                      if (onCreateCameraTourMarker) {
                        onCreateCameraTourMarker();
                      }
                    }}
                    className="tour-add-button enabled"
                    style={{ 
                      flex: 1,
                      fontSize: '12px',
                      backgroundColor: '#4CAF50',
                      border: '2px solid #2E7D32'
                    }}
                    title="Add a tour marker at current camera position"
                  >
                    Thêm Điểm Camera
                  </button>
                </div>
                
                {/* Dropdown */}
                {showImageDropdown && unindexedImages.length > 0 && (
                  <div className="tour-dropdown">
                    {unindexedImages.map((image) => (
                      <div
                        key={image.id}
                        onClick={() => handleAddImageToTour(image)}
                        className="tour-dropdown-item"
                      >
                        <img 
                          src={image.src} 
                          alt={image.alt}
                          className="tour-dropdown-image"
                        />
                        <div className="tour-dropdown-info">
                          <div className="tour-dropdown-title">{image.title}</div>
                          <div className="tour-dropdown-alt">{image.alt}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderWallTools = () => (
    <div>
      <div className="wall-section">
        <div className='create-title'>
          Tạo Tường
        </div>
        <img
          className="create-wall-image"
          src="https://placehold.co/125"
          title="Create a wall to ground"
          onClick={onCreateWall}
        />
      </div>
      <div className="image-frame-container">
        <div className='create-title'>
          Tạo Mặt Phẳng Vật Lý
        </div>
        <img
          className="create-wall-image"
          src={physicPlane.src}
          alt={physicPlane.alt}
          title="Drag a Image Frame to Wall"
          draggable
          onDragStart={e => {
            e.dataTransfer.setData('imageSrc', physicPlane.src);
            if (onImageDragStart) onImageDragStart(physicPlane);
          }}
          onClick={() => {
            if (onCreatePhysicPlane) {
              onCreatePhysicPlane();
            }
          }}
        />  
      </div>
      <div className="light-section">
        <div className='create-title'>
          Tạo Đèn
        </div>
        <button
          className="add-image-button"
          onClick={onCreateSpotLight}
        >
          + Thêm Đèn Chiếu
        </button>
      </div>
      {typeRoom === "template" && (
        <div className="light-section">
          <div className='create-title'>
            Tạo Phòng bằng GLB
          </div>
          
          <label className="add-image-button">
            + Nhập GLB
            <input
              type="file"
              accept=".glb"
              style={{ display: "none" }}
              onChange={(e) => {
                const file = e.target.files[0];
                if (file) {
                  importGLB(file);
                }
              }}
            />
          </label>
        </div>
      )}
    </div>
  );

  const renderImageTools = () => (
  <div>
      <div className="image-frame-container">
        <div className='create-title'>
          Tạo Khung Hình
        </div>
        <img
          className="create-wall-image"
          src={imageFrame.src}
          alt={imageFrame.alt}
          title="Drag a Image Frame to Wall"
          draggable
          onDragStart={e => {
            e.dataTransfer.setData('imageSrc', imageFrame.src);
            if (onImageDragStart) onImageDragStart(imageFrame);
          }}
          onClick={() => onCreateImageFrame && onCreateImageFrame()}
        />  
      </div>

      {/* ========== BUTTON CREATE IMAGE ========== */}
      <button
        className="add-image-button"
        onClick={() => setShowCreateArtwork(true)}
      >
        + Thêm Hình Ảnh
      </button>



      {/* ========== LIST IMAGE ========== */}
      <div className="image-buttons">
        {images.map((media) => {
          const isVideo = /\.(mp4|webm|ogg|mov)$/i.test(media.file_url);
          return (
            <>
              {isVideo ? (
                <video
                  className="image-button"
                  key={media.id}
                  src={media.file_url}
                  muted
                  preload="metadata"
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData("imageSrc", media.file_url);
                    if (onImageDragStart) onImageDragStart(media);
                  }}
                  onClick={() => {
                    setEditingArtwork(media);
                    setShowEditArtwork(true);
                  }}
                  onMouseEnter={(e) => e.currentTarget.play()}
                  onMouseLeave={(e) => {
                    e.currentTarget.pause();
                    e.currentTarget.currentTime = 0;
                  }}
                />
              ) : (
                <img
                  className="image-button"
                  key={media.id}
                  src={media.thumbnail ? `${media.thumbnail}&width=200` : media.file_url}
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData("imageSrc", media.file_url);
                    if (onImageDragStart) onImageDragStart(media);
                  }}
                  onClick={() => {
                    setEditingArtwork(media);
                    setShowEditArtwork(true);
                  }}
                />
              )}
            </>
          );
        })}
      </div>

      {/* ========== PAGINATION ========== */}
      {pagination && (
        <div className="toolbox-pagination">
          <button
            disabled={!pagination.has_prev}
            className={`pagination-btn ${pagination.has_prev ? '' : 'disabled'}`}
            onClick={() => setPage(prev => Math.max(prev - 1, 1))}
          >
            ◀ Trước
          </button>

          <span className="pagination-info">
            Trang {pagination.page} / {pagination.total_pages}
          </span>

          <button
            disabled={!pagination.has_next}
            className={`pagination-btn ${pagination.has_next ? '' : 'disabled'}`}
            onClick={() => setPage(prev => prev + 1)}
          >
            Tiếp ▶
          </button>
        </div>
      )}
    </div>
  );

  const renderAudioTools = () => (
    <div>
      <div className="audio-upload-section">
        <div className='create-title'>
          Tải Lên Âm Thanh
        </div>
        <button
          className="add-image-button"
          onClick={handleAudioUpload}
        >
          + Tải Lên Âm Thanh
        </button>
        <input
          ref={audioFileInputRef}
          type="file"
          accept="audio/*"
          style={{ display: 'none' }}
          onChange={handleAudioFileSelect}
        />
      </div>
      
      {audios.length > 0 && (
        <div className="audio-files-section">
          <div className='create-title'>
            Các Tệp Âm Thanh Đã Tải Lên
          </div>
          <div className="audio-files-list">
            {audios.map((audio) => (
              <div key={audio.id} className="audio-file-item">
                <div className="audio-file-info">
                  <span className="audio-file-name">{audio?.original_filename}</span>
                  <div className="audio-file-controls">
                    <button
                      className="audio-preview-btn"
                      onClick={() => handleAudioPreview(audio)}
                    >
                      {currentPlayingAudio === audio.id ? 'Stop' : 'Play'}
                    </button>
                    <button
                      className="audio-remove-btn"
                      onClick={async () => {
                        try {
                          if (!audio?.id) return;

                          //Gọi API xóa trên server
                          await deleteAudio(audio.id);

                          //Cập nhật lại danh sách ảnh ngay lập tức
                          setAudios((prev) => prev.filter(aud => aud.id !== audio.id));

                          //Đóng modal

                        } catch (err) {
                          console.error("Lỗi khi xóa audio:", err);
                          alert("Không thể xóa audio này.");
                        }
                      }}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  const renderDebugSettings = () => (
    <div>
      <div className="debug-setting">
        <label className="debug-setting-label">
          <input
            type="checkbox"
            checked={showTransparentWalls}
            onChange={(e) => {
              const newValue = e.target.checked;
              setShowTransparentWalls(newValue);
              if (onShowTransparentWallsChange) {
                onShowTransparentWallsChange(newValue);
              }
            }}
            className="debug-setting-checkbox"
          />
          Chỉnh Sửa Vật Lý
        </label>
        <div className="debug-setting-description">
          Cho phép hiển thị các bức tường trong suốt và mặt phẳng vật lý trong chế độ chỉnh sửa. Khi bị vô hiệu hóa, các bức tường trong suốt không thể được chọn.
        </div>
      </div>
      
      <div className="debug-setting">
        <label className="debug-setting-label">
          <input
            type="checkbox"
            checked={isEditRoom}
            onChange={(e) => setIsEditRoom(e.target.checked)}
            className="debug-setting-checkbox"
          />
          Chỉnh Sửa Phòng
        </label>
        <div className="debug-setting-description">
          Kích hoạt chế độ chỉnh sửa phòng để thay đổi cấu trúc và bố cục phòng.
        </div>
      </div>

      <div className="debug-setting">
        <label className="debug-setting-label">
          <input
            type="checkbox"
            checked={legacyEditMovement}
            onChange={(e) => setLegacyEditMovement(e.target.checked)}
            className="debug-setting-checkbox"
          />
          Chế Độ Di Chuyển Cũ (Edit)
        </label>
        <div className="debug-setting-description">
          Bật chế độ di chuyển cũ trong edit mode: cho phép bay, xoay camera dọc và tắt va chạm. Mặc định tắt để sử dụng chế độ di chuyển giống như view mode.
        </div>
      </div>
      
      <DraggableAxisInput
        label="Chiều Cao Tối Đa Có Thể Leo"
        value={maxClimbableHeight}
        onChange={(v) =>
          setMaxClimbableHeight(v)
        }
        step={0.01}
      />
    </div>
  );

  const renderSkySettings = () => (
    <div>
      <div>
        <select
          id="skySettingMode"
          value={skySettingMode}
          onChange={(e) => {
            const mode = e.target.value;
            setSkySettingMode(mode);

            setSkySettings(prev => ({ ...prev, ambientColor: "#ffffff", exposure: 1.2 }));

            if (mode === 'preset') {
              const first = hdriOptions?.[0]?.value || "sunset"; // fallback nếu API chưa có
              setHdri(first);
            } else if (mode === 'file') {
              setHdri(glbTextureList[0].alb);
            } else if (mode === 'sky') {
              setHdri(null);
            }
          }}
        >
          <option value="sky">Tùy Chỉnh Bầu Trời</option>
          <option value="preset">Sử Dụng Mẫu Có Sẵn</option>
          {/* <option value="file">Sử Dụng Tệp</option> */}
        </select>
      </div>

      {skySettingMode === 'sky' && (
        <>
          <select
            value={hdri || ""}
            onChange={(e) => {
              setSkySettings(prev => ({ ...prev, ambientColor: "#ffffff", exposure: 1.2 }));
              setHdri(e.target.value);
            }}
          >
            <option value="">
              — Không dùng preset —
            </option>
            {hdriOptions.length === 0 ? (
              <option value="" disabled>
                Đang tải preset...
              </option>
            ) : (
              hdriOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))
            )}
          </select>
          <DraggableAxisInput
            label="Kích Thước Bầu Trời"
            value={skySettings.distance}
            onChange={(_, v) => handleSkySettingCommit('distance', v)}
            onPreview={(v) => handleSkySettingPreview('distance', v)}
            step={1000}
          />
          <DraggableAxisInput
            label="Hướng Mặt Trời (Trái-Phải)"
            value={skySettings.sunPosition[0]}
            onChange={(_, v) => handleSkySettingCommit('sunPosition', [v, skySettingsOriginalRef.current.sunPosition?.[1] ?? skySettings.sunPosition[1], skySettingsOriginalRef.current.sunPosition?.[2] ?? skySettings.sunPosition[2]])}
            onPreview={(v) => handleSkySettingPreview('sunPosition', [v, skySettings.sunPosition[1], skySettings.sunPosition[2]])}
            step={1}
          />
          <DraggableAxisInput
            label="Độ Cao Mặt Trời"
            value={skySettings.sunPosition[1]}
            onChange={(_, v) => handleSkySettingCommit('sunPosition', [skySettingsOriginalRef.current.sunPosition?.[0] ?? skySettings.sunPosition[0], v, skySettingsOriginalRef.current.sunPosition?.[2] ?? skySettings.sunPosition[2]])}
            onPreview={(v) => handleSkySettingPreview('sunPosition', [skySettings.sunPosition[0], v, skySettings.sunPosition[2]])}
            step={1}
          />
          <DraggableAxisInput
            label="Hướng Mặt Trời (Gần-Xa)"
            value={skySettings.sunPosition[2]}
            onChange={(_, v) => handleSkySettingCommit('sunPosition', [skySettingsOriginalRef.current.sunPosition?.[0] ?? skySettings.sunPosition[0], skySettingsOriginalRef.current.sunPosition?.[1] ?? skySettings.sunPosition[1], v])}
            onPreview={(v) => handleSkySettingPreview('sunPosition', [skySettings.sunPosition[0], skySettings.sunPosition[1], v])}
            step={1}
          />
          <DraggableAxisInput
            label="Góc Nâng Mặt Trời"
            value={skySettings.inclination}
            onChange={(_, v) => handleSkySettingCommit('inclination', v)}
            onPreview={(v) => handleSkySettingPreview('inclination', v)}
            step={0.01}
          />
          <DraggableAxisInput
            label="Góc Xoay Mặt Trời"
            value={skySettings.azimuth}
            onChange={(_, v) => handleSkySettingCommit('azimuth', v)}
            onPreview={(v) => handleSkySettingPreview('azimuth', v)}
            step={0.01}
          />
          <DraggableAxisInput
            label="Độ Mù Khói"
            value={skySettings.turbidity}
            onChange={(_, v) => handleSkySettingCommit('turbidity', v)}
            onPreview={(v) => handleSkySettingPreview('turbidity', v)}
            step={0.1}
          />
          <DraggableAxisInput
            label="Độ Xanh Bầu Trời"
            value={skySettings.rayleigh}
            onChange={(_, v) => handleSkySettingCommit('rayleigh', v)}
            onPreview={(v) => handleSkySettingPreview('rayleigh', v)}
            step={0.1}
          />
          <DraggableAxisInput
            label="Độ Sương Mù"
            value={skySettings.mieCoefficient}
            onChange={(_, v) => handleSkySettingCommit('mieCoefficient', v)}
            onPreview={(v) => handleSkySettingPreview('mieCoefficient', v)}
            step={0.001}
          />
          <DraggableAxisInput
            label="Hướng Ánh Sáng"
            value={skySettings.mieDirectionalG}
            onChange={(_, v) => handleSkySettingCommit('mieDirectionalG', v)}
            onPreview={(v) => handleSkySettingPreview('mieDirectionalG', v)}
            step={0.01}
          />
        </>
      )}
      {skySettingMode === 'file' && (
        <>
          <select onChange={(e) => {
            setSkySettings(prev => ({ ...prev, ambientColor: "#ffffff", exposure: 1.2 }));
            setHdri(e.target.value)}} 
          value={hdri}>
            {glbTextureList.map((hdri) => (
              <option key={hdri.id} value={hdri.alb}>
                {hdri.title}
              </option>
            ))}
          </select>
        </>
      )}
      {skySettingMode === 'preset' && (
        <>
          <select
            value={hdri || ""}
            onChange={(e) => {
              setSkySettings(prev => ({ ...prev, ambientColor: "#ffffff", exposure: 1.2 }));
              setHdri(e.target.value);
            }}
          >
            {hdriOptions.length === 0 ? (
              <option value="" disabled>
                Đang tải preset...
              </option>
            ) : (
              hdriOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))
            )}
          </select>
        </>
      )}

      <DraggableAxisInput
        label="Độ Sáng Tổng Thể"
        value={skySettings.exposure}
        onChange={(_, v) => handleSkySettingCommit('exposure', v)}
        onPreview={(v) => handleSkySettingPreview('exposure', v, { autoSwitchToSky: false })}
        step={0.01}
      />

      <div className="setting-group-color">
        <label>Màu tổng thể:</label>
        <ColorInput
          value={skySettings.ambientColor || "#ffffff"}
          onPreview={(v) => handleSkySettingPreview('ambientColor', v, { autoSwitchToSky: false })}
          onChange={(oldValue, newValue) => handleSkySettingCommit('ambientColor', newValue)}
        />
      </div>
    </div>
  );

  const renderGroundSettings = () => (
    <div>
      <div>
        <select
          id="groundSettingMode"
          value={groundSettingMode}
          onChange={(e) => {
            const mode = e.target.value;
            setGroundSettingMode(mode);

            if (mode === 'preset') {
              return;
            } else if (mode === 'file') {
              return;
            } else if (mode === 'ground') {
              return;
            }
          }}
        >
          <option value="ground">Cài Đặt Tự Động</option>
          <option value="preset">Sử Dụng Mẫu Có Sẵn</option>
        </select>
      </div>
      
      {groundSettingMode === "ground" && (
        <>
          <DraggableAxisInput
            label="Blur X"
            value={groundSettings.blur[0]}
            onChange={(_, v) => handleGroundSettingCommit('blur', [v, groundSettingsOriginalRef.current.blur?.[1] ?? groundSettings.blur[1]])}
            onPreview={(v) => handleGroundSettingPreview('blur', [v, groundSettings.blur[1]])}
            step={1}
          />
          <DraggableAxisInput
            label="Blur Y"
            value={groundSettings.blur[1]}
            onChange={(_, v) => handleGroundSettingCommit('blur', [groundSettingsOriginalRef.current.blur?.[0] ?? groundSettings.blur[0], v])}
            onPreview={(v) => handleGroundSettingPreview('blur', [groundSettings.blur[0], v])}
            step={1}
          />
          <DraggableAxisInput
            label="Resolution"
            value={groundSettings.resolution}
            onChange={(_, v) => handleGroundSettingCommit('resolution', v)}
            onPreview={(v) => handleGroundSettingPreview('resolution', v)}
            step={1}
          />
          <DraggableAxisInput
            label="Mix Blur"
            value={groundSettings.mixBlur}
            onChange={(_, v) => handleGroundSettingCommit('mixBlur', v)}
            onPreview={(v) => handleGroundSettingPreview('mixBlur', v)}
            step={0.01}
          />
          <DraggableAxisInput
            label="Mix Strength"
            value={groundSettings.mixStrength}
            onChange={(_, v) => handleGroundSettingCommit('mixStrength', v)}
            onPreview={(v) => handleGroundSettingPreview('mixStrength', v)}
            step={0.1}
          />
          <DraggableAxisInput
            label="Roughness"
            value={groundSettings.roughness}
            onChange={(_, v) => handleGroundSettingCommit('roughness', v)}
            onPreview={(v) => handleGroundSettingPreview('roughness', v)}
            step={0.01}
          />
          <DraggableAxisInput
            label="Depth Scale"
            value={groundSettings.depthScale}
            onChange={(_, v) => handleGroundSettingCommit('depthScale', v)}
            onPreview={(v) => handleGroundSettingPreview('depthScale', v)}
            step={0.01}
          />
          <DraggableAxisInput
            label="Min Depth Threshold"
            value={groundSettings.minDepthThreshold}
            onChange={(_, v) => handleGroundSettingCommit('minDepthThreshold', v)}
            onPreview={(v) => handleGroundSettingPreview('minDepthThreshold', v)}
            step={0.01}
          />
          <DraggableAxisInput
            label="Max Depth Threshold"
            value={groundSettings.maxDepthThreshold}
            onChange={(_, v) => handleGroundSettingCommit('maxDepthThreshold', v)}
            onPreview={(v) => handleGroundSettingPreview('maxDepthThreshold', v)}
            step={0.01}
          />
          <DraggableAxisInput
            label="Metalness"
            value={groundSettings.metalness}
            onChange={(_, v) => handleGroundSettingCommit('metalness', v)}
            onPreview={(v) => handleGroundSettingPreview('metalness', v)}
            step={0.01}
          />
          <ColorInput
            value={groundSettings.color}
            onPreview={(v) => handleGroundSettingPreview('color', v)}
            onChange={(oldValue, newValue) => handleGroundSettingCommit('color', newValue)}
          />
        </>
      )}
      {groundSettingMode === "file" && (
        <>
          <input
            type="file"
            accept=".jpg, .png"
            onChange={(e) => {
              const file = e.target.files[0];
              setGroundTexture(prev => ({
                ...prev,
                image: `/groundTexture/${file.title}`
              }));
            }}
          />
        </>
      )}

      {groundSettingMode === "preset" && (
        <>
          <select
            value={groundTexture.id}
            onChange={(e) => {
              const selectedId = e.target.value;
              const selectedTexture = groundTextureList.find(frame => frame.id === selectedId);

              if (selectedTexture) {
                setGroundTexture(prev => ({
                  ...prev,
                  id: selectedTexture.id,
                  alb: selectedTexture.alb,
                  nor: selectedTexture.nor,
                  orm: selectedTexture.orm,
                }));
              }
            }}
            className="ground-settings-select"
          >
            {groundTextureList.map((frame) => (
              <option key={frame.id} value={frame.id}>
                {frame.title}
              </option>
            ))}
          </select>
          <ColorInput
            value={groundSettings.color}
            onPreview={(v) => handleGroundSettingPreview('color', v)}
            onChange={(oldValue, newValue) => handleGroundSettingCommit('color', newValue)}
          />
        </>
      )}
    </div>
  );

  const renderSceneSettings = () => {
    return (
      <div>
        {/* Post-process Section */}
        <div className="setting-section">
          <h3 className="setting-section-title">Hậu xử lý</h3>
          
          <div className="debug-setting">
            <label className="debug-setting-label">
              <input
                type="checkbox"
                checked={bloomSettings?.enabled || false}
                onChange={(e) => {
                  // For checkbox, commit directly with undo support
                  updateBloomSettingWithUndo({ ...bloomSettings, enabled: e.target.checked });
                }}
                className="debug-setting-checkbox"
              />
              Hiệu ứng Bloom
            </label>
            <div className="debug-setting-description">
              Bật hiệu ứng hậu xử lý Bloom cho các vật thể phát sáng và vật liệu phát sáng.
            </div>
          </div>

          {bloomSettings?.enabled && (
            <>
              <DraggableAxisInput
                label="Luminance Threshold"
                value={bloomSettings?.luminanceThreshold || 1.0}
                onChange={(_, v) => handleBloomSettingCommit('luminanceThreshold', v)}
                onPreview={(v) => handleBloomSettingPreview('luminanceThreshold', v)}
                step={0.1}
              />
              <DraggableAxisInput
                label="Luminance Smoothing"
                value={bloomSettings?.luminanceSmoothing || 0.9}
                onChange={(_, v) => handleBloomSettingCommit('luminanceSmoothing', v)}
                onPreview={(v) => handleBloomSettingPreview('luminanceSmoothing', v)}
                step={0.01}
              />
              <DraggableAxisInput
                label="Intensity"
                value={bloomSettings?.intensity || 1.5}
                onChange={(_, v) => handleBloomSettingCommit('intensity', v)}
                onPreview={(v) => handleBloomSettingPreview('intensity', v)}
                step={0.1}
              />
            </>
          )}
        </div>

        {/* Background Audio Section */}
        <div className="setting-section">
          <h3 className="setting-section-title">
            Âm Thanh Nền
            {backgroundAudioLoading && (
              <span className="loading-spinner" style={{ marginLeft: '8px' }}></span>
            )}
          </h3>
          
          <div className="setting-group">
            <label>Âm Thanh Nền Lặp Lại:</label>
            <div style={{ position: 'relative' }}>
              <select
                value={backgroundAudio}
                onChange={(e) => {
                  const newAudio = e.target.value;
                  if (handleBackgroundAudioChange) {
                    handleBackgroundAudioChange(newAudio);
                  } else {
                    // Fallback to original handler
                    onBackgroundAudioChange(newAudio);
                  }
                }}
                style={{ 
                  padding: '8px', 
                  borderRadius: '4px', 
                  width: '100%',
                  opacity: backgroundAudioLoading ? 0.7 : 1,
                  cursor: backgroundAudioLoading ? 'wait' : 'pointer'
                }}
                disabled={backgroundAudioLoading}
              >
                <option value="">Không có âm thanh nền</option>
                {audios.map((audio) => (
                  <option key={audio.id} value={audio.file_url}>
                    {audio.title || audio.original_filename || audio.file_url.split('/').pop()}
                  </option>
                ))}
              </select>
              {backgroundAudioLoading && (
                <div style={{
                  position: 'absolute',
                  right: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  pointerEvents: 'none'
                }}>
                  <div className="audio-loading-dot"></div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderObjectSettings = () => {
    // If no object is selected, show default message
    if (!selectedId || selectedId === "null") {
      return (
        <div className="object-settings-empty">
          <p>Chọn một vật thể để xem thông tin của nó</p>
        </div>
      );
    }

    // If object is selected, show settings without title
    return (
      <div>
        {editableFields.map(fieldConfig => {
          const value = currentTransform[fieldConfig.field];
          
          if (fieldConfig.type === 'vector3' && Array.isArray(value)) {
            return (
              <div className="setting-group" key={fieldConfig.field}>
                <label>{fieldConfig.label}:</label>
                {(fieldConfig.subFields ?? [0, 1, 2]).map(idx => (
                  <DraggableAxisInput
                    key={`${fieldConfig.field}-${idx}`}
                    label={['X', 'Y', 'Z'][idx]}
                    value={value[idx]}
                    onPreview={(v) => handleTransformPreview(fieldConfig.field, v, idx)}
                    onChange={(start, end) => handleTransformCommit(fieldConfig.field, start, end, idx)}
                    step={fieldConfig.step}
                    suffix={fieldConfig.suffix}
                  />
                ))}
              </div>
            );
          } else if (fieldConfig.type === 'color') {
            return (
              <div className="setting-group-color" key={fieldConfig.field}>
                <label>{fieldConfig.label}:</label>
                <ColorInput
                  value={value || '#ffffff'}
                  onPreview={(v) => handleTransformPreview(fieldConfig.field, v)}
                  onChange={(oldValue, newValue) => {
                    handleTransformCommit(fieldConfig.field, oldValue || '#ffffff', newValue);
                  }}
                />
              </div>
            );
          } else if (fieldConfig.type === 'dimension') {
            return (
              <div className="setting-group" key={fieldConfig.field}>
                <label>{fieldConfig.label}:</label>
                <DraggableAxisInput
                  label={fieldConfig.label}
                  value={value || 0}
                  onPreview={(v) => handleTransformPreview(fieldConfig.field, v)}
                  onChange={(start, end) => handleTransformCommit(fieldConfig.field, start, end)}
                  step={fieldConfig.step}
                  suffix={fieldConfig.suffix}
                />
              </div>
            );
          } else if (fieldConfig.type === 'dropdown' && fieldConfig.field === "imageFrameId") {
          return (
            <select
              value={value || ''}
              onChange={(e) => {
                const oldValue = value || '';
                const newValue = e.target.value;
                handleTransformCommit(fieldConfig.field, oldValue, newValue);
              }}
              style={{ padding: '5px', borderRadius: '4px', width: '100%' }}
            >
              {imageFrameList.map((frame) => (
                <option key={frame.id} value={frame.id}>
                  {frame.name}
                </option>
              ))}
            </select>
          );
        } else if (fieldConfig.type === 'dropdown' && fieldConfig.field === "wallTextureId") {
          return (
            <select
              value={currentTransform.albedo}
              onChange={(e) => {
                  const oldAlbedo = currentTransform.albedo;
                  const selectedAlb = e.target.value;
                  const selectedTexture = wallTextureList.find(frame => frame.alb === selectedAlb);

                  if (selectedTexture) {
                    handleTransformCommit("albedo", oldAlbedo, selectedTexture.alb);
                    handleTransformCommit("normal", currentTransform.normal, selectedTexture.nor);
                    handleTransformCommit("orm", currentTransform.orm, selectedTexture.orm);
                  }
                }}
              style={{ padding: '5px', borderRadius: '4px', width: '100%' }}
            >
              {wallTextureList.map((frame) => (
                <option key={frame.id} value={frame.alb}>
                  {frame.title}
                </option>
              ))}
            </select>
          );
        } else if (fieldConfig.type === 'dropdown' && fieldConfig.field === "audio") {
          return (
            <div className="setting-group" key={fieldConfig.field}>
              <label>{fieldConfig.label}:</label>
              <select
                value={value || ''}
                onChange={(e) => {
                  const oldValue = value || '';
                  const newValue = e.target.value;
                  handleTransformCommit(fieldConfig.field, oldValue, newValue);
                }}
                style={{ padding: '5px', borderRadius: '4px', width: '100%' }}
              >
                <option value="">No Audio</option>
                {uploadedAudioFiles.map((audio) => (
                  <option key={audio.id} value={audio.src}>
                    {audio.title || audio.src.split('/').pop()}
                  </option>
                ))}
              </select>
            </div>
          );
        } else if (fieldConfig.type === 'boolean') {
          return (
            <div className="setting-group" key={fieldConfig.field}>
              <label>{fieldConfig.label}:</label>
              <input
                type="checkbox"
                checked={!!value} 
                onChange={(e) => {
                  const oldValue = !!value;
                  const newValue = e.target.checked;
                  handleTransformCommit(fieldConfig.field, oldValue, newValue);
                }}
              />
            </div>
          );
        } else if (typeof value === 'number') {
            return (
              <div className="setting-group" key={fieldConfig.field}>
                <label>{fieldConfig.label}:</label>
                <DraggableAxisInput
                  label={fieldConfig.label}
                  value={value}
                  onPreview={(v) => handleTransformPreview(fieldConfig.field, v)}
                  onChange={(start, end) => handleTransformCommit(fieldConfig.field, start, end)}
                  step={fieldConfig.step}
                  suffix={fieldConfig.suffix}
                />
              </div>
            );
          } else if (fieldConfig.type === 'readonly') {
            // Handle readonly fields for tour markers
            let displayValue = value;
            if (fieldConfig.field === 'linkedImage' && currentObject.imageId) {
              // Find the linked image and show its title
              const linkedImage = images.find(img => img.id === currentObject.imageId);
              displayValue = linkedImage ? linkedImage.title || linkedImage.alt || 'Untitled Image' : 'No Image Found';
            } else if (fieldConfig.field === 'audio') {
              displayValue = value ? `Audio: ${value.split('/').pop()}` : 'No Audio';
            } else if (fieldConfig.field === 'position' && Array.isArray(value)) {
              displayValue = `X: ${value[0]?.toFixed(2) || 0}, Y: ${value[1]?.toFixed(2) || 0}, Z: ${value[2]?.toFixed(2) || 0}`;
            }
            
            return (
              <div className="setting-group" key={fieldConfig.field}>
                <label>{fieldConfig.label}:</label>
                <div style={{ 
                  padding: '8px', 
                  background: '#f5f5f5', 
                  borderRadius: '4px', 
                  color: '#666',
                  fontStyle: 'italic'
                }}>
                  {displayValue || 'Not set'}
                </div>
              </div>
            );
          } else {
            return null;
          }
        })}
        
        {/* Image description toggle for image objects */}
        {currentObject && currentObject.type === 'image' && (
          <div className="image-settings-section">
            <div className="debug-setting">
              <label className="debug-setting-label">
                <input
                  type="checkbox"
                  checked={currentTransform.showImageDescription ?? true}
                  onChange={(e) => {
                    const oldValue = currentTransform.showImageDescription ?? true;
                    const newValue = e.target.checked;
                    handleTransformCommit('showImageDescription', oldValue, newValue);
                  }}
                  className="debug-setting-checkbox"
                />
                Hiển Thị Mô Tả Hình Ảnh
              </label>
            </div>
          </div>
        )}
      </div>
    );
  };

  const [newImage, setNewImage] = useState({ src: '', alt: '', title: '', description: '' });

  //State for edit selected model
  const [currentTransform, setCurrentTransform] = useState({});
  const [editableFields, setEditableFields] = useState([]);

  const currentObject = objects.find(obj => obj.id === selectedId) || 
                        tourMarkers.find(marker => marker.id === selectedId);

  // Check if the current object is a tour marker
  const isTourMarker = tourMarkers.some(marker => marker.id === selectedId);

  useEffect(() => {
    if (currentObject) {
      // Set up currentTransform with enhanced data for tour markers
      if (isTourMarker) {
        let enhancedTransform = { 
          ...currentObject,
          // Ensure required fields exist with proper defaults
          position: currentObject.position || [0, 0, 0],
          rotation: currentObject.rotation || [0, 0, 0],
          audio: currentObject.audio
        };

        // For image tour markers, calculate initial position if not present
        if (currentObject.type === 'image' && currentObject.imageId && !currentObject.position) {
          const linkedImage = objects.find(obj => obj.id === currentObject.imageId);
          if (linkedImage) {
            // Calculate position 2 units in front of the linked image
            const calculatedPosition = calculateImageMarkerPosition(linkedImage, objects);
            enhancedTransform.position = calculatedPosition;
            
            // Store this calculated position in the tour marker for future use
            if (onUpdateTourMarkers && selectedId) {
              const updatedMarkers = tourMarkers.map(marker => 
                marker.id === selectedId 
                  ? { ...marker, position: calculatedPosition }
                  : marker
              );
              onUpdateTourMarkers(updatedMarkers);
            }
          } else {
            // If no linked image found in objects, check in images array
            const linkedImageData = images.find(img => img.id === currentObject.imageId);
            if (linkedImageData) {
              // Images might not have position, so use default
              enhancedTransform.position = [0, 1.5, 0];
            }
          }
        }

        // Ensure position is always a valid array
        if (!Array.isArray(enhancedTransform.position)) {
          enhancedTransform.position = [0, 0, 0];
        }

        setCurrentTransform(enhancedTransform);
      } else {
        // Ensure default values for image objects
        const objectWithDefaults = { 
          ...currentObject,
          canvasColor: currentObject.canvasColor || 'white',
          frameColor: currentObject.frameColor || 'white',
          showImageDescription: currentObject.showImageDescription ?? true
        };

        // Calculate width and height for image objects
        if (currentObject.type === "image") {
  // metadata dạng: "NGANG x CAO" (cm)
  const rawSize = currentObject.description?.kich_thuoc_trong_khong_gian || "";
  const parts = rawSize.split(/x|×/i).map(s => Number(s.trim()));

  // chiều ngang (trước x), chiều cao (sau x) tính theo mét
  let ngang = 1, cao = 1;

  if (parts.length >= 2) {
    ngang = (parts[0] || 100) / 100; // cm → m
    cao   = (parts[1] || 100) / 100; // cm → m
  }

  const scale = currentObject.scale?.[1] ?? 1;

  // height = Chiều ngang, width = Chiều cao (theo label đang dùng)
  objectWithDefaults.height = ngang * scale; // Chiều ngang
  objectWithDefaults.width  = cao   * scale; // Chiều cao
}

        setCurrentTransform(objectWithDefaults);
      }

      // Set editable fields based on object type
      if (isTourMarker) {
        // Handle tour markers - check if it's a camera or image marker
        const isImageMarker = currentObject.type === 'image';
        if (isImageMarker) {
          // Image Tour Marker - Position (X,Z only) and Audio only
          setEditableFields([
            { field: 'position', label: 'Position', type: 'vector3', step: 0.01, suffix: 'm', subFields: [0, 2] }, // Hide Y position
            { field: 'audio', label: 'Audio', type: 'dropdown' },
          ]);
        } else {
          // Camera Tour Marker - Position (X,Z only), Rotation (Y only), and Audio
          setEditableFields([
            { field: 'position', label: 'Position', type: 'vector3', step: 0.01, suffix: 'm', subFields: [0, 2] }, // Hide Y position
            { field: 'rotation', label: 'Rotation', type: 'vector3', step: 0.1, suffix: '°', subFields: [1] }, // Hide X,Z rotation, show only Y
            { field: 'audio', label: 'Audio', type: 'dropdown' },
          ]);
        }
      } else if (currentObject.type === 'spawn') {
        setEditableFields([
          { field: 'position', label: 'Position', type: 'vector3', step: 0.01, suffix: 'm', subFields: [0, 2] },
        ]);
      } else if (currentObject.type === 'spotLight') {
        setEditableFields([
          { field: 'position', label: 'Position', type: 'vector3', step: 0.01, suffix: 'm' },
          { field: 'rotation', label: 'Rotation', type: 'vector3', step: 0.1, suffix: '°' },
          { field: 'intensity', label: 'Intensity', type: 'number', step: 1 },
          { field: 'angle', label: 'Angle', type: 'number', step: 1, suffix: '°' },
          { field: 'penumbra', label: 'Penumbra', type: 'number', step: 0.01 },
          { field: 'color', label: 'Color', type: 'color' },
        ]);
        } else if (currentObject.type === 'image'){
          setEditableFields([
            { field: 'position', label: 'Position', type: 'vector3', step: 0.01, suffix: 'm' }, // Show all axes
            { field: 'rotation', label: 'Rotation', type: 'vector3', step: 0.1, suffix: '°', subFields: [1, 2] }, // Hide X-axis rotation, show Y,Z
            { field: 'scale', label: 'Scale', type: 'vector3', step: 0.1, subFields: [1] }, // Show only Y-axis scale
            { field: 'height', label: 'Chiều ngang', type: 'dimension', step: 0.01, suffix: 'm' },
            { field: 'width', label: 'Chiều cao', type: 'dimension', step: 0.01, suffix: 'm' },
            { field: 'imageFrameId', label: 'Khung tranh', type: 'dropdown' },
            { field: 'frameColor', label: 'Màu khung', type: 'color' },
            { field: 'canvasColor', label: 'Màu nền', type: 'color' },
          ]);
        } else {
          setEditableFields([
            { field: 'position', label: 'Position', type: 'vector3', step: 0.01, suffix: 'm' },
            { field: 'rotation', label: 'Rotation', type: 'vector3', step: 0.1, suffix: '°' },
            { field: 'scale', label: 'Scale', type: 'vector3', step: 0.01 },
            { field: 'wallTextureId', label: 'Texture', type: 'dropdown' },
            { field: 'transparent', label: 'Transparent', type: 'boolean' },
            { field: 'color', label: 'Color', type: 'color' },
          ]);
        }
    } else {
      setCurrentTransform({});
      setEditableFields([]);
    }
  }, [selectedId, objects, tourMarkers, images]);

  const handleMetaSave = async () => {
    try {
      if (!editingImage?.id) throw new Error("Thiếu ID ảnh để cập nhật");

      // Gọi API PUT update metadata
      const res = await updateMedia(editingImage.id, {
        alt: meta.alt?.trim() || "",
        title: meta.title?.trim() || "",
        description: meta.description?.trim() || "",
      });

      // Cập nhật lại ảnh trong danh sách
      setImages(prev =>
        prev.map(img =>
          img.id === editingImage.id
            ? {
                ...img,
                alt: meta.alt,
                title: meta.title,
                description: meta.description,
              }
            : img
        )
      );

      setEditingImage(null);
      setIsImageEditModalOpen(false);
    } catch (err) {
      console.error("Lỗi khi cập nhật metadata:", err);
      alert("Không thể cập nhật metadata: " + err.message);
    }
  };

  const handleAddImageSave = async (newImage) => {
    try {
      if (!newImage?.file) throw new Error("Thiếu file để upload");

      const tempUrl = URL.createObjectURL(newImage.file);

      //Hiển thị ảnh mới ngay trong UI (cache)
      const tempImage = {
        id: `temp-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
        src: tempUrl,
        alt: newImage.alt || "",
        title: newImage.title || "",
        description: newImage.description || "",
      };
      setImages((prev) => [...prev, tempImage]);

      await uploadMedia(
        newImage.file,
        newImage.tags || [],
        newImage.alt || "",
        newImage.title || "",
        newImage.description || ""
      );

      //Đóng modal
      setIsImageEditModalOpen(false);

    } catch (err) {
      console.error("Lỗi upload:", err);
      alert("Không thể upload ảnh: " + err.message);
    }
  };

  const handleAudioUpload = () => {
    audioFileInputRef.current?.click();
  };

  const handleAudioFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const tempUrl = URL.createObjectURL(file);
      const tempAudio = {
        id: `temp-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        file_url: tempUrl,
        original_filename: file.name,
        isTemp: true,
      };
      setAudios((prev) => [...prev, tempAudio]);

      //Gọi API upload thật
      const result = await uploadAudio(file);

      if (result && result.success) {
        setAudios((prev) =>
          prev.map((aud) =>
            aud.id === tempAudio.id
              ? { ...result, file_url: result.file_url || result.url }
              : aud
          )
        );
      } else {
        console.warn("Upload audio API returned no file_url", result);
        alert("Tải file thất bại — không có file_url");
        setAudios((prev) => prev.filter((a) => a.id !== tempAudio.id));
      }
    } catch (error) {
      console.error("Upload audio failed:", error);
      alert("Tải file âm thanh thất bại!");
    } finally {
      e.target.value = null; // reset input
    }
  };

  const handleAudioPreview = (audio) => {
    const url = audio.file_url;
    if (!url) return alert("Không có URL hợp lệ để phát");

    if (currentPlayingAudio === audio.id) {
      currentAudioRef.current?.pause();
      currentAudioRef.current = null;
      setCurrentPlayingAudio(null);
    } else {
      currentAudioRef.current?.pause();
      const audioEl = new Audio(url);
      audioEl.play();
      audioEl.onended = () => {
        currentAudioRef.current = null;
        setCurrentPlayingAudio(null);
      };
      currentAudioRef.current = audioEl;
      setCurrentPlayingAudio(audio.id);
    }
  };

  const handleAudioRemove = (audioId) => {
    // Stop audio if it's currently playing
    if (currentPlayingAudio === audioId && currentAudioRef.current) {
      currentAudioRef.current.pause();
      currentAudioRef.current = null;
      setCurrentPlayingAudio(null);
    }
    
    if (onRemoveAudio) {
      onRemoveAudio(audioId);
    }
  };

  useEffect(() => {
    if (selectedId) {
      // Store previous tab only if not already on object tab
      if (activeTab !== "object") {
        previousTabRef.current = activeTab;
      }
      setActiveTab("object");
      localStorage.setItem("toolboxActiveTab", "object");
    } else {
      // When deselecting, restore previous tab immediately if available
      if (previousTabRef.current) {
        const tabToRestore = previousTabRef.current;
        previousTabRef.current = null;
        setActiveTab(tabToRestore);
        localStorage.setItem("toolboxActiveTab", tabToRestore);
      }
    }
  }, [selectedId]);

  // Khi đổi tab manually -> clear object và clear previous tab reference
  useEffect(() => {
    localStorage.setItem("toolboxActiveTab", activeTab);
    if (activeTab !== "object") {
      setSelectedId(null);
      // Clear previous tab reference when manually changing tabs
      previousTabRef.current = null;
    }
  }, [activeTab]);

  useEffect(() => {
    if (activeSubTab) {
      localStorage.setItem('toolboxActiveSubTab', activeSubTab);
    }
  }, [activeSubTab]);

  // Explicit transform preview handler - updates visuals only, no commands
  const handleTransformPreview = (fieldName, value, subIndex = null) => {
    // First, update local state
    let updatedTransform;
    setCurrentTransform(prev => {
      let updated = { ...prev };

      // Update the specific field
      if (Array.isArray(prev[fieldName]) && subIndex !== null) {
        const arr = [...prev[fieldName]];
        arr[subIndex] = value;
        updated[fieldName] = arr;
      } else {
        updated[fieldName] = value;
      }

      // Handle image dimension calculations for preview
      if (prev.type === "image" && (fieldName === "width" || fieldName === "height")) {
        const rawSize = prev.description?.kich_thuoc_trong_khong_gian || "";
        const parts = rawSize.split(/x|\u00d7/i).map(s => Number(s.trim()));
        let ngang = 1, cao = 1;
        if (parts.length >= 2) {
          ngang = (parts[0] || 100) / 100;
          cao   = (parts[1] || 100) / 100;
        }

        if (fieldName === "width") {
          const scale = value / cao;
          updated.width  = value;
          updated.height = ngang * scale;
          updated.scale  = [1, scale, 1];
        }
        if (fieldName === "height") {
          const scale = value / ngang;
          updated.height = value;
          updated.width  = cao * scale;
          updated.scale  = [1, scale, 1];
        }
      }

      // Handle scale Y calculations for preview
      if (fieldName === "scale" && subIndex === 1) {
        const newScale = value;
        updated.scale = [1, newScale, 1];
        if (prev.type === "image") {
          const rawSize = prev.description?.kich_thuoc_trong_khong_gian || "";
          const parts = rawSize.split(/x|\u00d7/i).map(s => Number(s.trim()));
          let ngang = 1, cao = 1;
          if (parts.length >= 2) {
            ngang = (parts[0] || 100) / 100;
            cao   = (parts[1] || 100) / 100;
          }
          updated.height = ngang * newScale;
          updated.width  = cao   * newScale;
        }
      }

      updatedTransform = updated; // Store for use outside setState
      return updated;
    });

    // Then, apply preview update (moved outside setState to avoid render conflicts)
    const isSelectedTourMarker = tourMarkers.some(marker => marker.id === selectedId);
    if (isSelectedTourMarker) {
      // For tour markers, directly update without command
      if (onUpdateTourMarkers && selectedId && updatedTransform) {
        const updatedMarkers = tourMarkers.map(marker =>
          marker.id === selectedId
            ? { ...marker, [fieldName]: updatedTransform[fieldName] }
            : marker
        );
        onUpdateTourMarkers(updatedMarkers);
      }
    } else {
      // Use new dedicated preview function - NO COMMAND
      if (onTransformPreview && selectedId && updatedTransform) {
        onTransformPreview(selectedId, {
          position: updatedTransform.position,
          rotation: updatedTransform.rotation,
          scale: updatedTransform.scale,
          intensity: updatedTransform.intensity,
          color: updatedTransform.color,
          angle: updatedTransform.angle,
          penumbra: updatedTransform.penumbra,
          imageFrameId: updatedTransform.imageFrameId,
          frameColor: updatedTransform.frameColor,
          canvasColor: updatedTransform.canvasColor,
          albedo: updatedTransform.albedo,
          normal: updatedTransform.normal,
          orm: updatedTransform.orm,
          transparent: updatedTransform.transparent,
          width: updatedTransform.width,
          height: updatedTransform.height,
          showImageDescription: updatedTransform.showImageDescription,
        });
      }
    }
  };

  // Explicit transform commit handler - creates ONE command for undo/redo
  // Receives (startValue, endValue) from DraggableAxisInput
  const handleTransformCommit = (fieldName, startValue, endValue, subIndex = null) => {
    // Set flag to prevent duplicate commands
    isCommittingRef.current = true;
    // Build old and new transform objects based on the field that changed
    const buildTransformDelta = (fieldName, value, subIndex) => {
      const partial = {};
      if (Array.isArray(currentTransform[fieldName]) && subIndex !== null) {
        const arr = [...currentTransform[fieldName]];
        arr[subIndex] = value;
        partial[fieldName] = arr;
      } else {
        partial[fieldName] = value;
      }
      
      // Handle image dimension calculations
      if (currentTransform.type === "image" && (fieldName === "width" || fieldName === "height")) {
        const rawSize = currentTransform.description?.kich_thuoc_trong_khong_gian || "";
        const parts = rawSize.split(/x|\u00d7/i).map(s => Number(s.trim()));
        let ngang = 1, cao = 1;
        if (parts.length >= 2) {
          ngang = (parts[0] || 100) / 100;
          cao   = (parts[1] || 100) / 100;
        }

        if (fieldName === "width") {
          const scale = value / cao;
          partial.width  = value;
          partial.height = ngang * scale;
          partial.scale  = [1, scale, 1];
        }
        if (fieldName === "height") {
          const scale = value / ngang;
          partial.height = value;
          partial.width  = cao * scale;
          partial.scale  = [1, scale, 1];
        }
      }

      // Handle scale Y calculations
      if (fieldName === "scale" && subIndex === 1) {
        const newScale = value;
        partial.scale = [1, newScale, 1];
        if (currentTransform.type === "image") {
          const rawSize = currentTransform.description?.kich_thuoc_trong_khong_gian || "";
          const parts = rawSize.split(/x|\u00d7/i).map(s => Number(s.trim()));
          let ngang = 1, cao = 1;
          if (parts.length >= 2) {
            ngang = (parts[0] || 100) / 100;
            cao   = (parts[1] || 100) / 100;
          }
          partial.height = ngang * newScale;
          partial.width  = cao   * newScale;
        }
      }
      
      return partial;
    };

    const oldPartial = buildTransformDelta(fieldName, startValue, subIndex);
    const newPartial = buildTransformDelta(fieldName, endValue, subIndex);

    // Also update local state
    setCurrentTransform(prev => {
      let updated = { ...prev };
      if (Array.isArray(prev[fieldName]) && subIndex !== null) {
        const arr = [...prev[fieldName]];
        arr[subIndex] = endValue;
        updated[fieldName] = arr;
      } else {
        updated[fieldName] = endValue;
      }
      // Apply dimension calculations to local state too
      Object.assign(updated, newPartial);
      return updated;
    });

    // Commit with ONE command via dedicated commit function
    const isSelectedTourMarker = tourMarkers.some(marker => marker.id === selectedId);
    if (isSelectedTourMarker) {
      // For tour markers, use existing change handler
      if (onUpdateTourMarkers && selectedId) {
        const updatedMarkers = tourMarkers.map(marker =>
          marker.id === selectedId
            ? { ...marker, ...newPartial }
            : marker
        );
        onUpdateTourMarkers(updatedMarkers);
      }
    } else {
      // Use new dedicated commit function - creates ONE command
      if (onTransformCommit && selectedId) {
        onTransformCommit(selectedId, newPartial, oldPartial);
      }
    }
    
    // Reset commit flag
    isCommittingRef.current = false;
  };

  const handleFieldChange = (field, value, subIndex = null) => {
  setCurrentTransform(prev => {
    let updated = { ...prev };

    if (Array.isArray(prev[field]) && subIndex !== null) {
      // vector3: position, rotation, scale...
      const arr = [...prev[field]];
      arr[subIndex] = value;
      updated[field] = arr;
    } else {
      // scalar: intensity, angle, penumbra, color, frameColor, canvasColor...
      updated[field] = value;
    }

if (prev.type === "image" && (field === "width" || field === "height")) {
  // đọc kích thước thật từ metadata: "NGANG x CAO" (cm)
  const rawSize = prev.description?.kich_thuoc_trong_khong_gian || "";
  const parts = rawSize.split(/x|×/i).map(s => Number(s.trim()));

  let ngang = 1, cao = 1;

  if (parts.length >= 2) {
    ngang = (parts[0] || 100) / 100; // m
    cao   = (parts[1] || 100) / 100; // m
  }

  if (field === "width") {
    // width = Chiều cao → scale theo chiều CAO (sau chữ x)
    const scale = value / cao;
    updated.width  = value;          // Chiều cao
    updated.height = ngang * scale;  // Chiều ngang
    updated.scale  = [1, scale, 1];
  }

  if (field === "height") {
    // height = Chiều ngang → scale theo chiều NGANG (trước chữ x)
    const scale = value / ngang;
    updated.height = value;         // Chiều ngang
    updated.width  = cao * scale;   // Chiều cao
    updated.scale  = [1, scale, 1];
  }
}

    if (field === "scale" && subIndex === 1) {
  const newScale = value;
  updated.scale = [1, newScale, 1];

  if (prev.type === "image") {
    const rawSize = prev.description?.kich_thuoc_trong_khong_gian || "";
    const parts = rawSize.split(/x|×/i).map(s => Number(s.trim()));

    let ngang = 1, cao = 1;

    if (parts.length >= 2) {
      ngang = (parts[0] || 100) / 100;
      cao   = (parts[1] || 100) / 100;
    }

    // height = Chiều ngang, width = Chiều cao
    updated.height = ngang * newScale;
    updated.width  = cao   * newScale;
  }
}

    // ===== 4. ĐẨY RA SCENE / TOUR =====
    const isSelectedTourMarker = tourMarkers.some(marker => marker.id === selectedId);

    if (isSelectedTourMarker) {
      // Update tour marker
      if (onUpdateTourMarkers && selectedId) {
        const updatedMarkers = tourMarkers.map(marker =>
          marker.id === selectedId
            ? { ...marker, [field]: updated[field] }
            : marker
        );
        onUpdateTourMarkers(updatedMarkers);
      }
    } else {
      // Update object bình thường - check if field actually changed to prevent empty commands
      if (onTransformChange && selectedId && !isCommittingRef.current) {
        // Compare old vs new value to avoid empty commands
        let fieldChanged = false;
        if (Array.isArray(prev[field]) && subIndex !== null) {
          fieldChanged = prev[field][subIndex] !== value;
        } else {
          fieldChanged = prev[field] !== value;
        }
        
        // Only create command if the field actually changed
        if (fieldChanged) {
          onTransformChange(selectedId, {
            position: updated.position,
            rotation: updated.rotation,
            scale: updated.scale,
            intensity: updated.intensity,
            color: updated.color,
            angle: updated.angle,
            penumbra: updated.penumbra,
            imageFrameId: updated.imageFrameId,
            frameColor: updated.frameColor,
            canvasColor: updated.canvasColor,
            albedo: updated.albedo,
            normal: updated.normal,
            orm: updated.orm,
            transparent: updated.transparent,
            width: updated.width,
            height: updated.height,
            showImageDescription: updated.showImageDescription,
          });
        }
      }
    }

    return updated;
  });
};


  return (
    <div className={`toolbox ${isCollapsed ? 'collapsed' : ''}`}>
      {/* Main Tabs Sidebar */}
      <div className="toolbox-main-tabs">
        {/* Collapse/Expand Button */}
        <button
          className="menu-button"
          onClick={() => setIsCollapsed(!isCollapsed)}
          title={isCollapsed ? 'Expand' : 'Collapse'}
        >
          {isCollapsed ? <Menu size={24} /> : <X size={24} />}
        </button>
        
        {mainTabs.map((tab) => {
          const IconComponent = tab.icon;
          return (
            <button
              key={tab.id}
              className={`main-tab ${!isCollapsed && activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
              title={tab.label}
            >
              <div className={`main-tab-icon ${!isCollapsed && activeTab === tab.id ? 'active' : ''}`}>
                <IconComponent size={35} />
              </div>
              <div style={{ fontSize: '10px', marginTop: '4px'}}>{tab.label}</div>
            </button>
          );
        })}
      </div>

      {/* Content Area */}
      <div className="toolbox-content-area">
        {/* Subtabs */}
        {getSubTabs(activeTab).length > 0 && (
          <div className="toolbox-subtabs">
            {getSubTabs(activeTab).map((subTab) => (
              <button
                key={subTab.id}
                className={`subtab ${activeSubTab === subTab.id ? 'active' : ''}`}
                onClick={() => setActiveSubTab(subTab.id)}
              >
                {subTab.label}
              </button>
            ))}
          </div>
        )}

        {/* Main Content */}
        <div className="toolbox-main-content">
          {activeTab === 'objects' && renderObjectsContent()}
          {activeTab === 'object' && renderObjectContent()}
          {activeTab === 'settings' && renderSettingsContent()}
          {activeTab === 'tour' && renderTourContent()}
          {activeTab === 'debug' && renderDebugContent()}
        </div>
      </div>

      {showCreateArtwork && (
        <ArtworkCreateModal
          show={showCreateArtwork}
          onClose={() => setShowCreateArtwork(false)}
          onSuccess={async () => {
            const list = await getMediaList();
            setImages(list);
          }}
        />
      )}

      {showEditArtwork && editingArtwork && (
        <ArtworkEditModal
          show={showEditArtwork}
          image={editingArtwork}
          onClose={() => {
            setEditingArtwork(null);
            setShowEditArtwork(false);
          }}
          onSuccess={(updatedMeta) => {
            setImages(prev =>
              prev.map(img =>
                img.id === editingArtwork.id
                  ? { ...img, metadata: updatedMeta }
                  : img
              )
            );
          }}
        />
      )}
    </div>
  );
});

export default Toolbox;