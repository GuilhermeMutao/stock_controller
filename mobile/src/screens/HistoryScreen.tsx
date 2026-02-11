import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  RefreshControl,
} from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getUploads, deleteUpload, Upload } from '../lib/api';
import { Icon } from '../components';

export default function HistoryScreen({ navigation }: any) {
  const queryClient = useQueryClient();

  const { data: uploads, isLoading, isError, refetch, isFetching } = useQuery({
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

  const handleDelete = (uploadId: string, filename: string) => {
    Alert.alert(
      'Delete Upload',
      `Are you sure you want to delete "${filename}" and all its products?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => deleteMutation.mutate(uploadId),
        },
      ]
    );
  };

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getStatusColor = (status: Upload['status']): string => {
    switch (status) {
      case 'completed':
        return '#22c55e';
      case 'failed':
        return '#ef4444';
      case 'processing':
        return '#3b82f6';
      default:
        return '#9ca3af';
    }
  };

  const getStatusIcon = (status: Upload['status']): string => {
    switch (status) {
      case 'completed':
        return 'check-circle';
      case 'failed':
        return 'close';
      case 'processing':
        return 'sync';
      default:
        return 'clock';
    }
  };

  const renderUpload = ({ item }: { item: Upload }) => (
    <View style={styles.uploadCard}>
      <View style={styles.uploadHeader}>
        <Icon name={getStatusIcon(item.status)} size={24} color={getStatusColor(item.status)} />
        <View style={styles.uploadInfo}>
          <Text style={styles.filename} numberOfLines={1}>
            {item.filename}
          </Text>
          <View style={styles.statsRow}>
            <Text style={styles.statsText}>
              {item.processedRows.toLocaleString()} products
            </Text>
            {item.failedRows > 0 && (
              <Text style={styles.failedText}>
                • {item.failedRows.toLocaleString()} failed
              </Text>
            )}
          </View>
          <Text style={styles.dateText}>{formatDate(item.createdAt)}</Text>
        </View>
      </View>

      <View style={styles.uploadActions}>
        <View
          style={[
            styles.statusBadge,
            { backgroundColor: getStatusColor(item.status) + '20' },
          ]}
        >
          <Text style={[styles.statusText, { color: getStatusColor(item.status) }]}>
            {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
          </Text>
        </View>

        <View style={styles.actionButtons}>
          {item.status === 'completed' && (
            <TouchableOpacity
              style={styles.viewButton}
              onPress={() => navigation.navigate('Products')}
            >
              <Icon name="eye" size={20} color="#3b82f6" />
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={styles.deleteButton}
            onPress={() => handleDelete(item.id, item.filename)}
            disabled={deleteMutation.isPending}
          >
            {deleteMutation.isPending ? (
              <ActivityIndicator size="small" color="#ef4444" />
            ) : (
              <Icon name="trash" size={20} color="#ef4444" />
            )}
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );

  if (isLoading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#3b82f6" />
      </View>
    );
  }

  if (isError) {
    return (
      <View style={styles.centerContainer}>
        <Icon name="warning" size={48} color="#ef4444" />
        <Text style={styles.errorText}>Failed to load history</Text>
        <TouchableOpacity style={styles.retryButton} onPress={() => refetch()}>
          <Text style={styles.retryButtonText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!uploads?.length) {
    return (
      <View style={styles.centerContainer}>
        <Icon name="document" size={48} color="#9ca3af" />
        <Text style={styles.emptyText}>No uploads yet</Text>
        <Text style={styles.emptySubtext}>
          Upload a CSV file to see your history here
        </Text>
        <TouchableOpacity
          style={styles.uploadButton}
          onPress={() => navigation.navigate('Upload')}
        >
          <Icon name="cloud-upload" size={20} color="white" />
          <Text style={styles.uploadButtonText}>Upload CSV</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={uploads}
        renderItem={renderUpload}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={isFetching} onRefresh={refetch} />
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
  },
  listContent: {
    padding: 16,
  },
  uploadCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  uploadHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  uploadInfo: {
    flex: 1,
    marginLeft: 12,
  },
  filename: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  statsRow: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  statsText: {
    fontSize: 13,
    color: '#6b7280',
  },
  failedText: {
    fontSize: 13,
    color: '#ef4444',
    marginLeft: 4,
  },
  dateText: {
    fontSize: 12,
    color: '#9ca3af',
  },
  uploadActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
  },
  statusBadge: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  viewButton: {
    padding: 8,
    backgroundColor: '#eff6ff',
    borderRadius: 8,
  },
  deleteButton: {
    padding: 8,
    backgroundColor: '#fef2f2',
    borderRadius: 8,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  errorText: {
    fontSize: 16,
    color: '#ef4444',
    marginTop: 16,
  },
  retryButton: {
    marginTop: 16,
    paddingVertical: 10,
    paddingHorizontal: 24,
    backgroundColor: '#3b82f6',
    borderRadius: 8,
  },
  retryButtonText: {
    color: 'white',
    fontWeight: '600',
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#374151',
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#9ca3af',
    marginTop: 4,
    textAlign: 'center',
  },
  uploadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 24,
    paddingVertical: 12,
    paddingHorizontal: 20,
    backgroundColor: '#3b82f6',
    borderRadius: 10,
    gap: 8,
  },
  uploadButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
});
