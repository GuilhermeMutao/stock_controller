'use client';

import { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, FileText, AlertCircle } from 'lucide-react';
import { uploadCsv } from '@/lib/api';

interface FileUploadProps {
  onUploadStart: (uploadId: string) => void;
}

export function FileUpload({ onUploadStart }: FileUploadProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (file) {
      setSelectedFile(file);
      setError(null);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'text/csv': ['.csv'],
    },
    maxFiles: 1,
    multiple: false,
  });

  const handleUpload = async () => {
    if (!selectedFile) return;

    setIsUploading(true);
    setError(null);

    try {
      const { uploadId } = await uploadCsv(selectedFile, (progress) => {
        setUploadProgress(progress);
      });

      onUploadStart(uploadId);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to upload file. Please try again.');
    } finally {
      // Always release the local UI state so the user can start another upload
      setIsUploading(false);
      setSelectedFile(null);
      setUploadProgress(0);
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8">
      <div className="text-center mb-6">
        <h2 className="text-xl font-semibold text-gray-900">Upload Products CSV</h2>
        <p className="text-gray-500 mt-1">
          Upload a CSV file with products to process and store with exchange rates
        </p>
      </div>

      <div
        {...getRootProps()}
        className={`border-2 border-dashed rounded-xl p-12 text-center cursor-pointer transition-colors ${
          isDragActive
            ? 'border-primary-500 bg-primary-50'
            : selectedFile
            ? 'border-green-300 bg-green-50'
            : 'border-gray-300 hover:border-primary-400 hover:bg-gray-50'
        }`}
      >
        <input {...getInputProps()} />
        
        <div className="flex flex-col items-center">
          {selectedFile ? (
            <>
              <div className="h-16 w-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
                <FileText className="h-8 w-8 text-green-600" />
              </div>
              <p className="text-lg font-medium text-gray-900">{selectedFile.name}</p>
              <p className="text-sm text-gray-500 mt-1">
                {formatFileSize(selectedFile.size)}
              </p>
              <p className="text-sm text-primary-600 mt-3">
                Click or drag another file to replace
              </p>
            </>
          ) : (
            <>
              <div className="h-16 w-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                <Upload className="h-8 w-8 text-gray-400" />
              </div>
              {isDragActive ? (
                <p className="text-lg font-medium text-primary-600">Drop the file here</p>
              ) : (
                <>
                  <p className="text-lg font-medium text-gray-700">
                    Drag & drop your CSV file here
                  </p>
                  <p className="text-sm text-gray-500 mt-1">
                    or click to browse files
                  </p>
                </>
              )}
            </>
          )}
        </div>
      </div>

      {error && (
        <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start">
          <AlertCircle className="h-5 w-5 text-red-500 mr-3 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      {selectedFile && !isUploading && (
        <div className="mt-6 flex justify-center">
          <button
            onClick={handleUpload}
            className="inline-flex items-center px-6 py-3 bg-primary-600 text-white rounded-lg font-medium hover:bg-primary-700 transition-colors shadow-sm"
          >
            <Upload className="h-5 w-5 mr-2" />
            Upload & Process
          </button>
        </div>
      )}

      {isUploading && (
        <div className="mt-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-700">Uploading...</span>
            <span className="text-sm text-gray-500">{uploadProgress}%</span>
          </div>
          <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-primary-600 transition-all duration-300"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
        </div>
      )}

      <div className="mt-8 p-4 bg-gray-50 rounded-lg">
        <h3 className="text-sm font-medium text-gray-700 mb-2">CSV Format Requirements:</h3>
        <ul className="text-sm text-gray-500 space-y-1">
          <li>• Columns: <code className="bg-gray-200 px-1 rounded">name</code>, <code className="bg-gray-200 px-1 rounded">price</code>, <code className="bg-gray-200 px-1 rounded">expiration</code></li>
          <li>• Delimiter: semicolon (;)</li>
          <li>• Price format: $XX.XX</li>
          <li>• Date format: M/D/YYYY</li>
        </ul>
      </div>
    </div>
  );
}
