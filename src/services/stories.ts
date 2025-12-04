import {
  collection,
  query,
  where,
  getDocs,
  getDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  Timestamp,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Story, Slide } from '@/types';

const PROJECTS_COLLECTION = 'projects';

/**
 * Convert Firestore document data to Story
 */
function convertToStory(id: string, data: any): Story {
  return {
    id,
    projectId: data.projectId,
    title: data.title,
    description: data.description,
    slides: data.slides || [],
    createdBy: data.createdBy,
    createdAt:
      data.createdAt instanceof Timestamp
        ? data.createdAt.toDate().toISOString()
        : data.createdAt || new Date().toISOString(),
    updatedAt:
      data.updatedAt instanceof Timestamp
        ? data.updatedAt.toDate().toISOString()
        : data.updatedAt || new Date().toISOString(),
  };
}

export const storiesService = {
  /**
   * Get all stories for a project
   */
  async getProjectStories(projectId: string): Promise<Story[]> {
    console.log(`[storiesService] Fetching stories for project: ${projectId}`);

    try {
      const storiesRef = collection(db, PROJECTS_COLLECTION, projectId, 'stories');
      const querySnapshot = await getDocs(storiesRef);

      const stories = querySnapshot.docs.map((doc) => convertToStory(doc.id, doc.data()));

      // Sort by creation date (newest first) in memory
      stories.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

      console.log(`[storiesService] Fetched ${stories.length} stories`);
      return stories;
    } catch (error) {
      console.error('[storiesService] Error fetching stories:', error);
      throw error;
    }
  },

  /**
   * Get a single story by ID
   * Note: Requires projectId to construct the correct path
   */
  async getStory(storyId: string, projectId: string): Promise<Story | null> {
    console.log(`[storiesService] Fetching story: ${storyId} from project: ${projectId}`);

    try {
      const docRef = doc(db, PROJECTS_COLLECTION, projectId, 'stories', storyId);
      const docSnap = await getDoc(docRef);

      if (!docSnap.exists()) {
        console.log('[storiesService] Story not found');
        return null;
      }

      return convertToStory(docSnap.id, docSnap.data());
    } catch (error) {
      console.error('[storiesService] Error fetching story:', error);
      throw error;
    }
  },

  /**
   * Create a new story
   */
  async create(
    storyData: Omit<Story, 'id' | 'createdAt' | 'updatedAt' | 'slides'>
  ): Promise<string> {
    console.log('[storiesService] Creating story:', storyData.title, 'in project:', storyData.projectId);

    try {
      const storiesRef = collection(db, PROJECTS_COLLECTION, storyData.projectId, 'stories');
      const docRef = await addDoc(storiesRef, {
        ...storyData,
        slides: [], // Start with empty slides array
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      console.log('[storiesService] Story created with ID:', docRef.id);
      return docRef.id;
    } catch (error) {
      console.error('[storiesService] Error creating story:', error);
      throw error;
    }
  },

  /**
   * Update a story
   */
  async update(id: string, projectId: string, updates: Partial<Story>): Promise<void> {
    console.log('[storiesService] Updating story:', id, 'in project:', projectId);

    try {
      const storyRef = doc(db, PROJECTS_COLLECTION, projectId, 'stories', id);
      await updateDoc(storyRef, {
        ...updates,
        updatedAt: serverTimestamp(),
      });

      console.log('[storiesService] Story updated successfully');
    } catch (error) {
      console.error('[storiesService] Error updating story:', error);
      throw error;
    }
  },

  /**
   * Update story slides
   */
  async updateSlides(id: string, projectId: string, slides: Slide[]): Promise<void> {
    console.log('[storiesService] Updating slides for story:', id, 'in project:', projectId);

    try {
      const storyRef = doc(db, PROJECTS_COLLECTION, projectId, 'stories', id);
      await updateDoc(storyRef, {
        slides,
        updatedAt: serverTimestamp(),
      });

      console.log('[storiesService] Slides updated successfully');
    } catch (error) {
      console.error('[storiesService] Error updating slides:', error);
      throw error;
    }
  },

  /**
   * Delete a story
   */
  async delete(id: string, projectId: string): Promise<void> {
    console.log('[storiesService] Deleting story:', id, 'from project:', projectId);

    try {
      await deleteDoc(doc(db, PROJECTS_COLLECTION, projectId, 'stories', id));
      console.log('[storiesService] Story deleted successfully');
    } catch (error) {
      console.error('[storiesService] Error deleting story:', error);
      throw error;
    }
  },
};
