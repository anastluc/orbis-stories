import { useState, useEffect, useRef, useCallback } from 'react';
import { storiesService } from '@/services/stories';
import type { Story, Slide, SlideElement, TransitionType } from '@/types';

export function useStory(storyId: string | undefined, projectId: string | undefined) {
  const [story, setStory] = useState<Story | null>(null);
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [selectedElement, setSelectedElement] = useState<SlideElement | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const fetchedRef = useRef(false);

  useEffect(() => {
    if (!storyId || !projectId) {
      setLoading(false);
      return;
    }

    // Prevent duplicate fetches in React StrictMode
    if (fetchedRef.current) {
      console.log('[useStory] Skipping duplicate fetch');
      return;
    }

    fetchedRef.current = true;

    const fetchStory = async () => {
      console.log('[useStory] Starting fetch for story:', storyId, 'in project:', projectId);
      setLoading(true);
      setError(null);

      try {
        const fetchedStory = await storiesService.getStory(storyId, projectId);
        if (!fetchedStory) {
          setError('Story not found');
          return;
        }

        console.log('[useStory] Fetched story:', fetchedStory);
        setStory(fetchedStory);
      } catch (err) {
        console.error('[useStory] Error fetching story:', err);
        setError(err instanceof Error ? err.message : 'Failed to load story');
      } finally {
        setLoading(false);
      }
    };

    fetchStory();
  }, [storyId, projectId]);

  const saveStory = useCallback(
    async (updates: Partial<Story>) => {
      if (!storyId || !projectId || !story) return;

      setSaving(true);
      try {
        await storiesService.update(storyId, projectId, updates);
        setStory((prev) => (prev ? { ...prev, ...updates } : null));
      } catch (err) {
        console.error('[useStory] Error saving story:', err);
        throw err;
      } finally {
        setSaving(false);
      }
    },
    [storyId, projectId, story]
  );

  const updateSlides = useCallback(
    async (slides: Slide[]) => {
      if (!storyId || !projectId) return;

      setSaving(true);
      try {
        await storiesService.updateSlides(storyId, projectId, slides);
        setStory((prev) => (prev ? { ...prev, slides } : null));
      } catch (err) {
        console.error('[useStory] Error updating slides:', err);
        throw err;
      } finally {
        setSaving(false);
      }
    },
    [storyId, projectId]
  );

  const addSlide = useCallback(() => {
    if (!story) return;

    const newSlide: Slide = {
      id: `slide-${Date.now()}`,
      durationMs: 5000,
      transition: 'fade',
      elements: [],
    };

    const newSlides = [...story.slides, newSlide];
    updateSlides(newSlides);
    setCurrentSlideIndex(newSlides.length - 1);
  }, [story, updateSlides]);

  const deleteSlide = useCallback(
    (slideIndex: number) => {
      if (!story) return;

      const newSlides = story.slides.filter((_, i) => i !== slideIndex);
      updateSlides(newSlides);

      // Adjust current slide index if needed
      if (currentSlideIndex >= newSlides.length) {
        setCurrentSlideIndex(Math.max(0, newSlides.length - 1));
      }
    },
    [story, currentSlideIndex, updateSlides]
  );

  const updateSlide = useCallback(
    (slideIndex: number, updates: Partial<Slide>) => {
      if (!story) return;

      const newSlides = story.slides.map((slide, i) =>
        i === slideIndex ? { ...slide, ...updates } : slide
      );

      updateSlides(newSlides);
    },
    [story, updateSlides]
  );

  const reorderSlides = useCallback(
    (fromIndex: number, toIndex: number) => {
      if (!story) return;

      const newSlides = [...story.slides];
      const [removed] = newSlides.splice(fromIndex, 1);
      newSlides.splice(toIndex, 0, removed);

      updateSlides(newSlides);

      // Update current slide index if needed
      if (currentSlideIndex === fromIndex) {
        setCurrentSlideIndex(toIndex);
      } else if (currentSlideIndex === toIndex) {
        setCurrentSlideIndex(fromIndex < toIndex ? toIndex - 1 : toIndex + 1);
      }
    },
    [story, currentSlideIndex, updateSlides]
  );

  const addElement = useCallback(
    (element: Omit<SlideElement, 'id'>) => {
      if (!story || currentSlideIndex >= story.slides.length) return;

      const newElement: SlideElement = {
        ...element,
        id: `element-${Date.now()}`,
      };

      const currentSlide = story.slides[currentSlideIndex];
      const updatedSlide = {
        ...currentSlide,
        elements: [...currentSlide.elements, newElement],
      };

      updateSlide(currentSlideIndex, updatedSlide);
      setSelectedElement(newElement);
    },
    [story, currentSlideIndex, updateSlide]
  );

  const updateElement = useCallback(
    (elementId: string, updates: Partial<SlideElement>) => {
      if (!story || currentSlideIndex >= story.slides.length) return;

      const currentSlide = story.slides[currentSlideIndex];
      const updatedElements = currentSlide.elements.map((el) =>
        el.id === elementId ? { ...el, ...updates } : el
      );

      updateSlide(currentSlideIndex, { elements: updatedElements });

      // Update selected element if it's the one being updated
      if (selectedElement?.id === elementId) {
        setSelectedElement((prev) => (prev ? { ...prev, ...updates } : null));
      }
    },
    [story, currentSlideIndex, selectedElement, updateSlide]
  );

  const deleteElement = useCallback(
    (elementId: string) => {
      if (!story || currentSlideIndex >= story.slides.length) return;

      const currentSlide = story.slides[currentSlideIndex];
      const updatedElements = currentSlide.elements.filter((el) => el.id !== elementId);

      updateSlide(currentSlideIndex, { elements: updatedElements });

      // Clear selection if the deleted element was selected
      if (selectedElement?.id === elementId) {
        setSelectedElement(null);
      }
    },
    [story, currentSlideIndex, selectedElement, updateSlide]
  );

  const currentSlide = story && story.slides[currentSlideIndex];

  return {
    story,
    currentSlide,
    currentSlideIndex,
    selectedElement,
    loading,
    error,
    saving,
    setCurrentSlideIndex,
    setSelectedElement,
    saveStory,
    addSlide,
    deleteSlide,
    updateSlide,
    reorderSlides,
    addElement,
    updateElement,
    deleteElement,
  };
}
