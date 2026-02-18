/**
 * Command System for 3D Gallery Editor
 * Implements undo/redo functionality for all scene modifications
 */

// Base Command class
class Command {
  execute() {
    throw new Error('execute() must be implemented');
  }
  
  undo() {
    throw new Error('undo() must be implemented');
  }
  
  // Optional: description for debugging/UI
  getDescription() {
    return 'Unknown command';
  }
}

// Command Manager - handles undo/redo stack
class CommandManager {
  constructor(maxHistory = 50) {
    this.undoStack = [];
    this.redoStack = [];
    this.maxHistory = maxHistory;
    this.listeners = [];
  }
  
  execute(command) {
    command.execute();
    this.undoStack.push(command);
    
    // Clear redo stack when new command is executed
    this.redoStack = [];
    
    // Limit history size
    if (this.undoStack.length > this.maxHistory) {
      this.undoStack.shift();
    }
    
    this.notifyListeners();
  }
  
  undo() {
    if (this.undoStack.length === 0) return false;
    
    const command = this.undoStack.pop();
    command.undo();
    this.redoStack.push(command);
    
    this.notifyListeners();
    return true;
  }
  
  redo() {
    if (this.redoStack.length === 0) return false;
    
    const command = this.redoStack.pop();
    command.execute();
    this.undoStack.push(command);
    
    this.notifyListeners();
    return true;
  }
  
  canUndo() {
    return this.undoStack.length > 0;
  }
  
  canRedo() {
    return this.redoStack.length > 0;
  }
  
  clear() {
    this.undoStack = [];
    this.redoStack = [];
    this.notifyListeners();
  }
  
  // Subscribe to changes
  subscribe(listener) {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }
  
  notifyListeners() {
    this.listeners.forEach(listener => listener({
      canUndo: this.canUndo(),
      canRedo: this.canRedo(),
      undoCount: this.undoStack.length,
      redoCount: this.redoStack.length
    }));
  }
  
  getLastCommandDescription() {
    if (this.undoStack.length === 0) return null;
    return this.undoStack[this.undoStack.length - 1].getDescription();
  }
}

// ============================================
// COMMAND IMPLEMENTATIONS
// ============================================

/**
 * Transform Object Command
 * Handles position, rotation, scale, and property changes
 */
class TransformObjectCommand extends Command {
  constructor(context, objectId, oldTransform, newTransform) {
    super();
    this.context = context;
    this.objectId = objectId;
    this.oldTransform = { ...oldTransform };
    this.newTransform = { ...newTransform };
    
    // Extract object type from objectId (e.g., "wall-123" -> "wall")
    const typeMatch = objectId.match(/^([a-zA-Z]+)-/);
    this.objectType = typeMatch ? typeMatch[1].toLowerCase() : 'object';
    
    // Detect what type of transform changed
    this.transformTypes = [];
    if (oldTransform.position && newTransform.position && 
        JSON.stringify(oldTransform.position) !== JSON.stringify(newTransform.position)) {
      this.transformTypes.push('vị trí');
    }
    if (oldTransform.rotation && newTransform.rotation && 
        JSON.stringify(oldTransform.rotation) !== JSON.stringify(newTransform.rotation)) {
      this.transformTypes.push('xoay');
    }
    if (oldTransform.scale && newTransform.scale && 
        JSON.stringify(oldTransform.scale) !== JSON.stringify(newTransform.scale)) {
      this.transformTypes.push('kích thước');
    }
  }
  
  execute() {
    this.context.applyTransform(this.objectId, this.newTransform);
  }
  
  undo() {
    this.context.applyTransform(this.objectId, this.oldTransform);
  }
  
  getDescription() {
    // Map object type to Vietnamese name
    const typeMap = {
      'wall': 'tường',
      'image': 'hình ảnh',
      'light': 'đèn',
      'spotlight': 'đèn',
      'spawn': 'điểm xuất hiện',
      'physic': 'mặt phẳng vật lý',
      'glb': 'mô hình 3D',
      'tourmarker': 'điểm tour'
    };
    const typeName = typeMap[this.objectType] || 'đối tượng';
    
    if (this.transformTypes.length > 0) {
      return `Thay đổi ${this.transformTypes.join(', ')} ${typeName}`;
    }
    return `Thay đổi ${typeName}`;
  }
}

/**
 * Add Object Command
 * Handles creation of walls, images, lights, etc.
 */
