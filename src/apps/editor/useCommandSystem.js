/**
 * React Hook for Command System integration
 * Provides easy access to undo/redo functionality in React components
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import {
  TransformObjectCommand,
  AddObjectCommand,
  DeleteObjectCommand,
  ReplaceImageCommand,
  SetAudioCommand,
  PasteObjectsCommand,
  TransformTourMarkerCommand,
  UpdateTourMarkerCommand,
  AddTourMarkerCommand,
  MoveTourMarkerCommand,
  DeleteTourMarkerCommand,
  BatchCommand,
  UpdateSkySettingsCommand,
  UpdateGroundSettingsCommand,
  UpdateBloomSettingsCommand,
  UpdateBackgroundAudioCommand
} from './CommandSystem';
import { useCommandManager } from './App';

/**
 * Hook to use the command system in React components
 * @param {Object} options - Configuration options
 * @param {Function} options.setObjs - State setter for objects array
 * @param {Function} options.onObjectsChange - Callback when objects change
 * @param {Function} options.onUpdateTourMarkers - Callback when tour markers change
 * @param {Array} options.tourMarkers - Current tour markers array
 * @param {Function} options.setSkySettings - Sky settings state setter
 * @param {Function} options.setGroundSettings - Ground settings state setter
 * @param {Function} options.setBloomSettings - Bloom settings state setter
 * @param {Function} options.setBackgroundAudio - Background audio state setter
 * @param {Object} options.blockTransformsRef - Ref to Set of object IDs that should block transform commands
 */
