import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { uploadCsv, getUploadProgress } from '../lib/api';
import { Icon } from '../components';

export default function UploadScreen({ navigation }: any) {
  const [selectedFile, setSelectedFile] = useState<DocumentPicker.DocumentPickerAsset | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [processingProgress, setProcessingProgress] = useState<any>(null);
  const [uploadId, setUploadId] = useState<string | null>(null);
  const [showSuccess, setShowSuccess] = useState(false);

  const pickDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'text/csv',
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets.length > 0) {
        setSelectedFile(result.assets[0]);
        setShowSuccess(false);
      }
    } catch (err) {
      Alert.alert('Error', 'Failed to pick document');
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    setIsUploading(true);
    setUploadProgress(0);

    try {
      const { uploadId: id } = await uploadCsv(
        selectedFile.uri,
        selectedFile.name,
        (progress) => setUploadProgress(progress)
      );
      setUploadId(id);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to upload file');
      setIsUploading(false);
    }
  };

  // Poll for processing progress
  useEffect(() => {
    if (!uploadId) return;

    const pollProgress = async () => {
      try {
        const progress = await getUploadProgress(uploadId);
        setProcessingProgress(progress);

        if (progress.status === 'completed') {
          setIsUploading(false);
          setShowSuccess(true);
          setSelectedFile(null);
          setUploadId(null);
        } else if (progress.status === 'failed') {
          Alert.alert('Error', progress.errorMessage || 'Processing failed');
          setIsUploading(false);
          setUploadId(null);
        }
      } catch (err) {
        console.error('Progress poll error:', err);
      }
    };

    const interval = setInterval(pollProgress, 500);
    return () => clearInterval(interval);
  }, [uploadId]);

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const getProgressPercentage = (): number => {
    if (!processingProgress || processingProgress.totalRows === 0) return 0;
    return Math.round((processingProgress.processedRows / processingProgress.totalRows) * 100);
  };

  return (
    <View style={styles.container}>
      {/* Success Message */}
      {showSuccess && (
        <View style={styles.successCard}>
          <Icon name="check-circle" size={60} color="#22c55e" />
          <Text style={styles.successTitle}>Upload Complete!</Text>
          <Text style={styles.successText}>
            Your products have been successfully processed.
          </Text>
          <TouchableOpacity
            style={styles.viewButton}
            onPress={() => navigation.navigate('Products')}
          >
            <Text style={styles.viewButtonText}>View Products</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* File Picker */}
      {!showSuccess && !isUploading && (
        <>
          <TouchableOpacity style={styles.pickerCard} onPress={pickDocument}>
            {selectedFile ? (
              <>
                <View style={styles.fileIconContainer}>
                  <Icon name="document" size={40} color="#22c55e" />
                </View>
                <Text style={styles.fileName}>{selectedFile.name}</Text>
                <Text style={styles.fileSize}>
                  {selectedFile.size ? formatFileSize(selectedFile.size) : ''}
                </Text>
                <Text style={styles.changeFile}>Tap to change file</Text>
              </>
            ) : (
              <>
                <View style={styles.uploadIconContainer}>
                  <Icon name="cloud-upload" size={50} color="#9ca3af" />
                </View>
                <Text style={styles.pickerTitle}>Select CSV File</Text>
                <Text style={styles.pickerSubtitle}>Tap to browse files</Text>
              </>
            )}
          </TouchableOpacity>

          {selectedFile && (
            <TouchableOpacity style={styles.uploadButton} onPress={handleUpload}>
              <Icon name="upload" size={20} color="white" />
              <Text style={styles.uploadButtonText}>Upload & Process</Text>
            </TouchableOpacity>
          )}

          <View style={styles.infoCard}>
            <Text style={styles.infoTitle}>CSV Format Requirements:</Text>
            <Text style={styles.infoText}>• Columns: name, price, expiration</Text>
            <Text style={styles.infoText}>• Delimiter: semicolon (;)</Text>
            <Text style={styles.infoText}>• Price format: $XX.XX</Text>
            <Text style={styles.infoText}>• Date format: M/D/YYYY</Text>
          </View>
        </>
      )}

      {/* Upload Progress */}
      {isUploading && (
        <View style={styles.progressCard}>
          <ActivityIndicator size="large" color="#3b82f6" />
          <Text style={styles.progressTitle}>
            {uploadId ? 'Processing...' : 'Uploading...'}
          </Text>

          {!uploadId && (
            <View style={styles.progressBarContainer}>
              <View style={[styles.progressBar, { width: `${uploadProgress}%` }]} />
            </View>
          )}

          {processingProgress && (
            <>
              <View style={styles.progressBarContainer}>
                <View
                  style={[styles.progressBar, { width: `${getProgressPercentage()}%` }]}
                />
              </View>
              <Text style={styles.progressText}>
                {getProgressPercentage()}% - {processingProgress.processedRows?.toLocaleString()} / {processingProgress.totalRows?.toLocaleString()} rows
              </Text>
            </>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
    padding: 16,
  },
  pickerCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 32,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#e5e7eb',
    borderStyle: 'dashed',
    marginBottom: 16,
  },
  uploadIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#f3f4f6',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  fileIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#dcfce7',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  pickerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 4,
  },
  pickerSubtitle: {
    fontSize: 14,
    color: '#9ca3af',
  },
  fileName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
    textAlign: 'center',
  },
  fileSize: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 8,
  },
  changeFile: {
    fontSize: 14,
    color: '#3b82f6',
  },
  uploadButton: {
    backgroundColor: '#3b82f6',
    borderRadius: 12,
    paddingVertical: 16,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  uploadButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  infoCard: {
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 13,
    color: '#6b7280',
    marginBottom: 4,
  },
  progressCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 32,
    alignItems: 'center',
  },
  progressTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#374151',
    marginTop: 16,
    marginBottom: 16,
  },
  progressBarContainer: {
    width: '100%',
    height: 8,
    backgroundColor: '#e5e7eb',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressBar: {
    height: '100%',
    backgroundColor: '#3b82f6',
    borderRadius: 4,
  },
  progressText: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 8,
  },
  successCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 32,
    alignItems: 'center',
  },
  successTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#22c55e',
    marginTop: 16,
    marginBottom: 8,
  },
  successText: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    marginBottom: 24,
  },
  viewButton: {
    backgroundColor: '#22c55e',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 32,
  },
  viewButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
});