class AddObjectCommand extends Command {
  constructor(context, newObject, parentId = null, childField = 'children') {
    super();
    this.context = context;
    this.newObject = { ...newObject };
    this.parentId = parentId;
    this.childField = childField;
  }
  
  execute() {
    this.context.addObject(this.newObject, this.parentId, this.childField);
  }
  
  undo() {
    this.context.removeObject(this.newObject.id, this.parentId, this.childField);
  }
  
  getDescription() {
    const typeMap = {
      'wall': 'tường',
      'image': 'hình ảnh',
      'light': 'đèn',
      'spawn': 'điểm xuất hiện',
      'physic': 'mặt phẳng vật lý',
      'glb': 'mô hình 3D'
    };
    const typeName = typeMap[this.newObject.type] || 'đối tượng';
    return `Thêm ${typeName}`;
  }
}

/**
 * Delete Object Command
 * Handles removal of objects and their children
 */
class DeleteObjectCommand extends Command {
  constructor(context, objectId, deletedObjects) {
    super();
    this.context = context;
    this.objectId = objectId;
    this.deletedObjects = deletedObjects.map(obj => ({ ...obj }));
    this.currentParentUpdates = null; // Store parent updates from current execution
  }
  
  execute() {
    // Get current objects state and recalculate parent updates
    const currentObjects = this.context.getCurrentObjects();
    const idsToDelete = this.deletedObjects.map(obj => obj.id);
    const idsSet = new Set(idsToDelete);
    
    this.currentParentUpdates = [];
    currentObjects.forEach(obj => {
      // Only track parent updates for parents that are NOT being deleted
      if (!idsSet.has(obj.id)) {
        if (obj.children?.some(id => idsSet.has(id))) {
          this.currentParentUpdates.push({
            parentId: obj.id,
            childField: 'children',
            childIds: obj.children.filter(id => idsSet.has(id))
          });
        }
        if (obj.lightChild?.some(id => idsSet.has(id))) {
          this.currentParentUpdates.push({
            parentId: obj.id,
            childField: 'lightChild',
            childIds: obj.lightChild.filter(id => idsSet.has(id))
          });
        }
      }
    });
    
    this.context.deleteObjects(idsToDelete);
  }
  
  undo() {
    this.context.restoreObjects(this.deletedObjects, this.currentParentUpdates);
  }
  
  getDescription() {
    if (this.deletedObjects.length > 1) {
      return `Xóa ${this.deletedObjects.length} đối tượng`;
    }
    const typeMap = {
      'wall': 'tường',
      'image': 'hình ảnh',
      'light': 'đèn',
      'spawn': 'điểm xuất hiện',
      'physic': 'mặt phẳng vật lý',
      'glb': 'mô hình 3D'
    };
    const obj = this.deletedObjects[0];
    const typeName = obj ? (typeMap[obj.type] || 'đối tượng') : 'đối tượng';
    return `Xóa ${typeName}`;
  }
}

/**
 * Replace Image Command
 * Handles replacing image content on a frame
 */
class ReplaceImageCommand extends Command {
  constructor(context, frameId, oldImageData, newImageData) {
    super();
    this.context = context;
    this.frameId = frameId;
    this.oldImageData = { ...oldImageData };
    this.newImageData = { ...newImageData };
  }
  
  execute() {
    this.context.updateImageData(this.frameId, this.newImageData);
  }
  
  undo() {
    this.context.updateImageData(this.frameId, this.oldImageData);
  }
  
  getDescription() {
    return 'Thay đổi hình ảnh';
  }
}

/**
 * Set Audio Command
 * Handles adding/replacing audio on images
 */
class SetAudioCommand extends Command {
  constructor(context, imageId, oldAudioUrl, newAudioUrl) {
    super();
    this.context = context;
    this.imageId = imageId;
    this.oldAudioUrl = oldAudioUrl;
    this.newAudioUrl = newAudioUrl;
  }
  
  execute() {
    this.context.setAudio(this.imageId, this.newAudioUrl);
  }
  
  undo() {
    this.context.setAudio(this.imageId, this.oldAudioUrl);
  }
  
  getDescription() {
    return this.newAudioUrl ? 'Thêm âm thanh' : 'Xóa âm thanh';
  }
}

/**
 * Paste Objects Command
 * Handles copy/paste of objects with children
 */
