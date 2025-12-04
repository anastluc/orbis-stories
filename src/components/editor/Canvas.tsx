import { useState, useRef } from 'react';
import type { Slide, SlideElement, Resource } from '@/types';

interface CanvasProps {
  slide: Slide | null;
  selectedElement: SlideElement | null;
  onSelectElement: (element: SlideElement | null) => void;
  onUpdateElement: (elementId: string, updates: Partial<SlideElement>) => void;
  onAddElement: (element: Omit<SlideElement, 'id'>) => void;
}

type ResizeHandle = 'nw' | 'ne' | 'sw' | 'se' | 'n' | 's' | 'e' | 'w';

export function Canvas({
  slide,
  selectedElement,
  onSelectElement,
  onUpdateElement,
  onAddElement,
}: CanvasProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [draggedElement, setDraggedElement] = useState<string | null>(null);
  const [resizingElement, setResizingElement] = useState<{ id: string; handle: ResizeHandle } | null>(null);
  const dragStartPos = useRef<{ x: number; y: number; elemX: number; elemY: number } | null>(null);
  const resizeStartPos = useRef<{ x: number; y: number; width: number; height: number; posX: number; posY: number } | null>(null);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    try {
      const resourceData = e.dataTransfer.getData('application/json');
      if (resourceData) {
        const resource: Resource = JSON.parse(resourceData);

        // Add resource as an element to the slide
        onAddElement({
          type: 'resource',
          resourceId: resource.id,
          mode: 'embed',
          position: {
            x: 100,
            y: 100,
          },
          size: {
            width: 600,
            height: 400,
          },
        });
      }
    } catch (error) {
      console.error('[Canvas] Error handling drop:', error);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleAddText = () => {
    onAddElement({
      type: 'text',
      content: 'New Text',
      position: { x: 100, y: 100 },
      size: { width: 300, height: 100 },
      style: {
        fontSize: 24,
        fontWeight: 'normal',
        color: '#000000',
      },
    });
  };

  // Dragging logic
  const handleMouseDownOnElement = (e: React.MouseEvent, element: SlideElement) => {
    if (resizingElement) return; // Don't start drag if resizing

    e.stopPropagation();

    // If clicking on already selected element, allow dragging
    // If clicking on different element, just select it (don't start drag immediately)
    if (selectedElement?.id === element.id) {
      setDraggedElement(element.id);
      dragStartPos.current = {
        x: e.clientX,
        y: e.clientY,
        elemX: element.position.x,
        elemY: element.position.y,
      };
    } else {
      // Just select the element, don't start dragging yet
      onSelectElement(element);
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (draggedElement && dragStartPos.current && !resizingElement) {
      const deltaX = e.clientX - dragStartPos.current.x;
      const deltaY = e.clientY - dragStartPos.current.y;

      onUpdateElement(draggedElement, {
        position: {
          x: Math.max(0, dragStartPos.current.elemX + deltaX),
          y: Math.max(0, dragStartPos.current.elemY + deltaY),
        },
      });
    }

    // Resizing logic
    if (resizingElement && resizeStartPos.current) {
      const deltaX = e.clientX - resizeStartPos.current.x;
      const deltaY = e.clientY - resizeStartPos.current.y;

      let newWidth = resizeStartPos.current.width;
      let newHeight = resizeStartPos.current.height;
      let newX = resizeStartPos.current.posX;
      let newY = resizeStartPos.current.posY;

      const handle = resizingElement.handle;

      // Horizontal resizing
      if (handle.includes('e')) {
        newWidth = Math.max(50, resizeStartPos.current.width + deltaX);
      } else if (handle.includes('w')) {
        newWidth = Math.max(50, resizeStartPos.current.width - deltaX);
        newX = resizeStartPos.current.posX + deltaX;
      }

      // Vertical resizing
      if (handle.includes('s')) {
        newHeight = Math.max(50, resizeStartPos.current.height + deltaY);
      } else if (handle.includes('n')) {
        newHeight = Math.max(50, resizeStartPos.current.height - deltaY);
        newY = resizeStartPos.current.posY + deltaY;
      }

      onUpdateElement(resizingElement.id, {
        size: { width: newWidth, height: newHeight },
        position: { x: Math.max(0, newX), y: Math.max(0, newY) },
      });
    }
  };

  const handleMouseUp = () => {
    setDraggedElement(null);
    setResizingElement(null);
    dragStartPos.current = null;
    resizeStartPos.current = null;
  };

  const handleResizeStart = (e: React.MouseEvent, elementId: string, handle: ResizeHandle, element: SlideElement) => {
    e.stopPropagation();
    setResizingElement({ id: elementId, handle });
    resizeStartPos.current = {
      x: e.clientX,
      y: e.clientY,
      width: element.size?.width || 300,
      height: element.size?.height || 100,
      posX: element.position.x,
      posY: element.position.y,
    };
  };

  return (
    <div className="flex-1 bg-gray-900 flex flex-col">
      {/* Toolbar */}
      <div className="bg-gray-800 border-b border-gray-700 p-3 flex gap-2">
        <button
          onClick={handleAddText}
          className="px-4 py-2 bg-gray-700 text-white rounded hover:bg-gray-600 text-sm"
        >
          + Text
        </button>
        <div className="flex-1"></div>
        <span className="text-gray-400 text-sm self-center">
          {slide ? `${slide.elements.length} elements` : 'No slide selected'}
        </span>
      </div>

      {/* Canvas Area */}
      <div className="flex-1 flex items-center justify-center p-8 overflow-auto">
        {!slide ? (
          <div className="text-gray-500 text-center">
            <p className="mb-2">No slide selected</p>
            <p className="text-sm">Select a slide from the left or create a new one</p>
          </div>
        ) : (
          <div
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            className={`relative bg-white shadow-2xl transition ${
              isDragging ? 'ring-4 ring-blue-500' : ''
            }`}
            style={{
              width: '1920px',
              height: '1080px',
              maxWidth: '100%',
              maxHeight: '100%',
            }}
            onClick={() => onSelectElement(null)}
          >
            {/* Drag-and-drop hint */}
            {isDragging && (
              <div className="absolute inset-0 bg-blue-500/10 border-4 border-dashed border-blue-500 flex items-center justify-center z-50">
                <p className="text-blue-600 font-medium">Drop resource here</p>
              </div>
            )}

            {/* Elements */}
            {slide.elements.map((element) => (
              <div
                key={element.id}
                onMouseDown={(e) => handleMouseDownOnElement(e, element)}
                onClick={(e) => {
                  e.stopPropagation();
                  // Select element on click if not already selected
                  if (selectedElement?.id !== element.id) {
                    onSelectElement(element);
                  }
                }}
                className={`absolute select-none ${
                  selectedElement?.id === element.id
                    ? 'ring-2 ring-blue-500 shadow-lg z-10'
                    : 'hover:ring-1 hover:ring-gray-400'
                } ${
                  draggedElement === element.id
                    ? 'cursor-move'
                    : selectedElement?.id === element.id && element.type !== 'text'
                    ? 'cursor-move'
                    : 'cursor-pointer'
                }`}
                style={{
                  left: `${element.position.x}px`,
                  top: `${element.position.y}px`,
                  width: element.size ? `${element.size.width}px` : 'auto',
                  height: element.size ? `${element.size.height}px` : 'auto',
                }}
              >
                {element.type === 'text' && (
                  <div
                    style={{
                      fontSize: `${element.style?.fontSize || 16}px`,
                      fontWeight: element.style?.fontWeight || 'normal',
                      color: element.style?.color || '#000000',
                      backgroundColor: element.style?.backgroundColor || 'transparent',
                      padding: '8px',
                      width: '100%',
                      height: '100%',
                      cursor: selectedElement?.id === element.id ? 'text' : 'pointer',
                    }}
                    contentEditable={selectedElement?.id === element.id}
                    suppressContentEditableWarning
                    onBlur={(e) => {
                      onUpdateElement(element.id, {
                        content: e.currentTarget.textContent || '',
                      });
                    }}
                    onMouseDown={(e) => {
                      // Allow text editing without dragging when already selected
                      if (selectedElement?.id === element.id) {
                        e.stopPropagation();
                      }
                    }}
                  >
                    {element.content}
                  </div>
                )}

                {element.type === 'resource' && (
                  <div className="w-full h-full bg-gray-100 border-2 border-gray-300 flex items-center justify-center p-4 overflow-hidden">
                    <div className="text-center">
                      <div className="text-xs text-gray-500 mb-2">📊 Resource Element</div>
                      <div className="text-sm text-gray-700 font-medium">ID: {element.resourceId}</div>
                      <div className="text-xs text-gray-500 mt-1">{element.content}</div>
                    </div>
                  </div>
                )}

                {element.type === 'image' && element.content && (
                  <img src={element.content} alt="" className="w-full h-full object-cover" />
                )}

                {/* Selection indicator */}
                {selectedElement?.id === element.id && (
                  <>
                    <div className="absolute -top-6 left-0 bg-blue-500 text-white px-2 py-1 text-xs rounded">
                      {element.type} - {element.size?.width}x{element.size?.height}
                    </div>

                    {/* Resize handles */}
                    <div
                      className="absolute -top-1 -left-1 w-3 h-3 bg-blue-500 border border-white cursor-nw-resize"
                      onMouseDown={(e) => handleResizeStart(e, element.id, 'nw', element)}
                    />
                    <div
                      className="absolute -top-1 -right-1 w-3 h-3 bg-blue-500 border border-white cursor-ne-resize"
                      onMouseDown={(e) => handleResizeStart(e, element.id, 'ne', element)}
                    />
                    <div
                      className="absolute -bottom-1 -left-1 w-3 h-3 bg-blue-500 border border-white cursor-sw-resize"
                      onMouseDown={(e) => handleResizeStart(e, element.id, 'sw', element)}
                    />
                    <div
                      className="absolute -bottom-1 -right-1 w-3 h-3 bg-blue-500 border border-white cursor-se-resize"
                      onMouseDown={(e) => handleResizeStart(e, element.id, 'se', element)}
                    />
                    <div
                      className="absolute -top-1 left-1/2 -translate-x-1/2 w-3 h-3 bg-blue-500 border border-white cursor-n-resize"
                      onMouseDown={(e) => handleResizeStart(e, element.id, 'n', element)}
                    />
                    <div
                      className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-3 h-3 bg-blue-500 border border-white cursor-s-resize"
                      onMouseDown={(e) => handleResizeStart(e, element.id, 's', element)}
                    />
                    <div
                      className="absolute top-1/2 -translate-y-1/2 -left-1 w-3 h-3 bg-blue-500 border border-white cursor-w-resize"
                      onMouseDown={(e) => handleResizeStart(e, element.id, 'w', element)}
                    />
                    <div
                      className="absolute top-1/2 -translate-y-1/2 -right-1 w-3 h-3 bg-blue-500 border border-white cursor-e-resize"
                      onMouseDown={(e) => handleResizeStart(e, element.id, 'e', element)}
                    />
                  </>
                )}
              </div>
            ))}

            {/* Empty slide hint */}
            {slide.elements.length === 0 && !isDragging && (
              <div className="absolute inset-0 flex items-center justify-center text-gray-400 pointer-events-none">
                <div className="text-center">
                  <p className="mb-2">Empty Slide</p>
                  <p className="text-sm">Drag resources here or add text</p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
