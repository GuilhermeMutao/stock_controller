'use client';

import { useState } from 'react';
import { FileUpload } from '@/components/FileUpload';
import { ProductsTable } from '@/components/ProductsTable';
import { UploadProgress } from '@/components/UploadProgress';
import { UploadHistory } from '@/components/UploadHistory';
import { Upload, Package, History } from 'lucide-react';

type View = 'upload' | 'products' | 'history';

export default function Home() {
  const [currentView, setCurrentView] = useState<View>('upload');
  const [currentUploadId, setCurrentUploadId] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  const navigate = (view: View) => {
    if (view === 'upload') {
      // Reset upload UI so a new file can be selected without reload
      setShowSuccess(false);
      setIsUploading(false);
      setCurrentUploadId(null);
    }
    setCurrentView(view);
  };

  const handleUploadStart = (uploadId: string) => {
    setCurrentUploadId(uploadId);
    setIsUploading(true);
    setShowSuccess(false);
  };

  const handleUploadComplete = () => {
    setIsUploading(false);
    setShowSuccess(true);
  };

  const handleViewProducts = (uploadId?: string) => {
    if (uploadId) {
      setCurrentUploadId(uploadId);
    }
    navigate('products');
  };

  return (
    <main className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-3">
              <Package className="h-8 w-8 text-primary-600" />
              <h1 className="text-2xl font-bold text-gray-900">Product Manager</h1>
            </div>
            <nav className="flex space-x-2">
              <button
                onClick={() => navigate('upload')}
                className={`flex items-center px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  currentView === 'upload'
                    ? 'bg-primary-100 text-primary-700'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <Upload className="h-4 w-4 mr-2" />
                Upload
              </button>
              <button
                onClick={() => navigate('products')}
                className={`flex items-center px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  currentView === 'products'
                    ? 'bg-primary-100 text-primary-700'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <Package className="h-4 w-4 mr-2" />
                Products
              </button>
              <button
                onClick={() => navigate('history')}
                className={`flex items-center px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  currentView === 'history'
                    ? 'bg-primary-100 text-primary-700'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <History className="h-4 w-4 mr-2" />
                History
              </button>
            </nav>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {currentView === 'upload' && (
          <div className="space-y-6">
            {!isUploading && !showSuccess && (
              <FileUpload onUploadStart={handleUploadStart} />
            )}

            {isUploading && currentUploadId && (
              <UploadProgress
                uploadId={currentUploadId}
                onComplete={handleUploadComplete}
              />
            )}

            {showSuccess && (
              <div className="bg-green-50 border border-green-200 rounded-xl p-8 text-center">
                <div className="flex justify-center mb-4">
                  <div className="h-16 w-16 bg-green-100 rounded-full flex items-center justify-center">
                    <svg
                      className="h-8 w-8 text-green-600"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                  </div>
                </div>
                <h2 className="text-xl font-semibold text-green-900 mb-2">
                  Upload Complete!
                </h2>
                <p className="text-green-700 mb-6">
                  Your products have been successfully uploaded and processed.
                </p>
                <div className="flex items-center justify-center gap-3 flex-wrap">
                  <button
                    onClick={() => handleViewProducts(currentUploadId || undefined)}
                    className="inline-flex items-center px-6 py-3 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 transition-colors"
                  >
                    <Package className="h-5 w-5 mr-2" />
                    View Products
                  </button>
                  <button
                    onClick={() => navigate('upload')}
                    className="inline-flex items-center px-6 py-3 bg-white text-green-700 border border-green-200 rounded-lg font-medium hover:bg-green-50 transition-colors"
                  >
                    Upload Another
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {currentView === 'products' && (
          <ProductsTable uploadId={currentUploadId} />
        )}

        {currentView === 'history' && (
          <UploadHistory onViewProducts={handleViewProducts} />
        )}
      </div>
    </main>
  );
}