class PasteObjectsCommand extends Command {
  constructor(context, newObjects) {
    super();
    this.context = context;
    this.newObjects = newObjects.map(obj => ({ ...obj }));
  }
  
  execute() {
    this.context.addMultipleObjects(this.newObjects);
  }
  
  undo() {
    const ids = this.newObjects.map(obj => obj.id);
    this.context.removeMultipleObjects(ids);
  }
  
  getDescription() {
    return `Dán ${this.newObjects.length} đối tượng`;
  }
}

/**
 * Transform Tour Marker Command
 * Handles tour marker position/rotation changes
 */
class TransformTourMarkerCommand extends Command {
  constructor(context, markerId, oldTransform, newTransform) {
    super();
    this.context = context;
    this.markerId = markerId;
    this.oldTransform = { ...oldTransform };
    this.newTransform = { ...newTransform };
    
    // Detect what type of transform changed
    this.transformTypes = [];
    if (oldTransform.position && newTransform.position && 
        JSON.stringify(oldTransform.position) !== JSON.stringify(newTransform.position)) {
      this.transformTypes.push('vị trí');
    }
    if (oldTransform.rotation && newTransform.rotation && 
        JSON.stringify(oldTransform.rotation) !== JSON.stringify(newTransform.rotation)) {
      this.transformTypes.push('xoay');
    }
  }
  
  execute() {
    this.context.applyTourMarkerTransform(this.markerId, this.newTransform);
  }
  
  undo() {
    this.context.applyTourMarkerTransform(this.markerId, this.oldTransform);
  }
  
  getDescription() {
    if (this.transformTypes.length > 0) {
      return `Thay đổi ${this.transformTypes.join(', ')} điểm tour`;
    }
    return 'Thay đổi điểm tour';
  }
}

/**
 * Update Tour Marker Command
 * Handles tour marker property updates (audio, index, etc.)
 */
class UpdateTourMarkerCommand extends Command {
  constructor(context, markerId, oldMarker, newMarker) {
    super();
    this.context = context;
    this.markerId = markerId;
    this.oldMarker = oldMarker ? { ...oldMarker } : null;
    this.newMarker = newMarker ? { ...newMarker } : null;
  }
  
  execute() {
    this.context.updateTourMarker(this.markerId, this.newMarker);
  }
  
  undo() {
    this.context.updateTourMarker(this.markerId, this.oldMarker);
  }
  
  getDescription() {
    return 'Cập nhật điểm tour';
  }
}

/**
 * Add Tour Marker Command
 * Handles adding a new tour marker
 */
class AddTourMarkerCommand extends Command {
  constructor(context, newMarker) {
    super();
    this.context = context;
    this.newMarker = { ...newMarker };
    // Store the itemId for tempTourIndices management
    this.itemId = newMarker.itemId || newMarker.imageId;
    this.index = newMarker.index;
  }
  
  execute() {
    this.context.addTourMarker(this.newMarker);
    
    // Set tempTourIndex when adding marker
    if (this.itemId !== undefined && this.index !== undefined && this.index >= 0) {
      this.context.setTempTourIndex(this.itemId, this.index);
    }
  }
  
  undo() {
    this.context.removeTourMarker(this.newMarker.id);
    
    // Remove from tempTourIndices when undoing
    if (this.itemId !== undefined) {
      this.context.removeTourMarkerFromTemp(this.itemId);
    }
  }
  
  getDescription() {
    return 'Thêm điểm tour';
  }
}

/**
 * Move Tour Marker Command
 * Handles tour marker reordering in the list
 */
class MoveTourMarkerCommand extends Command {
  constructor(context, itemId, oldIndex, newIndex) {
    super();
    this.context = context;
    this.itemId = itemId;
    this.oldIndex = oldIndex;
    this.newIndex = newIndex;
  }
  
  execute() {
    // Move marker from oldIndex to newIndex
    this.context.moveTourMarker(this.itemId, this.oldIndex, this.newIndex);
  }
  
  undo() {
    // Move marker back from newIndex to oldIndex
    this.context.moveTourMarker(this.itemId, this.newIndex, this.oldIndex);
  }
  
  getDescription() {
    return 'Di chuyển thứ tự tour';
  }
}

/**
 * Delete Tour Marker Command
 * Handles tour marker deletion by managing tempTourIndices
 */
