import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { getProducts, Product, ProductFilters } from '../lib/api';
import { Icon } from '../components';

export default function ProductsScreen() {
  const [filters, setFilters] = useState<ProductFilters>({
    page: 1,
    limit: 20,
    sortBy: 'createdAt',
    sortOrder: 'DESC',
  });
  const [searchText, setSearchText] = useState('');
  const [selectedCurrency, setSelectedCurrency] = useState('USD');
  const [showFilters, setShowFilters] = useState(false);

  const { data, isLoading, isError, refetch, isFetching } = useQuery({
    queryKey: ['products', filters],
    queryFn: () => getProducts(filters),
  });

  const handleSearch = useCallback(() => {
    setFilters((prev) => ({
      ...prev,
      name: searchText || undefined,
      page: 1,
    }));
  }, [searchText]);

  const handleSort = (field: 'name' | 'price' | 'expiration') => {
    setFilters((prev) => ({
      ...prev,
      sortBy: field,
      sortOrder: prev.sortBy === field && prev.sortOrder === 'ASC' ? 'DESC' : 'ASC',
      page: 1,
    }));
  };

  const handleLoadMore = () => {
    if (data && data.pagination.page < data.pagination.totalPages) {
      setFilters((prev) => ({ ...prev, page: prev.page! + 1 }));
    }
  };

  const toNumber = (value: any): number => {
    const n = typeof value === 'number' ? value : Number(value);
    return Number.isFinite(n) ? n : 0;
  };

  const getPrice = (product: Product): string => {
    const base = toNumber((product as any)?.price);

    if (selectedCurrency === 'USD') {
      return `$${base.toFixed(2)}`;
    }

    const price = toNumber(product.pricesInCurrencies?.[selectedCurrency]);
    if (price) {
      return `${selectedCurrency} ${price.toFixed(2)}`;
    }

    return `$${base.toFixed(2)}`;
  };

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const currencies = data?.data?.[0]?.pricesInCurrencies
    ? ['USD', ...Object.keys(data.data[0].pricesInCurrencies)]
    : ['USD'];

  const renderProduct = ({ item }: { item: Product }) => (
    <View style={styles.productCard}>
      <View style={styles.productHeader}>
        <Text style={styles.productName} numberOfLines={2}>
          {item.name}
        </Text>
        <Text style={styles.productPrice}>{getPrice(item)}</Text>
      </View>
      <View style={styles.productFooter}>
        <View style={styles.expirationContainer}>
          <Icon name="calendar" size={14} color="#6b7280" />
          <Text style={styles.expirationText}>{formatDate(item.expiration)}</Text>
        </View>
        <View style={styles.currenciesContainer}>
          {item.pricesInCurrencies &&
            Object.entries(item.pricesInCurrencies)
              .slice(0, 3)
              .map(([currency, price]) => (
                <View key={currency} style={styles.currencyBadge}>
                  <Text style={styles.currencyText}>
                    {currency}: {price.toFixed(0)}
                  </Text>
                </View>
              ))}
        </View>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <View style={styles.searchInputContainer}>
          <Icon name="search" size={20} color="#9ca3af" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search products..."
            value={searchText}
            onChangeText={setSearchText}
            onSubmitEditing={handleSearch}
            returnKeyType="search"
          />
        </View>
        <TouchableOpacity
          style={styles.filterButton}
          onPress={() => setShowFilters(!showFilters)}
        >
          <Icon name="filter" size={24} color="#3b82f6" />
        </TouchableOpacity>
      </View>

      {/* Filters */}
      {showFilters && (
        <View style={styles.filtersContainer}>
          <Text style={styles.filterLabel}>Sort by:</Text>
          <View style={styles.sortButtons}>
            {(['name', 'price', 'expiration'] as const).map((field) => (
              <TouchableOpacity
                key={field}
                style={[
                  styles.sortButton,
                  filters.sortBy === field && styles.sortButtonActive,
                ]}
                onPress={() => handleSort(field)}
              >
                <Text
                  style={[
                    styles.sortButtonText,
                    filters.sortBy === field && styles.sortButtonTextActive,
                  ]}
                >
                  {field.charAt(0).toUpperCase() + field.slice(1)}
                </Text>
                {filters.sortBy === field && (
                  <Icon name={filters.sortOrder === 'ASC' ? 'arrow-up' : 'arrow-down'} size={14} color="white" />
                )}
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.filterLabel}>Currency:</Text>
          <View style={styles.currencyButtons}>
            {currencies.slice(0, 5).map((currency) => (
              <TouchableOpacity
                key={currency}
                style={[
                  styles.currencyButton,
                  selectedCurrency === currency && styles.currencyButtonActive,
                ]}
                onPress={() => setSelectedCurrency(currency)}
              >
                <Text
                  style={[
                    styles.currencyButtonText,
                    selectedCurrency === currency && styles.currencyButtonTextActive,
                  ]}
                >
                  {currency}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}

      {/* Products List */}
      {isLoading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#3b82f6" />
        </View>
      ) : isError ? (
        <View style={styles.centerContainer}>
          <Icon name="warning" size={48} color="#ef4444" />
          <Text style={styles.errorText}>Failed to load products</Text>
          <TouchableOpacity style={styles.retryButton} onPress={() => refetch()}>
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : !data?.data?.length ? (
        <View style={styles.centerContainer}>
          <Icon name="package" size={48} color="#9ca3af" />
          <Text style={styles.emptyText}>No products found</Text>
          <Text style={styles.emptySubtext}>Upload a CSV file to add products</Text>
        </View>
      ) : (
        <>
          <FlatList
            data={data.data}
            renderItem={renderProduct}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContent}
            refreshControl={
              <RefreshControl refreshing={isFetching} onRefresh={refetch} />
            }
            onEndReached={handleLoadMore}
            onEndReachedThreshold={0.5}
            ListFooterComponent={
              data.pagination.page < data.pagination.totalPages ? (
                <ActivityIndicator style={styles.loadingMore} color="#3b82f6" />
              ) : null
            }
          />
          <View style={styles.paginationInfo}>
            <Text style={styles.paginationText}>
              Showing {data.data.length} of {data.pagination.total.toLocaleString()} products
            </Text>
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
  },
  searchContainer: {
    flexDirection: 'row',
    padding: 16,
    paddingBottom: 8,
    gap: 8,
  },
  searchInputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 12,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  searchInput: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 8,
    fontSize: 16,
  },
  filterButton: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    justifyContent: 'center',
    alignItems: 'center',
  },
  filtersContainer: {
    backgroundColor: 'white',
    marginHorizontal: 16,
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
  },
  filterLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  sortButtons: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  sortButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: '#f3f4f6',
    gap: 4,
  },
  sortButtonActive: {
    backgroundColor: '#3b82f6',
  },
  sortButtonText: {
    fontSize: 14,
    color: '#374151',
  },
  sortButtonTextActive: {
    color: 'white',
  },
  currencyButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  currencyButton: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
    backgroundColor: '#f3f4f6',
  },
  currencyButtonActive: {
    backgroundColor: '#3b82f6',
  },
  currencyButtonText: {
    fontSize: 13,
    color: '#374151',
  },
  currencyButtonTextActive: {
    color: 'white',
  },
  listContent: {
    padding: 16,
    paddingTop: 8,
  },
  productCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  productHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  productName: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
    marginRight: 12,
  },
  productPrice: {
    fontSize: 16,
    fontWeight: '700',
    color: '#3b82f6',
  },
  productFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  expirationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  expirationText: {
    fontSize: 13,
    color: '#6b7280',
  },
  currenciesContainer: {
    flexDirection: 'row',
    gap: 4,
  },
  currencyBadge: {
    backgroundColor: '#f3f4f6',
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: 4,
  },
  currencyText: {
    fontSize: 11,
    color: '#6b7280',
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
  },
  loadingMore: {
    paddingVertical: 16,
  },
  paginationInfo: {
    backgroundColor: 'white',
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    alignItems: 'center',
  },
  paginationText: {
    fontSize: 13,
    color: '#6b7280',
  },
});
