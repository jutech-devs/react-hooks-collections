import { useState, useCallback } from 'react';

interface FileUploadOptions {
  maxSize?: number; // in bytes
  allowedTypes?: string[];
  multiple?: boolean;
  onProgress?: (progress: number) => void;
  onSuccess?: (response: any) => void;
  onError?: (error: string) => void;
}

interface UploadedFile {
  file: File;
  id: string;
  progress: number;
  status: 'pending' | 'uploading' | 'success' | 'error';
  error?: string;
  response?: any;
}

interface UseFileUploadReturn {
  files: UploadedFile[];
  isDragging: boolean;
  upload: (url: string, options?: RequestInit) => Promise<void>;
  removeFile: (id: string) => void;
  clearFiles: () => void;
  getRootProps: () => React.HTMLAttributes<HTMLDivElement>;
  getInputProps: () => React.InputHTMLAttributes<HTMLInputElement>;
}

export function useFileUpload(options: FileUploadOptions = {}): UseFileUploadReturn {
  const {
    maxSize = 10 * 1024 * 1024, // 10MB
    allowedTypes = [],
    multiple = true,
    onProgress,
    onSuccess,
    onError,
  } = options;

  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [isDragging, setIsDragging] = useState(false);

  const validateFile = useCallback((file: File): string | null => {
    if (maxSize && file.size > maxSize) {
      return `File size exceeds ${maxSize / 1024 / 1024}MB limit`;
    }
    
    if (allowedTypes.length > 0 && allowedTypes.indexOf(file.type) === -1) {
      return `File type ${file.type} is not allowed`;
    }
    
    return null;
  }, [maxSize, allowedTypes]);

  const addFiles = useCallback((fileList: FileList | File[]) => {
    const newFiles: UploadedFile[] = [];
    
    Array.from(fileList).forEach(file => {
      const error = validateFile(file);
      
      newFiles.push({
        file,
        id: Math.random().toString(36).substr(2, 9),
        progress: 0,
        status: error ? 'error' : 'pending',
        error: error || undefined,
      });
    });

    setFiles(prev => multiple ? [...prev, ...newFiles] : newFiles);
  }, [validateFile, multiple]);

  const upload = useCallback(async (url: string, requestOptions: RequestInit = {}) => {
    const pendingFiles = files.filter(f => f.status === 'pending');
    
    for (const uploadFile of pendingFiles) {
      setFiles(prev => prev.map(f => 
        f.id === uploadFile.id ? { ...f, status: 'uploading' as const } : f
      ));

      try {
        const formData = new FormData();
        formData.append('file', uploadFile.file);

        const xhr = new XMLHttpRequest();
        
        xhr.upload.onprogress = (event) => {
          if (event.lengthComputable) {
            const progress = (event.loaded / event.total) * 100;
            
            setFiles(prev => prev.map(f => 
              f.id === uploadFile.id ? { ...f, progress } : f
            ));
            
            onProgress?.(progress);
          }
        };

        const response = await new Promise<any>((resolve, reject) => {
          xhr.onload = () => {
            if (xhr.status >= 200 && xhr.status < 300) {
              try {
                resolve(JSON.parse(xhr.responseText));
              } catch {
                resolve(xhr.responseText);
              }
            } else {
              reject(new Error(`Upload failed: ${xhr.statusText}`));
            }
          };
          
          xhr.onerror = () => reject(new Error('Upload failed'));
          
          xhr.open('POST', url);
          
          // Apply custom headers
          if (requestOptions.headers) {
            const headers = requestOptions.headers as Record<string, string>;
            for (const key in headers) {
              if (headers.hasOwnProperty(key)) {
                xhr.setRequestHeader(key, headers[key]);
              }
            }
          }
          
          xhr.send(formData);
        });

        setFiles(prev => prev.map(f => 
          f.id === uploadFile.id 
            ? { ...f, status: 'success' as const, progress: 100, response }
            : f
        ));

        onSuccess?.(response);
      } catch (error: any) {
        setFiles(prev => prev.map(f => 
          f.id === uploadFile.id 
            ? { ...f, status: 'error' as const, error: error.message }
            : f
        ));

        onError?.(error.message);
      }
    }
  }, [files, onProgress, onSuccess, onError]);

  const removeFile = useCallback((id: string) => {
    setFiles(prev => prev.filter(f => f.id !== id));
  }, []);

  const clearFiles = useCallback(() => {
    setFiles([]);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const droppedFiles = e.dataTransfer.files;
    if (droppedFiles.length > 0) {
      addFiles(droppedFiles);
    }
  }, [addFiles]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = e.target.files;
    if (selectedFiles && selectedFiles.length > 0) {
      addFiles(selectedFiles);
    }
  }, [addFiles]);

  const getRootProps = useCallback(() => ({
    onDrop: handleDrop,
    onDragOver: handleDragOver,
    onDragLeave: handleDragLeave,
  }), [handleDrop, handleDragOver, handleDragLeave]);

  const getInputProps = useCallback(() => ({
    type: 'file' as const,
    multiple,
    accept: allowedTypes.join(','),
    onChange: handleFileSelect,
    style: { display: 'none' as const },
  }), [multiple, allowedTypes, handleFileSelect]);

  return {
    files,
    isDragging,
    upload,
    removeFile,
    clearFiles,
    getRootProps,
    getInputProps,
  };
}