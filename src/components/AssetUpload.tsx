import { useState, useRef } from 'react';
import { storageService, type UploadProgress } from '@/services/storage';
import { resourcesService } from '@/services/resources';
import { useAuth } from '@/contexts/AuthContext';
import type { ResourceType } from '@/types';

interface AssetUploadProps {
  projectId: string;
  onUploadComplete?: () => void;
}

interface UploadingFile {
  file: File;
  progress: number;
  status: 'uploading' | 'complete' | 'error';
  error?: string;
}

export function AssetUpload({ projectId, onUploadComplete }: AssetUploadProps) {
  const { currentUser } = useAuth();
  const [uploadingFiles, setUploadingFiles] = useState<Map<string, UploadingFile>>(new Map());
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (files: FileList | null) => {
    if (!files || files.length === 0) return;

    Array.from(files).forEach((file) => {
      uploadFile(file);
    });
  };

  const uploadFile = async (file: File) => {
    if (!currentUser) {
      alert('You must be logged in to upload files');
      return;
    }

    // Validate file size (10 MB limit)
    if (!storageService.validateFileSize(file, 10)) {
      alert(`File "${file.name}" is too large. Maximum size is 10 MB.`);
      return;
    }

    const fileId = `${Date.now()}_${file.name}`;

    // Add file to uploading state
    setUploadingFiles((prev) => {
      const newMap = new Map(prev);
      newMap.set(fileId, {
        file,
        progress: 0,
        status: 'uploading',
      });
      return newMap;
    });

    try {
      // Determine file type
      const fileType = storageService.getFileType(file.name);

      // Generate storage path
      const storagePath = storageService.generateAssetPath(projectId, file.name, fileType);

      // Upload file with progress tracking
      const downloadURL = await storageService.uploadFile(file, storagePath, (progress) => {
        setUploadingFiles((prev) => {
          const newMap = new Map(prev);
          const fileData = newMap.get(fileId);
          if (fileData) {
            newMap.set(fileId, {
              ...fileData,
              progress: progress.progress,
            });
          }
          return newMap;
        });
      });

      // Create resource in Firestore
      const resourceType: ResourceType = fileType === 'image' ? 'image' : 'graphic';

      await resourcesService.create({
        projectId,
        source: 'uploaded',
        sourceId: fileId,
        type: resourceType,
        title: file.name,
        description: `Uploaded ${fileType}`,
        tags: [fileType, 'uploaded'],
        metadata: {
          fetchedAt: new Date().toISOString(),
          fileName: file.name,
          fileSize: file.size,
          fileType: file.type,
        },
        raw: {
          url: downloadURL,
          fileName: file.name,
          fileSize: file.size,
          fileType: file.type,
        },
        storagePath,
        thumbnailUrl: fileType === 'image' ? downloadURL : undefined,
        createdBy: currentUser.uid,
      });

      // Update status to complete
      setUploadingFiles((prev) => {
        const newMap = new Map(prev);
        const fileData = newMap.get(fileId);
        if (fileData) {
          newMap.set(fileId, {
            ...fileData,
            progress: 100,
            status: 'complete',
          });
        }
        return newMap;
      });

      // Remove from list after 2 seconds
      setTimeout(() => {
        setUploadingFiles((prev) => {
          const newMap = new Map(prev);
          newMap.delete(fileId);
          return newMap;
        });

        // Notify parent component
        if (onUploadComplete) {
          onUploadComplete();
        }
      }, 2000);
    } catch (error) {
      console.error('[AssetUpload] Upload error:', error);

      setUploadingFiles((prev) => {
        const newMap = new Map(prev);
        const fileData = newMap.get(fileId);
        if (fileData) {
          newMap.set(fileId, {
            ...fileData,
            status: 'error',
            error: error instanceof Error ? error.message : 'Upload failed',
          });
        }
        return newMap;
      });
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    handleFileSelect(e.dataTransfer.files);
  };

  return (
    <div className="space-y-4">
      {/* Drop Zone */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition ${
          isDragging
            ? 'border-blue-500 bg-blue-50'
            : 'border-gray-300 hover:border-gray-400 hover:bg-gray-50'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/*,video/*,.pdf,.doc,.docx,.txt,.csv,.json"
          onChange={(e) => handleFileSelect(e.target.files)}
          className="hidden"
        />

        <div className="space-y-2">
          <svg
            className="mx-auto h-12 w-12 text-gray-400"
            stroke="currentColor"
            fill="none"
            viewBox="0 0 48 48"
          >
            <path
              d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>

          <div className="text-sm text-gray-600">
            <span className="font-medium text-blue-600">Click to upload</span> or drag and drop
          </div>
          <p className="text-xs text-gray-500">
            Images, videos, PDFs, and documents (Max 10 MB)
          </p>
        </div>
      </div>

      {/* Uploading Files */}
      {uploadingFiles.size > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-medium text-gray-700">Uploads</h3>
          {Array.from(uploadingFiles.entries()).map(([fileId, fileData]) => (
            <div key={fileId} className="bg-white border rounded-lg p-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-gray-700 truncate flex-1">{fileData.file.name}</span>
                {fileData.status === 'complete' && (
                  <span className="text-green-600 text-xs ml-2">✓ Complete</span>
                )}
                {fileData.status === 'error' && (
                  <span className="text-red-600 text-xs ml-2">✗ Error</span>
                )}
              </div>

              {fileData.status === 'uploading' && (
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-blue-600 h-2 rounded-full transition-all"
                    style={{ width: `${fileData.progress}%` }}
                  ></div>
                </div>
              )}

              {fileData.status === 'error' && fileData.error && (
                <p className="text-xs text-red-600 mt-1">{fileData.error}</p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
