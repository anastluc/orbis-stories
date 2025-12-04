import type { Slide, SlideElement, TransitionType } from '@/types';

interface InspectorProps {
  slide: Slide | null;
  selectedElement: SlideElement | null;
  onUpdateSlide: (updates: Partial<Slide>) => void;
  onUpdateElement: (elementId: string, updates: Partial<SlideElement>) => void;
  onDeleteElement: (elementId: string) => void;
}

const TRANSITIONS: TransitionType[] = ['none', 'fade', 'slide-left', 'slide-right', 'zoom'];

export function Inspector({
  slide,
  selectedElement,
  onUpdateSlide,
  onUpdateElement,
  onDeleteElement,
}: InspectorProps) {
  if (!slide && !selectedElement) {
    return (
      <div className="w-80 bg-gray-800 border-l border-gray-700 p-4">
        <div className="text-center text-gray-400 py-12">
          <p>No selection</p>
          <p className="text-sm mt-2">Select a slide or element to edit properties</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-80 bg-gray-800 border-l border-gray-700 flex flex-col h-full overflow-y-auto">
      <div className="p-4 border-b border-gray-700">
        <h2 className="text-lg font-bold text-white">
          {selectedElement ? 'Element Properties' : 'Slide Properties'}
        </h2>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {/* Slide Properties */}
        {!selectedElement && slide && (
          <>
            {/* Duration */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Duration (seconds)
              </label>
              <input
                type="number"
                min="1"
                max="30"
                step="0.5"
                value={slide.durationMs / 1000}
                onChange={(e) =>
                  onUpdateSlide({ durationMs: parseFloat(e.target.value) * 1000 })
                }
                className="w-full px-3 py-2 bg-gray-700 text-white rounded border border-gray-600 focus:border-blue-500 focus:outline-none"
              />
            </div>

            {/* Transition */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Transition</label>
              <select
                value={slide.transition}
                onChange={(e) => onUpdateSlide({ transition: e.target.value as TransitionType })}
                className="w-full px-3 py-2 bg-gray-700 text-white rounded border border-gray-600 focus:border-blue-500 focus:outline-none"
              >
                {TRANSITIONS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </>
        )}

        {/* Element Properties */}
        {selectedElement && (
          <>
            {/* Element Type */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Type</label>
              <div className="px-3 py-2 bg-gray-700 text-gray-400 rounded border border-gray-600">
                {selectedElement.type}
              </div>
            </div>

            {/* Position */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Position</label>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs text-gray-400 mb-1">X</label>
                  <input
                    type="number"
                    value={selectedElement.position.x}
                    onChange={(e) =>
                      onUpdateElement(selectedElement.id, {
                        position: { ...selectedElement.position, x: parseInt(e.target.value) },
                      })
                    }
                    className="w-full px-2 py-1 bg-gray-700 text-white rounded border border-gray-600 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Y</label>
                  <input
                    type="number"
                    value={selectedElement.position.y}
                    onChange={(e) =>
                      onUpdateElement(selectedElement.id, {
                        position: { ...selectedElement.position, y: parseInt(e.target.value) },
                      })
                    }
                    className="w-full px-2 py-1 bg-gray-700 text-white rounded border border-gray-600 text-sm"
                  />
                </div>
              </div>
            </div>

            {/* Size */}
            {selectedElement.size && (
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Size</label>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs text-gray-400 mb-1">Width</label>
                    <input
                      type="number"
                      value={selectedElement.size.width}
                      onChange={(e) =>
                        onUpdateElement(selectedElement.id, {
                          size: {
                            ...selectedElement.size!,
                            width: parseInt(e.target.value),
                          },
                        })
                      }
                      className="w-full px-2 py-1 bg-gray-700 text-white rounded border border-gray-600 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-400 mb-1">Height</label>
                    <input
                      type="number"
                      value={selectedElement.size.height}
                      onChange={(e) =>
                        onUpdateElement(selectedElement.id, {
                          size: {
                            ...selectedElement.size!,
                            height: parseInt(e.target.value),
                          },
                        })
                      }
                      className="w-full px-2 py-1 bg-gray-700 text-white rounded border border-gray-600 text-sm"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Text Styling */}
            {selectedElement.type === 'text' && (
              <>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Font Size</label>
                  <input
                    type="number"
                    min="8"
                    max="128"
                    value={selectedElement.style?.fontSize || 16}
                    onChange={(e) =>
                      onUpdateElement(selectedElement.id, {
                        style: {
                          ...selectedElement.style,
                          fontSize: parseInt(e.target.value),
                        },
                      })
                    }
                    className="w-full px-3 py-2 bg-gray-700 text-white rounded border border-gray-600"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Color</label>
                  <input
                    type="color"
                    value={selectedElement.style?.color || '#000000'}
                    onChange={(e) =>
                      onUpdateElement(selectedElement.id, {
                        style: {
                          ...selectedElement.style,
                          color: e.target.value,
                        },
                      })
                    }
                    className="w-full h-10 bg-gray-700 rounded border border-gray-600"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Font Weight
                  </label>
                  <select
                    value={selectedElement.style?.fontWeight || 'normal'}
                    onChange={(e) =>
                      onUpdateElement(selectedElement.id, {
                        style: {
                          ...selectedElement.style,
                          fontWeight: e.target.value,
                        },
                      })
                    }
                    className="w-full px-3 py-2 bg-gray-700 text-white rounded border border-gray-600"
                  >
                    <option value="normal">Normal</option>
                    <option value="bold">Bold</option>
                  </select>
                </div>
              </>
            )}

            {/* Delete Element */}
            <div className="pt-4 border-t border-gray-700">
              <button
                onClick={() => {
                  if (confirm('Delete this element?')) {
                    onDeleteElement(selectedElement.id);
                  }
                }}
                className="w-full px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
              >
                Delete Element
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
