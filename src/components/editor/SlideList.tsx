import type { Slide } from '@/types';

interface SlideListProps {
  slides: Slide[];
  currentIndex: number;
  onSelectSlide: (index: number) => void;
  onAddSlide: () => void;
  onDeleteSlide: (index: number) => void;
  onReorder?: (fromIndex: number, toIndex: number) => void;
}

export function SlideList({
  slides,
  currentIndex,
  onSelectSlide,
  onAddSlide,
  onDeleteSlide,
}: SlideListProps) {
  return (
    <div className="w-64 bg-gray-800 border-r border-gray-700 flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-gray-700">
        <h2 className="text-lg font-bold text-white mb-3">Slides</h2>
        <button
          onClick={onAddSlide}
          className="w-full px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition"
        >
          + Add Slide
        </button>
      </div>

      {/* Slides List */}
      <div className="flex-1 overflow-y-auto p-2 space-y-2">
        {slides.length === 0 ? (
          <div className="text-center text-gray-400 py-8 text-sm">
            No slides yet.
            <br />
            Click "Add Slide" to start.
          </div>
        ) : (
          slides.map((slide, index) => (
            <div
              key={slide.id}
              onClick={() => onSelectSlide(index)}
              className={`relative group cursor-pointer rounded-lg overflow-hidden border-2 transition ${
                index === currentIndex
                  ? 'border-blue-500 ring-2 ring-blue-500/50'
                  : 'border-gray-700 hover:border-gray-600'
              }`}
            >
              {/* Slide Preview */}
              <div className="aspect-video bg-gray-900 flex items-center justify-center">
                <div className="text-gray-500 text-xs">
                  {slide.elements.length > 0 ? (
                    <div className="text-gray-400">
                      {slide.elements.length} element{slide.elements.length !== 1 ? 's' : ''}
                    </div>
                  ) : (
                    'Empty Slide'
                  )}
                </div>
              </div>

              {/* Slide Info */}
              <div className="p-2 bg-gray-800/80">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-gray-300">Slide {index + 1}</span>
                  <span className="text-xs text-gray-400">{slide.durationMs / 1000}s</span>
                </div>
              </div>

              {/* Delete Button */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  if (confirm(`Delete slide ${index + 1}?`)) {
                    onDeleteSlide(index);
                  }
                }}
                className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity bg-red-600 text-white w-6 h-6 rounded flex items-center justify-center text-xs hover:bg-red-700"
              >
                ×
              </button>
            </div>
          ))
        )}
      </div>

      {/* Footer Info */}
      <div className="p-4 border-t border-gray-700 text-xs text-gray-400">
        Total duration: {(slides.reduce((sum, s) => sum + s.durationMs, 0) / 1000).toFixed(1)}s
      </div>
    </div>
  );
}
