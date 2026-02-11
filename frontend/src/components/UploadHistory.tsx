'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getUploads, deleteUpload, Upload } from '@/lib/api';
import { formatDate } from '@/lib/utils';
import {
  FileText,
  Trash2,
  Eye,
  CheckCircle,
  XCircle,
  Loader2,
  Clock,
} from 'lucide-react';

interface UploadHistoryProps {
  onViewProducts: (uploadId: string) => void;
}

export function UploadHistory({ onViewProducts }: UploadHistoryProps) {
  const queryClient = useQueryClient();

  const { data: uploads, isLoading, isError } = useQuery({
    queryKey: ['uploads'],
    queryFn: getUploads,
  });

  const deleteMutation = useMutation({
    mutationFn: deleteUpload,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['uploads'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });

  const getStatusIcon = (status: Upload['status']) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'failed':
        return <XCircle className="h-5 w-5 text-red-500" />;
      case 'processing':
        return <Loader2 className="h-5 w-5 text-primary-500 animate-spin" />;
      default:
        return <Clock className="h-5 w-5 text-gray-500" />;
    }
  };

  const getStatusBadge = (status: Upload['status']) => {
    const styles = {
      completed: 'bg-green-100 text-green-800',
      failed: 'bg-red-100 text-red-800',
      processing: 'bg-blue-100 text-blue-800',
      pending: 'bg-gray-100 text-gray-800',
    };

    return (
      <span
        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${styles[status]}`}
      >
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    );
  };

  const handleDelete = (uploadId: string, filename: string) => {
    if (
      confirm(`Are you sure you want to delete "${filename}" and all its products?`)
    ) {
      deleteMutation.mutate(uploadId);
    }
  };

  if (isLoading) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
        <Loader2 className="h-8 w-8 text-primary-600 animate-spin mx-auto" />
        <p className="mt-4 text-gray-500">Loading upload history...</p>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
        <XCircle className="h-12 w-12 text-red-500 mx-auto" />
        <p className="mt-4 text-red-600">Failed to load upload history.</p>
      </div>
    );
  }

  if (!uploads?.length) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
        <FileText className="h-12 w-12 text-gray-400 mx-auto" />
        <h3 className="mt-4 text-lg font-medium text-gray-900">No uploads yet</h3>
        <p className="mt-2 text-gray-500">
          Upload a CSV file to see your upload history here.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200">
      <div className="px-6 py-4 border-b border-gray-200">
        <h2 className="text-lg font-semibold text-gray-900">Upload History</h2>
      </div>

      <div className="divide-y divide-gray-200">
        {uploads.map((upload) => (
          <div
            key={upload.id}
            className="px-6 py-4 flex items-center justify-between hover:bg-gray-50"
          >
            <div className="flex items-center gap-4">
              {getStatusIcon(upload.status)}
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-medium text-gray-900">
                    {upload.filename}
                  </h3>
                  {getStatusBadge(upload.status)}
                </div>
                <div className="mt-1 text-sm text-gray-500">
                  {upload.processedRows.toLocaleString()} products •{' '}
                  {upload.failedRows > 0 && (
                    <span className="text-red-500">
                      {upload.failedRows.toLocaleString()} failed •{' '}
                    </span>
                  )}
                  Uploaded {formatDate(upload.createdAt)}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {upload.status === 'completed' && (
                <button
                  onClick={() => onViewProducts(upload.id)}
                  className="inline-flex items-center px-3 py-1.5 text-sm font-medium text-primary-700 bg-primary-50 rounded-lg hover:bg-primary-100 transition-colors"
                >
                  <Eye className="h-4 w-4 mr-1" />
                  View Products
                </button>
              )}
              <button
                onClick={() => handleDelete(upload.id, upload.filename)}
                disabled={deleteMutation.isPending}
                className="inline-flex items-center px-3 py-1.5 text-sm font-medium text-red-700 bg-red-50 rounded-lg hover:bg-red-100 transition-colors disabled:opacity-50"
              >
                {deleteMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Trash2 className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
