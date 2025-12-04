import { ref, uploadBytesResumable, getDownloadURL, deleteObject } from 'firebase/storage';
import { storage } from '@/lib/firebase';

export interface UploadProgress {
  bytesTransferred: number;
  totalBytes: number;
  progress: number;
}

export const storageService = {
  /**
   * Upload a file to Firebase Storage
   * @param file The file to upload
   * @param path The storage path (e.g., 'projects/PROJECT_ID/assets/filename.jpg')
   * @param onProgress Optional callback for upload progress
   * @returns Promise resolving to the download URL
   */
  async uploadFile(
    file: File,
    path: string,
    onProgress?: (progress: UploadProgress) => void
  ): Promise<string> {
    console.log(`[storageService] Uploading file to: ${path}`);

    const storageRef = ref(storage, path);
    const uploadTask = uploadBytesResumable(storageRef, file);

    return new Promise((resolve, reject) => {
      uploadTask.on(
        'state_changed',
        (snapshot) => {
          const progress = {
            bytesTransferred: snapshot.bytesTransferred,
            totalBytes: snapshot.totalBytes,
            progress: (snapshot.bytesTransferred / snapshot.totalBytes) * 100,
          };

          console.log(`[storageService] Upload progress: ${progress.progress.toFixed(1)}%`);

          if (onProgress) {
            onProgress(progress);
          }
        },
        (error) => {
          console.error('[storageService] Upload error:', error);
          reject(error);
        },
        async () => {
          try {
            const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
            console.log('[storageService] Upload complete:', downloadURL);
            resolve(downloadURL);
          } catch (error) {
            reject(error);
          }
        }
      );
    });
  },

  /**
   * Delete a file from Firebase Storage
   * @param path The storage path of the file to delete
   */
  async deleteFile(path: string): Promise<void> {
    console.log(`[storageService] Deleting file: ${path}`);

    try {
      const storageRef = ref(storage, path);
      await deleteObject(storageRef);
      console.log('[storageService] File deleted successfully');
    } catch (error) {
      console.error('[storageService] Error deleting file:', error);
      throw error;
    }
  },

  /**
   * Generate a storage path for an uploaded asset
   * @param projectId The project ID
   * @param fileName The file name
   * @param type The asset type (e.g., 'image', 'video', 'document')
   * @returns The full storage path
   */
  generateAssetPath(projectId: string, fileName: string, type: string = 'asset'): string {
    const timestamp = Date.now();
    const sanitizedFileName = fileName.replace(/[^a-zA-Z0-9.-]/g, '_');
    return `projects/${projectId}/assets/${type}/${timestamp}_${sanitizedFileName}`;
  },

  /**
   * Get file extension from filename
   */
  getFileExtension(fileName: string): string {
    const parts = fileName.split('.');
    return parts.length > 1 ? parts[parts.length - 1].toLowerCase() : '';
  },

  /**
   * Determine file type from extension
   */
  getFileType(fileName: string): 'image' | 'video' | 'document' | 'other' {
    const ext = this.getFileExtension(fileName);

    const imageExts = ['jpg', 'jpeg', 'png', 'gif', 'svg', 'webp', 'bmp'];
    const videoExts = ['mp4', 'webm', 'ogg', 'mov', 'avi'];
    const documentExts = ['pdf', 'doc', 'docx', 'txt', 'csv', 'json'];

    if (imageExts.includes(ext)) return 'image';
    if (videoExts.includes(ext)) return 'video';
    if (documentExts.includes(ext)) return 'document';
    return 'other';
  },

  /**
   * Validate file size (in MB)
   */
  validateFileSize(file: File, maxSizeMB: number = 10): boolean {
    const fileSizeMB = file.size / (1024 * 1024);
    return fileSizeMB <= maxSizeMB;
  },
};
