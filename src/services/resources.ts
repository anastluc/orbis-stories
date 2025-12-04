import {
  collection,
  query,
  where,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  Timestamp,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Resource } from '@/types';

const RESOURCES_COLLECTION = 'resources';

/**
 * Convert Firestore document data to Resource
 */
function convertToResource(id: string, data: any): Resource {
  return {
    id,
    projectId: data.projectId,
    source: data.source,
    sourceId: data.sourceId,
    type: data.type,
    title: data.title,
    description: data.description,
    tags: data.tags || [],
    metadata: {
      fetchedAt:
        data.metadata?.fetchedAt instanceof Timestamp
          ? data.metadata.fetchedAt.toDate().toISOString()
          : data.metadata?.fetchedAt || new Date().toISOString(),
      ...data.metadata,
    },
    raw: data.raw,
    analysis: data.analysis,
    storagePath: data.storagePath,
    thumbnailUrl: data.thumbnailUrl,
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

export const resourcesService = {
  /**
   * Get all resources for a project
   */
  async getProjectResources(projectId: string): Promise<Resource[]> {
    console.log(`[resourcesService] Fetching resources for project: ${projectId}`);

    try {
      const q = query(collection(db, RESOURCES_COLLECTION), where('projectId', '==', projectId));

      const querySnapshot = await getDocs(q);

      const resources = querySnapshot.docs.map((doc) => convertToResource(doc.id, doc.data()));

      // Sort by creation date (newest first) in memory
      resources.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

      console.log(`[resourcesService] Fetched ${resources.length} resources`);
      return resources;
    } catch (error) {
      console.error('[resourcesService] Error fetching resources:', error);
      throw error;
    }
  },

  /**
   * Create a new resource
   */
  async create(resourceData: Omit<Resource, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    console.log('[resourcesService] Creating resource:', resourceData.title);
    console.log('[resourcesService] Resource data fields:', {
      projectId: resourceData.projectId,
      source: resourceData.source,
      sourceId: resourceData.sourceId,
      type: resourceData.type,
      createdBy: resourceData.createdBy,
      hasDescription: !!resourceData.description,
      hasTags: !!resourceData.tags,
      hasMetadata: !!resourceData.metadata,
      hasRaw: !!resourceData.raw,
    });

    try {
      const dataToWrite = {
        ...resourceData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      console.log('[resourcesService] Writing to Firestore collection:', RESOURCES_COLLECTION);
      const docRef = await addDoc(collection(db, RESOURCES_COLLECTION), dataToWrite);

      console.log('[resourcesService] Resource created with ID:', docRef.id);
      return docRef.id;
    } catch (error: any) {
      console.error('[resourcesService] Error creating resource:', error);
      console.error('[resourcesService] Error code:', error.code);
      console.error('[resourcesService] Error message:', error.message);
      console.error('[resourcesService] Failed resource data:', {
        projectId: resourceData.projectId,
        createdBy: resourceData.createdBy,
        source: resourceData.source,
      });
      throw error;
    }
  },

  /**
   * Update a resource
   */
  async update(id: string, updates: Partial<Resource>): Promise<void> {
    console.log('[resourcesService] Updating resource:', id);

    try {
      const resourceRef = doc(db, RESOURCES_COLLECTION, id);
      await updateDoc(resourceRef, {
        ...updates,
        updatedAt: serverTimestamp(),
      });

      console.log('[resourcesService] Resource updated successfully');
    } catch (error) {
      console.error('[resourcesService] Error updating resource:', error);
      throw error;
    }
  },

  /**
   * Delete a resource
   */
  async delete(id: string): Promise<void> {
    console.log('[resourcesService] Deleting resource:', id);

    try {
      await deleteDoc(doc(db, RESOURCES_COLLECTION, id));
      console.log('[resourcesService] Resource deleted successfully');
    } catch (error) {
      console.error('[resourcesService] Error deleting resource:', error);
      throw error;
    }
  },
};