export function useCommandSystem({
  setObjs,
  onObjectsChange,
  onUpdateTourMarkers,
  tourMarkers = [],
  meshRefs,
  setSkySettings,
  setGroundSettings,
  setBloomSettings,
  setBackgroundAudio,
  blockTransformsRef
}) {
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  
  // Store refs for latest values to avoid stale closures
  const objsRef = useRef([]);
  const tourMarkersRef = useRef(tourMarkers);
  
  // Use commandManager from React Context
  const commandManager = useCommandManager();
  
  // Track initialization state to prevent commands during scene setup
  // Start as TRUE to block commands until initialization is complete
  const initializationRef = useRef(true);
  
  // Update refs when values change
  useEffect(() => {
    tourMarkersRef.current = tourMarkers;
  }, [tourMarkers]);
  
  // Subscribe to command manager updates
  useEffect(() => {
    if (!commandManager) return;
    
    const unsubscribe = commandManager.subscribe(({ canUndo, canRedo }) => {
      setCanUndo(canUndo);
      setCanRedo(canRedo);
    });
    
    return unsubscribe;
  }, [commandManager]);
  
  // Create context object that commands will use
  const createContext = useCallback(() => ({
    // Get current objects state (synchronous)
    getCurrentObjects: () => {
      let currentObjects = [];
      setObjs(prev => {
        currentObjects = [...prev]; // Create a copy
        return prev; // Don't change anything
      });
      return currentObjects;
    },
    
    // Apply transform to an object
    applyTransform: (objectId, transform) => {
      setObjs(prev => {
        const updated = prev.map(obj =>
          obj.id === objectId
            ? { ...obj, ...transform }
            : obj
        );
        onObjectsChange?.(updated);
        return updated;
      });
    },
    
    // Add a single object
    addObject: (newObject, parentId = null, childField = 'children') => {
      setObjs(prev => {
        let updated = [...prev, newObject];
        
        if (parentId) {
          updated = updated.map(obj =>
            obj.id === parentId
              ? { ...obj, [childField]: [...(obj[childField] || []), newObject.id] }
              : obj
          );
        }
        
        onObjectsChange?.(updated);
        return updated;
      });
    },
    
    // Remove a single object
    removeObject: (objectId, parentId = null, childField = 'children') => {
      setObjs(prev => {
        let updated = prev.filter(obj => obj.id !== objectId);
        
        if (parentId) {
          updated = updated.map(obj =>
            obj.id === parentId
              ? { ...obj, [childField]: (obj[childField] || []).filter(id => id !== objectId) }
              : obj
          );
        }
        
        // Clean up meshRefs
        if (meshRefs) {
          meshRefs.delete?.(objectId);
          delete meshRefs[objectId];
        }
        
        onObjectsChange?.(updated);
        return updated;
      });
    },
    
    // Delete multiple objects (for cascading deletes)
    deleteObjects: (objectIds) => {
      setObjs(prev => {
        const idsSet = new Set(objectIds);
        let updated = prev.filter(obj => !idsSet.has(obj.id));
        
        // Clean up children references
        updated = updated.map(obj => {
          let modified = { ...obj };
          if (modified.children) {
            modified.children = modified.children.filter(id => !idsSet.has(id));
          }
          if (modified.lightChild) {
            modified.lightChild = modified.lightChild.filter(id => !idsSet.has(id));
          }
          return modified;
        });
        
        // Clean up meshRefs
        if (meshRefs) {
          objectIds.forEach(id => {
            meshRefs.delete?.(id);
            delete meshRefs[id];
          });
        }
        
        onObjectsChange?.(updated);
        return updated;
      });
    },
    
    // Restore deleted objects
    restoreObjects: (objects, parentUpdates) => {
      setObjs(prev => {
        let updated = [...prev, ...objects];
        
        // Restore parent-child relationships
        if (parentUpdates) {
          parentUpdates.forEach(({ parentId, childField, childIds }) => {
            updated = updated.map(obj =>
              obj.id === parentId
                ? { ...obj, [childField]: [...(obj[childField] || []), ...childIds] }
                : obj
            );
          });
        }
        
        onObjectsChange?.(updated);
        return updated;
      });
    },
    
    // Add multiple objects at once
    addMultipleObjects: (newObjects) => {
      setObjs(prev => {
        const updated = [...prev, ...newObjects];
        onObjectsChange?.(updated);
        return updated;
      });
    },
    
    // Remove multiple objects
    removeMultipleObjects: (objectIds) => {
      setObjs(prev => {
        const idsSet = new Set(objectIds);
        const updated = prev.filter(obj => !idsSet.has(obj.id));
        
        // Clean up meshRefs
        if (meshRefs) {
          objectIds.forEach(id => {
            meshRefs.delete?.(id);
            delete meshRefs[id];
          });
        }
        
        onObjectsChange?.(updated);
        return updated;
      });
    },
    
    // Update image data on a frame
    updateImageData: (frameId, imageData) => {
      // Block transform commands for this frame to prevent duplicate commands
      // when Image component reloads and triggers onload/onTransformChange
      if (blockTransformsRef?.current) {
        blockTransformsRef.current.add(frameId);
        // Clear block after image has time to load
        setTimeout(() => {
          blockTransformsRef.current?.delete(frameId);
        }, 500);
      }
      
      setObjs(prev => {
        const updated = prev.map(obj =>
          obj.id === frameId
            ? { ...obj, ...imageData }
            : obj
        );
        onObjectsChange?.(updated);
        return updated;
      });
    },
    
    // Set audio on an image
    setAudio: (imageId, audioUrl) => {
      setObjs(prev => {
        const updated = prev.map(obj =>
          obj.id === imageId && obj.type === 'image'
            ? { ...obj, audio: audioUrl }
            : obj
        );
        onObjectsChange?.(updated);
        return updated;
      });
    },
    
    // Apply transform to tour marker
    applyTourMarkerTransform: (markerId, transform) => {
      const updatedMarkers = tourMarkersRef.current.map(marker =>
        marker.id === markerId
          ? { ...marker, ...transform }
          : marker
      );
      onUpdateTourMarkers?.(updatedMarkers);
    },
    
    // Update a tour marker (for audio, index changes, etc.)
    updateTourMarker: (markerId, newMarkerData) => {
      if (newMarkerData === null) {
        // Remove marker
        const updatedMarkers = tourMarkersRef.current.filter(m => m.id !== markerId);
        onUpdateTourMarkers?.(updatedMarkers);
      } else {
        // Check if marker exists
        const existingMarker = tourMarkersRef.current.find(m => m.id === markerId);
        if (existingMarker) {
          // Update existing marker
          const updatedMarkers = tourMarkersRef.current.map(marker =>
            marker.id === markerId ? { ...marker, ...newMarkerData } : marker
          );
          onUpdateTourMarkers?.(updatedMarkers);
        } else {
          // Add new marker
          const updatedMarkers = [...tourMarkersRef.current, newMarkerData];
          onUpdateTourMarkers?.(updatedMarkers);
        }
      }
    },
    
    // Get tour marker index
    getTourMarkerIndex: (markerId) => {
      return tourMarkersRef.current.findIndex(m => m.id === markerId);
    },
    
    // Add a tour marker
    addTourMarker: (newMarker) => {
      const updatedMarkers = [...tourMarkersRef.current, newMarker];
      onUpdateTourMarkers?.(updatedMarkers);
      
      // Also restore tempTourIndices if the callback is available
      if (newMarker && onUpdateTourMarkers?.restoreTempIndices) {
        onUpdateTourMarkers.restoreTempIndices(newMarker);
      }
    },
    
    // Add a tour marker at specific index (for undo operations)
    addTourMarkerAtIndex: (newMarker, index) => {
      const updatedMarkers = [...tourMarkersRef.current];
      // If index is valid, insert at that position, otherwise append
      if (index >= 0 && index <= updatedMarkers.length) {
        updatedMarkers.splice(index, 0, newMarker);
      } else {
        updatedMarkers.push(newMarker);
      }
      onUpdateTourMarkers?.(updatedMarkers);
      
      // Also restore tempTourIndices if the callback is available
      if (newMarker && onUpdateTourMarkers?.restoreTempIndices) {
        onUpdateTourMarkers.restoreTempIndices(newMarker);
      }
    },
    
    // Remove a tour marker
    removeTourMarker: (markerId) => {
      const markerToRemove = tourMarkersRef.current.find(m => m.id === markerId);
      const updatedMarkers = tourMarkersRef.current.filter(m => m.id !== markerId);
      onUpdateTourMarkers?.(updatedMarkers);
      
      // Also clean up tempTourIndices if the callback is available
      if (markerToRemove && onUpdateTourMarkers?.cleanupTempIndices) {
        onUpdateTourMarkers.cleanupTempIndices(markerToRemove);
      }
    },
    
    // TempTourIndices management functions
    getTempTourIndex: (itemId) => {
      // Access tempTourIndices through a callback if available
      return onUpdateTourMarkers?.getTempTourIndex?.(itemId) ?? null;
    },
    
    setTempTourIndex: (itemId, index) => {
      // Update tempTourIndices through a callback if available
      if (onUpdateTourMarkers?.setTempTourIndex) {
        onUpdateTourMarkers.setTempTourIndex(itemId, index);
      }
    },
    
    removeTourMarkerFromTemp: (itemId) => {
      // Remove from tempTourIndices through a callback if available
      if (onUpdateTourMarkers?.removeTourMarkerFromTemp) {
        onUpdateTourMarkers.removeTourMarkerFromTemp(itemId);
      }
    },
    
    // Move a tour marker from one index to another
    moveTourMarker: (itemId, fromIndex, toIndex) => {
      // Move marker in tempTourIndices through a callback if available
      if (onUpdateTourMarkers?.moveTourMarker) {
        onUpdateTourMarkers.moveTourMarker(itemId, fromIndex, toIndex);
      }
    },
    
    // Update sky settings
    updateSkySettings: (newSettings) => {
      if (setSkySettings) {
        setSkySettings(newSettings);
      }
    },
    
    // Update ground settings
    updateGroundSettings: (newSettings) => {
      if (setGroundSettings) {
        setGroundSettings(newSettings);
      }
    },
    
    // Update bloom settings
    updateBloomSettings: (newSettings) => {
      if (setBloomSettings) {
        setBloomSettings(newSettings);
      }
    },
    // Background audio context methods
    updateBackgroundAudio: (newAudio) => {
      if (setBackgroundAudio) {
        setBackgroundAudio(newAudio);
      }
    }
  }), [setObjs, onObjectsChange, onUpdateTourMarkers, meshRefs, setSkySettings, setGroundSettings, setBloomSettings, setBackgroundAudio]);
  
  // ============================================
  // COMMAND CREATION HELPERS
  // ============================================
  
  /**
   * Execute a transform on an object with undo support
   */
  const executeTransform = useCallback((objectId, oldTransform, newTransform) => {
    // Skip command recording during initialization
    if (initializationRef.current) {
      console.log('🚫 Skipping transform command during initialization:', objectId);
      return;
    }
    
    // Skip if transforms are identical (no actual change)
    if (JSON.stringify(oldTransform) === JSON.stringify(newTransform)) {
      console.log('🚫 Skipping empty transform command (no change):', objectId);
      return;
    }
    
    // Throttle rapid successive transform commands for the same object
    const now = Date.now();
    const throttleKey = `transform_${objectId}`;
    
    if (!window.commandThrottle) {
      window.commandThrottle = {};
    }
    
    if (window.commandThrottle[throttleKey] && (now - window.commandThrottle[throttleKey] < 100)) {
      console.log('🚫 Throttling transform command for:', objectId);
      return;
    }
    
    window.commandThrottle[throttleKey] = now;
    
    // Debug: Log transform command execution with stack trace
    if (process.env.NODE_ENV === 'development') {
      console.log('🔧 Transform Command Executed:', {
        objectId,
        oldTransform,
        newTransform,
        stack: new Error().stack
      });
    }
    
    const context = createContext();
    const command = new TransformObjectCommand(context, objectId, oldTransform, newTransform);
    commandManager?.execute(command);
    
    console.log('✅ Command recorded successfully - Undo stack length:', commandManager?.undoStack?.length);
  }, [createContext, commandManager]);
  
  /**
   * Execute object addition with undo support
   */
  const executeAddObject = useCallback((newObject, parentId = null, childField = 'children') => {
    const context = createContext();
    
    // Skip command recording during initialization but still create the object
    if (initializationRef.current) {
      context.addObject(newObject, parentId, childField);
      return;
    }
    
    const command = new AddObjectCommand(context, newObject, parentId, childField);
    commandManager?.execute(command);
  }, [createContext, commandManager]);
  
  /**
   * Execute object deletion with undo support
   * @param {string} objectId - ID of object to delete
   * @param {Array} currentObjs - Current objects array
   */
  const executeDeleteObject = useCallback((objectId, currentObjs) => {
    // Skip command recording during initialization
    if (initializationRef.current) {
      console.log('🚫 Skipping delete object command during initialization:', objectId);
      return;
    }
    const obj = currentObjs.find(o => o.id === objectId);
    if (!obj) return;
    
    const context = createContext();
    
    // Helper function to collect all object IDs recursively
    // Searches both via children/lightChild arrays AND via parent property
    const collectIdsToDelete = (id, acc = []) => {
      if (acc.includes(id)) return acc; // Prevent duplicates
      acc.push(id);
      const targetObj = currentObjs.find(o => o.id === id);
      
      // Method 1: Check children array
      if (targetObj?.children?.length > 0) {
        targetObj.children.forEach(childId => collectIdsToDelete(childId, acc));
      }
      // Method 2: Check lightChild array
      if (targetObj?.lightChild?.length > 0) {
        targetObj.lightChild.forEach(childId => collectIdsToDelete(childId, acc));
      }
      // Method 3: Find objects that have this object as their parent (reverse lookup)
      currentObjs.forEach(childObj => {
        if (childObj.parent === id && !acc.includes(childObj.id)) {
          collectIdsToDelete(childObj.id, acc);
        }
      });
      
      return acc;
    };
    
    // Collect ALL object IDs to delete (including all nested children)
    const idsToDelete = collectIdsToDelete(objectId);
    const allObjectsToDelete = currentObjs.filter(obj => idsToDelete.includes(obj.id));
    
    // Find tour markers linked to any of the deleted objects (images specifically)
    const linkedTourMarkers = tourMarkersRef.current.filter(marker => {
      return idsToDelete.includes(marker.imageId) || idsToDelete.includes(marker.itemId);
    });

    // If there are linked tour markers, create a batch command
    if (linkedTourMarkers.length > 0) {
      const commands = [];
      
      // Add tour marker deletion commands
      linkedTourMarkers.forEach(marker => {
        commands.push(new DeleteTourMarkerCommand(context, marker));
      });
      
      // Add object deletion command
      commands.push(new DeleteObjectCommand(context, objectId, allObjectsToDelete));
      
      // Build Vietnamese description based on object type
      const typeMatch = objectId.match(/^([a-zA-Z]+)-/);
      const objectType = typeMatch ? typeMatch[1].toLowerCase() : 'object';
      const typeMap = {
        'wall': 'tường',
        'image': 'hình ảnh',
        'light': 'đèn',
        'spawn': 'điểm xuất hiện',
        'physic': 'mặt phẳng vật lý',
        'glb': 'mô hình 3D'
      };
      const typeName = typeMap[objectType] || 'đối tượng';
      const description = linkedTourMarkers.length > 0 
        ? `Xóa ${typeName} và ${linkedTourMarkers.length} điểm tour liên quan`
        : `Xóa ${typeName}`;
      
      const batchCommand = new BatchCommand(commands, description);
      commandManager?.execute(batchCommand);
    } else {
      const command = new DeleteObjectCommand(context, objectId, allObjectsToDelete);
      commandManager?.execute(command);
    }
  }, [createContext, commandManager]);
  
  /**
   * Execute image replacement with undo support
   */
  const executeReplaceImage = useCallback((frameId, oldImageData, newImageData) => {
    // Skip command recording during initialization
    if (initializationRef.current) {
      console.log('🚫 Skipping replace image command during initialization:', frameId);
      return;
    }
    
    // Debug: Log image replacement
    if (process.env.NODE_ENV === 'development') {
      console.log('🖼️ Replace Image Command Executed:', {
        frameId,
        oldImageData,
        newImageData,
        stack: new Error().stack
      });
    }
    
    const context = createContext();
    const command = new ReplaceImageCommand(context, frameId, oldImageData, newImageData);
    commandManager?.execute(command);
  }, [createContext, commandManager]);
  
  /**
   * Execute audio assignment with undo support
   */
  const executeSetAudio = useCallback((imageId, oldAudioUrl, newAudioUrl) => {
    // Skip command recording during initialization
    if (initializationRef.current) {
      console.log('🚫 Skipping set audio command during initialization:', imageId);
      return;
    }
    
    const context = createContext();
    const command = new SetAudioCommand(context, imageId, oldAudioUrl, newAudioUrl);
    commandManager?.execute(command);
  }, [createContext, commandManager]);
  
  /**
   * Execute paste operation with undo support
   */
  const executePaste = useCallback((newObjects) => {
    // Skip command recording during initialization
    if (initializationRef.current) {
      console.log('🚫 Skipping paste command during initialization');
      return;
    }
    
    const context = createContext();
    const command = new PasteObjectsCommand(context, newObjects);
    commandManager?.execute(command);
  }, [createContext, commandManager]);
  
  /**
   * Execute tour marker transform with undo support
   */
  const executeTransformTourMarker = useCallback((markerId, oldTransform, newTransform) => {
    // Skip command recording during initialization
    if (initializationRef.current) {
      console.log('🚫 Skipping tour marker transform command during initialization:', markerId);
      return;
    }
    
    // Skip if transforms are identical (no actual change)
    if (JSON.stringify(oldTransform) === JSON.stringify(newTransform)) {
      console.log('🚫 Skipping empty tour marker transform command (no change):', markerId);
      return;
    }
    
    const context = createContext();
    const command = new TransformTourMarkerCommand(context, markerId, oldTransform, newTransform);
    commandManager?.execute(command);
  }, [createContext, commandManager]);
  
  /**
   * Execute tour marker update with undo support (for audio, index changes)
   */
  const executeUpdateTourMarker = useCallback((markerId, oldMarker, newMarker) => {
    // Skip command recording during initialization
    if (initializationRef.current) {
      console.log('🚫 Skipping tour marker update command during initialization:', markerId);
      return;
    }
    
    // Skip if markers are identical (no actual change)
    if (JSON.stringify(oldMarker) === JSON.stringify(newMarker)) {
      console.log('🚫 Skipping empty tour marker update command (no change):', markerId);
      return;
    }
    
    const context = createContext();
    const command = new UpdateTourMarkerCommand(context, markerId, oldMarker, newMarker);
    commandManager?.execute(command);
  }, [createContext, commandManager]);
  
  /**
   * Execute tour marker addition with undo support
   */
  const executeAddTourMarker = useCallback((newMarker) => {
    // Skip command recording during initialization
    if (initializationRef.current) {
      console.log('🚫 Skipping add tour marker command during initialization:', newMarker.id);
      return;
    }
    
    const context = createContext();
    const command = new AddTourMarkerCommand(context, newMarker);
    commandManager?.execute(command);
  }, [createContext, commandManager]);
  
  /**
   * Execute tour marker deletion with undo support
   */
  const executeDeleteTourMarker = useCallback((deletedMarker) => {
    // Skip command recording during initialization
    if (initializationRef.current) {
      console.log('\ud83d\udeab Skipping delete tour marker command during initialization:', deletedMarker.id);
      return;
    }

    // Index is captured inside execute() to ensure it's from the actual state at execution time
    const context = createContext();
    const command = new DeleteTourMarkerCommand(context, deletedMarker);
    commandManager?.execute(command);
  }, [createContext, commandManager]);
  
  /**   * Execute tour marker move with undo support
   */
  const executeMoveTourMarker = useCallback((itemId, fromIndex, toIndex) => {
    // Skip command recording during initialization
    if (initializationRef.current) {
      console.log('🚫 Skipping move tour marker command during initialization:', itemId);
      return;
    }

    const context = createContext();
    const command = new MoveTourMarkerCommand(context, itemId, fromIndex, toIndex);
    commandManager?.execute(command);
  }, [createContext, commandManager]);
  
  /**   * Execute a batch of commands as one undoable action
   */
  const executeBatch = useCallback((commands, description) => {
    // Skip command recording during initialization
    if (initializationRef.current) {
      console.log('🚫 Skipping batch command during initialization');
      return;
    }
    
    const batch = new BatchCommand(commands, description);
    commandManager?.execute(batch);
  }, [commandManager]);
  
  /**
   * Execute sky settings update with undo support
   */
  const executeUpdateSkySettings = useCallback((oldSettings, newSettings) => {
    // Skip command recording during initialization
    if (initializationRef.current) {
      console.log('🚫 Skipping sky settings update during initialization');
      return;
    }
    
    const context = createContext();
    const command = new UpdateSkySettingsCommand(context, oldSettings, newSettings);
    commandManager?.execute(command);
  }, [createContext, commandManager]);
  
  /**
   * Execute ground settings update with undo support
   */
  const executeUpdateGroundSettings = useCallback((oldSettings, newSettings) => {
    // Skip command recording during initialization
    if (initializationRef.current) {
      console.log('🚫 Skipping ground settings update during initialization');
      return;
    }
    
    const context = createContext();
    const command = new UpdateGroundSettingsCommand(context, oldSettings, newSettings);
    commandManager?.execute(command);
  }, [createContext, commandManager]);
  
  /**
   * Execute bloom settings update with undo support
   */
  const executeUpdateBloomSettings = useCallback((oldSettings, newSettings) => {
    // Skip command recording during initialization
    if (initializationRef.current) {
      console.log('🚫 Skipping bloom settings update during initialization');
      return;
    }
    
    const context = createContext();
    const command = new UpdateBloomSettingsCommand(context, oldSettings, newSettings);
    commandManager?.execute(command);
  }, [createContext, commandManager]);
  
  /**
   * Execute background audio update with undo support
   */
  const executeUpdateBackgroundAudio = useCallback((oldAudio, newAudio) => {
    // Skip command recording during initialization
    if (initializationRef.current) {
      console.log('🚫 Skipping background audio update during initialization');
      return;
    }
    
    const context = createContext();
    const command = new UpdateBackgroundAudioCommand(context, oldAudio, newAudio);
    commandManager?.execute(command);
  }, [createContext, commandManager]);
  
  // Undo/Redo actions
  const undo = useCallback(() => {
    if (!commandManager || !commandManager.canUndo()) return null;
    
    // Get the command description before undoing
    const undoStack = commandManager.undoStack;
    const command = undoStack[undoStack.length - 1];
    const description = command?.getDescription() || 'Unknown action';
    
    const success = commandManager.undo();
    return success ? description : null;
  }, [commandManager]);
  
  const redo = useCallback(() => {
    if (!commandManager || !commandManager.canRedo()) return null;
    
    // Get the command description before redoing
    const redoStack = commandManager.redoStack;
    const command = redoStack[redoStack.length - 1];
    const description = command?.getDescription() || 'Unknown action';
    
    const success = commandManager.redo();
    return success ? description : null;
  }, [commandManager]);
  
  const clearHistory = useCallback(() => {
    commandManager?.clear();
  }, [commandManager]);
  
  // Mark initialization as complete - enables command recording
  const markInitializationComplete = useCallback(() => {
    if (!initializationRef.current) {
      // Already marked as complete, skip
      return;
    }
    
    if (process.env.NODE_ENV === 'development') {
      console.log('✅ Initialization complete - command recording enabled');
    }
    
    // Clear any commands that might have been recorded during init
    commandManager?.clear();
    
    // Now enable command recording
    initializationRef.current = false;
  }, [commandManager]);

  // Check if initialization is still in progress
  const isInitializing = useCallback(() => {
    return initializationRef.current;
  }, []);

  // Debug function to get command history information
  const getCommandHistory = useCallback(() => {
    if (!commandManager) {
      return {
        undoStack: [],
        redoStack: [],
        undoCount: 0,
        redoCount: 0,
        totalCommands: 0,
        canUndo: false,
        canRedo: false,
        lastCommand: null
      };
    }
    
    return {
      undoStack: commandManager.undoStack.map((cmd, index) => ({
        index,
        description: cmd.getDescription(),
        command: cmd.constructor.name
      })),
      redoStack: commandManager.redoStack.map((cmd, index) => ({
        index,
        description: cmd.getDescription(),
        command: cmd.constructor.name
      })),
      undoCount: commandManager.undoStack.length,
      redoCount: commandManager.redoStack.length,
      totalCommands: commandManager.undoStack.length + commandManager.redoStack.length,
      canUndo: commandManager.canUndo(),
      canRedo: commandManager.canRedo(),
      lastCommand: commandManager.undoStack.length > 0 
        ? {
            description: commandManager.undoStack[commandManager.undoStack.length - 1].getDescription(),
            command: commandManager.undoStack[commandManager.undoStack.length - 1].constructor.name
          }
        : null
    };
  }, [commandManager]);
  
  return {
    // State
    canUndo,
    canRedo,
    
    // Actions
    undo,
    redo,
    clearHistory,
    markInitializationComplete,
    isInitializing,
    
    // Command executors
    executeTransform,
    executeAddObject,
    executeDeleteObject,
    executeReplaceImage,
    executeSetAudio,
    executePaste,
    executeTransformTourMarker,
    executeUpdateTourMarker,
    executeAddTourMarker,
    executeMoveTourMarker,
    executeDeleteTourMarker,
    executeBatch,
    executeUpdateSkySettings,
    executeUpdateGroundSettings,
    executeUpdateBloomSettings,
    executeUpdateBackgroundAudio,
    
    // Debug methods
    getCommandHistory,
    
    // Access to command manager for advanced usage
    commandManager,
    createContext
  };
}

export default useCommandSystem;
