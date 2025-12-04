import {
  collection,
  addDoc,
  getDocs,
  query,
  where,
  doc,
  getDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Project } from '@/types';

const PROJECTS_COLLECTION = 'projects';

// Helper to convert Firestore document to Project type
function convertToProject(id: string, data: any): Project {
  return {
    id,
    name: data.name,
    description: data.description,
    ownerId: data.ownerId,
    createdAt: data.createdAt instanceof Timestamp
      ? data.createdAt.toDate().toISOString()
      : data.createdAt || new Date().toISOString(),
    updatedAt: data.updatedAt instanceof Timestamp
      ? data.updatedAt.toDate().toISOString()
      : data.updatedAt || new Date().toISOString(),
  };
}

export const projectsService = {
  async create(data: {
    name: string;
    description?: string;
    ownerId: string;
  }): Promise<string> {
    try {
      console.log('[projectsService] Creating project with data:', data);
      const docData = {
        name: data.name,
        description: data.description || '',
        ownerId: data.ownerId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      console.log('[projectsService] Document data to write:', docData);

      // Add timeout to detect hanging requests
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error('Request timeout after 10 seconds')), 10000);
      });

      const addDocPromise = addDoc(collection(db, PROJECTS_COLLECTION), docData);

      console.log('[projectsService] Waiting for Firestore response...');
      const projectRef = await Promise.race([addDocPromise, timeoutPromise]) as any;

      console.log('[projectsService] Project created successfully with ID:', projectRef.id);
      return projectRef.id;
    } catch (error: any) {
      console.error('[projectsService] Error creating project:', error);
      console.error('[projectsService] Error code:', error.code);
      console.error('[projectsService] Error message:', error.message);
      throw error;
    }
  },

  async getById(projectId: string): Promise<Project | null> {
    const projectRef = doc(db, PROJECTS_COLLECTION, projectId);
    const projectSnap = await getDoc(projectRef);

    if (!projectSnap.exists()) {
      return null;
    }

    return convertToProject(projectSnap.id, projectSnap.data());
  },

  async getUserProjects(userId: string): Promise<Project[]> {
    // Query without orderBy to avoid needing composite index
    const q = query(
      collection(db, PROJECTS_COLLECTION),
      where('ownerId', '==', userId)
    );

    const querySnapshot = await getDocs(q);
    const projects = querySnapshot.docs.map((doc) =>
      convertToProject(doc.id, doc.data())
    );

    // Sort in memory by updatedAt descending
    return projects.sort((a, b) =>
      new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
  },

  async update(
    projectId: string,
    data: Partial<Pick<Project, 'name' | 'description'>>
  ): Promise<void> {
    const projectRef = doc(db, PROJECTS_COLLECTION, projectId);
    await updateDoc(projectRef, {
      ...data,
      updatedAt: serverTimestamp(),
    });
  },

  async delete(projectId: string): Promise<void> {
    const projectRef = doc(db, PROJECTS_COLLECTION, projectId);
    await deleteDoc(projectRef);
  },
};
