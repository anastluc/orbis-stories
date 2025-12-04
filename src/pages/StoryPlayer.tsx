import { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { storiesService } from '@/services/stories';
import type { Story, Slide } from '@/types';

export function StoryPlayer() {
  const { projectId, storyId } = useParams<{ projectId: string; storyId: string }>();
  const navigate = useNavigate();

  const [story, setStory] = useState<Story | null>(null);
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Load story
  useEffect(() => {
    if (!storyId || !projectId) return;

    const loadStory = async () => {
      try {
        const fetchedStory = await storiesService.getStory(storyId, projectId);
        if (!fetchedStory) {
          setError('Story not found');
          return;
        }
        setStory(fetchedStory);
      } catch (err) {
        setError('Failed to load story');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    loadStory();
  }, [storyId, projectId]);

  const currentSlide = story?.slides[currentSlideIndex];

  // Auto-advance timer
  useEffect(() => {
    if (!currentSlide || isPaused) return;

    const duration = currentSlide.durationMs;
    const startTime = Date.now();
    let animationFrameId: number;

    const updateProgress = () => {
      const elapsed = Date.now() - startTime;
      const newProgress = Math.min((elapsed / duration) * 100, 100);

      setProgress(newProgress);

      if (newProgress >= 100) {
        // Auto-advance to next slide
        if (story && currentSlideIndex < story.slides.length - 1) {
          setCurrentSlideIndex((prev) => prev + 1);
          setProgress(0);
        }
      } else {
        animationFrameId = requestAnimationFrame(updateProgress);
      }
    };

    animationFrameId = requestAnimationFrame(updateProgress);

    return () => {
      if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
      }
    };
  }, [currentSlide, currentSlideIndex, isPaused, story]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        goToPreviousSlide();
      } else if (e.key === 'ArrowRight') {
        goToNextSlide();
      } else if (e.key === ' ') {
        e.preventDefault();
        setIsPaused((prev) => !prev);
      } else if (e.key === 'Escape') {
        navigate(`/project/${projectId}/editor/${storyId}`);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentSlideIndex, story, projectId, storyId, navigate]);

  const goToNextSlide = useCallback(() => {
    if (!story) return;
    if (currentSlideIndex < story.slides.length - 1) {
      setCurrentSlideIndex((prev) => prev + 1);
      setProgress(0);
    }
  }, [story, currentSlideIndex]);

  const goToPreviousSlide = useCallback(() => {
    if (currentSlideIndex > 0) {
      setCurrentSlideIndex((prev) => prev - 1);
      setProgress(0);
    }
  }, [currentSlideIndex]);

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
          <p className="text-white">Loading story...</p>
        </div>
      </div>
    );
  }

  if (error || !story) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-500 mb-4">{error || 'Story not found'}</p>
          <Link
            to={`/project/${projectId}/admin`}
            className="px-4 py-2 bg-gray-700 text-white rounded hover:bg-gray-600"
          >
            Back to Admin
          </Link>
        </div>
      </div>
    );
  }

  if (story.slides.length === 0) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center">
          <p className="text-white mb-4">This story has no slides yet.</p>
          <Link
            to={`/project/${projectId}/editor/${storyId}`}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Go to Editor
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen bg-black flex flex-col">
      {/* Progress Bars */}
      <div className="absolute top-0 left-0 right-0 z-50 flex gap-1 p-2">
        {story.slides.map((slide, index) => (
          <div key={slide.id} className="flex-1 h-1 bg-gray-700/50 rounded-full overflow-hidden">
            <div
              className="h-full bg-white transition-all duration-100"
              style={{
                width:
                  index < currentSlideIndex
                    ? '100%'
                    : index === currentSlideIndex
                      ? `${progress}%`
                      : '0%',
              }}
            ></div>
          </div>
        ))}
      </div>

      {/* Exit Button */}
      <Link
        to={`/project/${projectId}/editor/${storyId}`}
        className="absolute top-4 right-4 z-50 text-white hover:text-gray-300 text-2xl"
      >
        ×
      </Link>

      {/* Slide Content */}
      <div className="flex-1 flex items-center justify-center relative">
        {currentSlide && (
          <div
            className="relative bg-white"
            style={{
              width: '1920px',
              height: '1080px',
              maxWidth: '100%',
              maxHeight: '100%',
              transform: 'scale(0.9)',
            }}
          >
            {/* Render slide elements */}
            {currentSlide.elements.map((element) => (
              <div
                key={element.id}
                className="absolute"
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
                    }}
                  >
                    {element.content}
                  </div>
                )}

                {element.type === 'resource' && (
                  <div className="w-full h-full bg-gray-100 border border-gray-300 flex items-center justify-center">
                    <span className="text-gray-500 text-sm">
                      Resource: {element.resourceId}
                    </span>
                  </div>
                )}

                {element.type === 'image' && element.content && (
                  <img src={element.content} alt="" className="w-full h-full object-cover" />
                )}
              </div>
            ))}

            {/* Empty slide message */}
            {currentSlide.elements.length === 0 && (
              <div className="absolute inset-0 flex items-center justify-center text-gray-400">
                <p>Empty Slide</p>
              </div>
            )}
          </div>
        )}

        {/* Navigation Arrows */}
        <button
          onClick={goToPreviousSlide}
          disabled={currentSlideIndex === 0}
          className={`absolute left-4 text-white text-4xl hover:text-gray-300 transition ${
            currentSlideIndex === 0 ? 'opacity-30 cursor-not-allowed' : ''
          }`}
        >
          ‹
        </button>

        <button
          onClick={goToNextSlide}
          disabled={currentSlideIndex === story.slides.length - 1}
          className={`absolute right-4 text-white text-4xl hover:text-gray-300 transition ${
            currentSlideIndex === story.slides.length - 1 ? 'opacity-30 cursor-not-allowed' : ''
          }`}
        >
          ›
        </button>
      </div>

      {/* Controls */}
      <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 z-50 flex items-center gap-4">
        <button
          onClick={() => setIsPaused(!isPaused)}
          className="px-4 py-2 bg-white/20 backdrop-blur text-white rounded hover:bg-white/30 transition"
        >
          {isPaused ? '▶' : '⏸'}
        </button>
        <span className="text-white text-sm">
          {currentSlideIndex + 1} / {story.slides.length}
        </span>
      </div>
    </div>
  );
}