class DeleteTourMarkerCommand extends Command {
  constructor(context, deletedMarker) {
    super();
    this.context = context;
    this.deletedMarker = { ...deletedMarker };
    // Will capture tempTourIndex at execute time
    this.originalTempIndex = null;
    this.itemId = null;
  }
  
  execute() {
    // Determine the itemId for tempTourIndices lookup
    if (this.deletedMarker.imageId) {
      this.itemId = this.deletedMarker.imageId;
    } else if (this.deletedMarker.itemId) {
      this.itemId = this.deletedMarker.itemId;
    } else if (this.deletedMarker.id && this.deletedMarker.id.startsWith('tourmarker-')) {
      this.itemId = this.deletedMarker.id.replace('tourmarker-', '');
    }
    
    // Capture current tempTourIndex before removal
    this.originalTempIndex = this.context.getTempTourIndex(this.itemId);
    
    // Remove from tour markers first, then from tempTourIndices
    this.context.removeTourMarker(this.deletedMarker.id);
    this.context.removeTourMarkerFromTemp(this.itemId);
  }
  
  undo() {
    // Restore to tour markers first
    this.context.addTourMarker(this.deletedMarker);
    
    // Restore tempTourIndex if it existed
    if (this.itemId && typeof this.originalTempIndex === 'number' && this.originalTempIndex >= 0) {
      this.context.setTempTourIndex(this.itemId, this.originalTempIndex);
    }
  }
  
  getDescription() {
    return 'Xóa điểm tour';
  }
}

/**
 * Batch Command
 * Groups multiple commands into one undoable action
 */
class BatchCommand extends Command {
  constructor(commands, description = 'Batch operation') {
    super();
    this.commands = commands;
    this.description = description;
  }
  
  execute() {
    this.commands.forEach(cmd => cmd.execute());
  }
  
  undo() {
    // Undo in reverse order
    for (let i = this.commands.length - 1; i >= 0; i--) {
      this.commands[i].undo();
    }
  }
  
  getDescription() {
    return this.description;
  }
}

/**
 * Update Sky Settings Command
 * Handles sky environment setting changes
 */
class UpdateSkySettingsCommand extends Command {
  constructor(context, oldSettings, newSettings) {
    super();
    this.context = context;
    this.oldSettings = { ...oldSettings };
    this.newSettings = { ...newSettings };
  }
  
  execute() {
    this.context.updateSkySettings(this.newSettings);
  }
  
  undo() {
    this.context.updateSkySettings(this.oldSettings);
  }
  
  getDescription() {
    return 'Cập nhật cài đặt bầu trời';
  }
}

/**
 * Update Ground Settings Command
 * Handles ground environment setting changes
 */
class UpdateGroundSettingsCommand extends Command {
  constructor(context, oldSettings, newSettings) {
    super();
    this.context = context;
    this.oldSettings = { ...oldSettings };
    this.newSettings = { ...newSettings };
  }
  
  execute() {
    this.context.updateGroundSettings(this.newSettings);
  }
  
  undo() {
    this.context.updateGroundSettings(this.oldSettings);
  }
  
  getDescription() {
    return 'Cập nhật cài đặt mặt đất';
  }
}

/**
 * Update Bloom Settings Command
 * Handles bloom/post-process setting changes
 */
class UpdateBloomSettingsCommand extends Command {
  constructor(context, oldSettings, newSettings) {
    super();
    this.context = context;
    this.oldSettings = { ...oldSettings };
    this.newSettings = { ...newSettings };
  }
  
  execute() {
    this.context.updateBloomSettings(this.newSettings);
  }
  
  undo() {
    this.context.updateBloomSettings(this.oldSettings);
  }
  
  getDescription() {
    return 'Cập nhật hiệu ứng Bloom';
  }
}

/**
 * Update Background Audio Command
 * Handles background music changes
 */
class UpdateBackgroundAudioCommand extends Command {
  constructor(context, oldAudio, newAudio) {
    super();
    this.context = context;
    this.oldAudio = oldAudio;
    this.newAudio = newAudio;
  }
  
  execute() {
    this.context.updateBackgroundAudio(this.newAudio);
  }
  
  undo() {
    this.context.updateBackgroundAudio(this.oldAudio);
  }
  
  getDescription() {
    return 'Cập nhật nhạc nền';
  }
}

// Export everything
export {
  Command,
  CommandManager,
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
};
