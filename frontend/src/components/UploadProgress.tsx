'use client';

import { useEffect, useState } from 'react';
import { getUploadProgress } from '@/lib/api';
import { Loader2, CheckCircle, AlertCircle, FileText } from 'lucide-react';

interface UploadProgressProps {
  uploadId: string;
  onComplete: () => void;
}

interface ProgressData {
  uploadId: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  totalRows: number;
  processedRows: number;
  failedRows: number;
  errorMessage?: string;
}

export function UploadProgress({ uploadId, onComplete }: UploadProgressProps) {
  const [progress, setProgress] = useState<ProgressData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let intervalId: NodeJS.Timeout;
    let isActive = true;

    const pollProgress = async () => {
      try {
        const data = await getUploadProgress(uploadId);
        if (isActive) {
          setProgress(data);

          if (data.status === 'completed') {
            clearInterval(intervalId);
            setTimeout(() => {
              onComplete();
            }, 1000);
          } else if (data.status === 'failed') {
            clearInterval(intervalId);
            setError(data.errorMessage || 'Upload failed');
          }
        }
      } catch (err) {
        console.error('Failed to fetch progress:', err);
      }
    };

    pollProgress();
    intervalId = setInterval(pollProgress, 500);

    return () => {
      isActive = false;
      clearInterval(intervalId);
    };
  }, [uploadId, onComplete]);

  const getProgressPercentage = (): number => {
    if (!progress || progress.totalRows === 0) return 0;
    return Math.round((progress.processedRows / progress.totalRows) * 100);
  };

  const formatNumber = (num: number): string => {
    return new Intl.NumberFormat('en-US').format(num);
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8">
      <div className="flex flex-col items-center">
        {/* Icon */}
        <div className="mb-6">
          {progress?.status === 'completed' ? (
            <div className="h-20 w-20 bg-green-100 rounded-full flex items-center justify-center">
              <CheckCircle className="h-10 w-10 text-green-600" />
            </div>
          ) : progress?.status === 'failed' ? (
            <div className="h-20 w-20 bg-red-100 rounded-full flex items-center justify-center">
              <AlertCircle className="h-10 w-10 text-red-600" />
            </div>
          ) : (
            <div className="h-20 w-20 bg-primary-100 rounded-full flex items-center justify-center">
              <Loader2 className="h-10 w-10 text-primary-600 animate-spin" />
            </div>
          )}
        </div>

        {/* Status Text */}
        <h2 className="text-xl font-semibold text-gray-900 mb-2">
          {progress?.status === 'completed'
            ? 'Processing Complete!'
            : progress?.status === 'failed'
            ? 'Processing Failed'
            : 'Processing Your File...'}
        </h2>

        {progress?.status !== 'completed' && progress?.status !== 'failed' && (
          <p className="text-gray-500 mb-6">
            Please wait while we process your CSV file and fetch exchange rates
          </p>
        )}

        {/* Progress Bar */}
        {progress && progress.totalRows > 0 && (
          <div className="w-full max-w-md mb-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-700">
                Progress
              </span>
              <span className="text-sm font-medium text-primary-600">
                {getProgressPercentage()}%
              </span>
            </div>
            <div className="h-3 bg-gray-200 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  progress.status === 'completed'
                    ? 'bg-green-500'
                    : progress.status === 'failed'
                    ? 'bg-red-500'
                    : 'bg-primary-600'
                }`}
                style={{ width: `${getProgressPercentage()}%` }}
              />
            </div>
          </div>
        )}

        {/* Stats */}
        {progress && (
          <div className="grid grid-cols-3 gap-8 text-center">
            <div className="p-4 bg-gray-50 rounded-lg">
              <p className="text-2xl font-bold text-gray-900">
                {formatNumber(progress.totalRows)}
              </p>
              <p className="text-sm text-gray-500">Total Rows</p>
            </div>
            <div className="p-4 bg-green-50 rounded-lg">
              <p className="text-2xl font-bold text-green-600">
                {formatNumber(progress.processedRows)}
              </p>
              <p className="text-sm text-gray-500">Processed</p>
            </div>
            <div className="p-4 bg-red-50 rounded-lg">
              <p className="text-2xl font-bold text-red-600">
                {formatNumber(progress.failedRows)}
              </p>
              <p className="text-sm text-gray-500">Failed</p>
            </div>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="mt-6 p-4 bg-red-50 border border-red-200 rounded-lg w-full max-w-md">
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}
      </div>
    </div>
  );
}
