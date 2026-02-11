'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  useReactTable,
  getCoreRowModel,
  flexRender,
  createColumnHelper,
  SortingState,
  PaginationState,
} from '@tanstack/react-table';
import { getProducts, Product, ProductFilters } from '@/lib/api';
import { formatCurrency, formatDate, cn } from '@/lib/utils';
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Search,
  X,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Loader2,
  Trash2,
} from 'lucide-react';
import { deleteProduct } from '@/lib/api';

interface ProductsTableProps {
  uploadId?: string | null;
}

const columnHelper = createColumnHelper<Product>();

export function ProductsTable({ uploadId }: ProductsTableProps) {
  const [filters, setFilters] = useState<ProductFilters>({
    page: 1,
    limit: 20,
    sortBy: 'createdAt',
    sortOrder: 'DESC',
    uploadId: uploadId || undefined,
  });

  const [nameFilter, setNameFilter] = useState('');
  const [minPriceFilter, setMinPriceFilter] = useState('');
  const [maxPriceFilter, setMaxPriceFilter] = useState('');
  const [expirationFrom, setExpirationFrom] = useState('');
  const [expirationTo, setExpirationTo] = useState('');
  const [isRangeOpen, setIsRangeOpen] = useState(false);
  const [tempFrom, setTempFrom] = useState('');
  const [tempTo, setTempTo] = useState('');
  const [selectedCurrency, setSelectedCurrency] = useState('USD');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [colWidths, setColWidths] = useState({
    name: 320,
    price: 120,
    expiration: 150,
    currencies: 420,
    actions: 72,
  });
  const [resizingCol, setResizingCol] = useState<keyof typeof colWidths | null>(null);
  const queryClient = useQueryClient();
  const resizeMeta = useRef({ startX: 0, startWidth: 0 });
  const resizeLimits = {
    name: { min: 180, max: 520 },
    price: { min: 100, max: 300 },
    expiration: { min: 120, max: 300 },
    currencies: { min: 240, max: 720 },
    actions: { min: 60, max: 120 },
  } as const;

  // Update filters when uploadId changes
  useEffect(() => {
    setFilters((prev) => ({
      ...prev,
      uploadId: uploadId || undefined,
    }));
  }, [uploadId]);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['products', filters],
    queryFn: () => getProducts(filters),
    placeholderData: (previousData) => previousData,
  });

  const deleteMutation = useMutation({
    mutationFn: deleteProduct,
    onMutate: (id) => setDeletingId(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      refetch();
    },
    onError: (err: any) => {
      window.alert(err?.response?.data?.message || 'Failed to delete product');
    },
    onSettled: () => setDeletingId(null),
  });

  const selectedRate = useMemo(() => {
    if (selectedCurrency === 'USD') return 1;
    const rates = data?.data?.[0]?.exchangeRates;
    if (!rates || !rates[selectedCurrency]) return 1;
    return rates[selectedCurrency];
  }, [data, selectedCurrency]);

  const handleApplyFilters = () => {
    const minUsd = minPriceFilter ? parseFloat(minPriceFilter) / selectedRate : undefined;
    const maxUsd = maxPriceFilter ? parseFloat(maxPriceFilter) / selectedRate : undefined;
    const parseDateOnly = (value: string) => {
      const d = new Date(value);
      return Number.isNaN(d.getTime()) ? undefined : value;
    };

    let fromDateStr = expirationFrom ? parseDateOnly(expirationFrom) : undefined;
    let toDateStr = expirationTo ? parseDateOnly(expirationTo) : undefined;

    // If both are set and reversed, swap to keep a valid range
    if (fromDateStr && toDateStr && new Date(fromDateStr) > new Date(toDateStr)) {
      [fromDateStr, toDateStr] = [toDateStr, fromDateStr];
    }

    setFilters((prev) => ({
      ...prev,
      name: nameFilter || undefined,
      minPrice: Number.isFinite(minUsd) ? minUsd : undefined,
      maxPrice: Number.isFinite(maxUsd) ? maxUsd : undefined,
      expirationFrom: fromDateStr,
      expirationTo: toDateStr,
      page: 1,
    }));
    setIsRangeOpen(false);
  };

  const handleClearFilters = () => {
    setNameFilter('');
    setMinPriceFilter('');
    setMaxPriceFilter('');
    setExpirationFrom('');
    setExpirationTo('');
    setTempFrom('');
    setTempTo('');
    setIsRangeOpen(false);
    setFilters({
      page: 1,
      limit: 20,
      sortBy: 'createdAt',
      sortOrder: 'DESC',
      uploadId: uploadId || undefined,
    });
  };

  const handleSort = (field: 'name' | 'price' | 'expiration') => {
    setFilters((prev) => ({
      ...prev,
      sortBy: field,
      sortOrder: prev.sortBy === field && prev.sortOrder === 'ASC' ? 'DESC' : 'ASC',
      page: 1,
    }));
  };

  const handlePageChange = (newPage: number) => {
    setFilters((prev) => ({ ...prev, page: newPage }));
  };

  const handlePageSizeChange = (newLimit: number) => {
    setFilters((prev) => ({ ...prev, limit: newLimit, page: 1 }));
  };

  const handleResizeStart = (column: keyof typeof colWidths) => (event: React.MouseEvent) => {
    event.preventDefault();
    resizeMeta.current = { startX: event.clientX, startWidth: colWidths[column] };
    setResizingCol(column);
  };

  useEffect(() => {
    if (!resizingCol) return;

    const handleMouseMove = (event: MouseEvent) => {
      const delta = event.clientX - resizeMeta.current.startX;
      const limits = resizeLimits[resizingCol];
      const nextWidth = Math.min(
        limits.max,
        Math.max(limits.min, resizeMeta.current.startWidth + delta)
      );
      setColWidths((prev) => ({ ...prev, [resizingCol]: nextWidth }));
    };

    const handleMouseUp = () => setResizingCol(null);

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [resizingCol]);

  const getSortIcon = (field: string) => {
    if (filters.sortBy !== field) {
      return <ArrowUpDown className="h-4 w-4" />;
    }
    return filters.sortOrder === 'ASC' ? (
      <ArrowUp className="h-4 w-4" />
    ) : (
      <ArrowDown className="h-4 w-4" />
    );
  };

  const currencies = useMemo(() => {
    if (!data?.data?.[0]?.pricesInCurrencies) return ['USD'];
    return ['USD', ...Object.keys(data.data[0].pricesInCurrencies)];
  }, [data]);

  const getPrice = (product: Product) => {
    if (selectedCurrency === 'USD') {
      return product.price;
    }
    return product.pricesInCurrencies?.[selectedCurrency] || product.price;
  };

  const handleDeleteProduct = (product: Product) => {
    const confirmed = window.confirm(`Delete product "${product.name}"?`);
    if (!confirmed) return;
    deleteMutation.mutate(product.id);
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200">
      {/* Filters */}
      <div className="p-4 border-b border-gray-200">
        <div className="flex flex-wrap gap-4 items-end">
          <div className="flex-1 min-w-[200px]">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Search by Name
            </label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                value={nameFilter}
                onChange={(e) => setNameFilter(e.target.value)}
                placeholder="Search products..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                onKeyDown={(e) => e.key === 'Enter' && handleApplyFilters()}
              />
            </div>
          </div>

          <div className="w-32">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Min Price
            </label>
            <input
              type="number"
              value={minPriceFilter}
              onChange={(e) => setMinPriceFilter(e.target.value)}
              placeholder="0"
              min="0"
              step="0.01"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            />
          </div>

          <div className="w-32">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Max Price
            </label>
            <input
              type="number"
              value={maxPriceFilter}
              onChange={(e) => setMaxPriceFilter(e.target.value)}
              placeholder="999999"
              min="0"
              step="0.01"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            />
          </div>

          <div className="flex-1 min-w-[320px] relative">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Expiration (range)
            </label>
            <button
              type="button"
              onClick={() => {
                setTempFrom(expirationFrom);
                setTempTo(expirationTo);
                setIsRangeOpen((prev) => !prev);
              }}
              className="w-full flex items-center justify-between px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 bg-white text-left"
            >
              <span className="text-sm text-gray-900">
                {expirationFrom || expirationTo
                  ? `${expirationFrom || 'yyyy-mm-dd'} → ${expirationTo || 'yyyy-mm-dd'}`
                  : 'yyyy-mm-dd → yyyy-mm-dd'}
              </span>
              <span className="text-gray-400">▼</span>
            </button>

            {isRangeOpen && (
              <div className="absolute z-10 mt-2 left-0 right-0 w-full min-w-[420px] max-w-[520px] bg-white border border-gray-200 rounded-lg shadow-lg p-3">
                <div className="flex items-center gap-2 mb-3">
                  <div className="flex-1">
                    <label className="block text-xs text-gray-600 mb-1">From</label>
                    <div className="relative">
                      <input
                        type="date"
                        value={tempFrom}
                        onChange={(e) => setTempFrom(e.target.value)}
                        placeholder="yyyy-mm-dd"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                      />
                    </div>
                  </div>
                  <div className="flex-1">
                    <label className="block text-xs text-gray-600 mb-1">To</label>
                    <div className="relative">
                      <input
                        type="date"
                        value={tempTo}
                        onChange={(e) => setTempTo(e.target.value)}
                        placeholder="yyyy-mm-dd"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                      />
                    </div>
                  </div>
                </div>
                <div className="flex justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setTempFrom('');
                      setTempTo('');
                      setExpirationFrom('');
                      setExpirationTo('');
                      setIsRangeOpen(false);
                      setFilters((prev) => ({ ...prev, expirationFrom: undefined, expirationTo: undefined, page: 1 }));
                    }}
                    className="px-3 py-2 text-sm text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
                  >
                    Clear
                  </button>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setIsRangeOpen(false)}
                      className="px-3 py-2 text-sm text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setExpirationFrom(tempFrom);
                        setExpirationTo(tempTo);
                        setIsRangeOpen(false);
                        const minUsd = minPriceFilter ? parseFloat(minPriceFilter) / selectedRate : undefined;
                        const maxUsd = maxPriceFilter ? parseFloat(maxPriceFilter) / selectedRate : undefined;
                        const parseDateOnly = (value: string) => {
                          const d = new Date(value);
                          return Number.isNaN(d.getTime()) ? undefined : value;
                        };
                        let fromDateStr = tempFrom ? parseDateOnly(tempFrom) : undefined;
                        let toDateStr = tempTo ? parseDateOnly(tempTo) : undefined;
                        if (fromDateStr && toDateStr && new Date(fromDateStr) > new Date(toDateStr)) {
                          [fromDateStr, toDateStr] = [toDateStr, fromDateStr];
                        }
                        setFilters((prev) => ({
                          ...prev,
                          name: nameFilter || undefined,
                          minPrice: Number.isFinite(minUsd) ? minUsd : undefined,
                          maxPrice: Number.isFinite(maxUsd) ? maxUsd : undefined,
                          expirationFrom: fromDateStr,
                          expirationTo: toDateStr,
                          page: 1,
                        }));
                      }}
                      className="px-3 py-2 text-sm text-white bg-primary-600 rounded-lg hover:bg-primary-700"
                    >
                      Apply
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="w-32">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Currency
            </label>
            <select
              value={selectedCurrency}
              onChange={(e) => setSelectedCurrency(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            >
              {currencies.map((currency) => (
                <option key={currency} value={currency}>
                  {currency}
                </option>
              ))}
            </select>
          </div>

          <div className="flex gap-2">
            <button
              onClick={handleApplyFilters}
              className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
            >
              Apply
            </button>
            <button
              onClick={handleClearFilters}
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className={cn('overflow-x-auto', resizingCol && 'select-none cursor-col-resize')}>
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 text-primary-600 animate-spin" />
          </div>
        ) : isError ? (
          <div className="flex items-center justify-center py-12 text-red-500">
            Error loading products. Please try again.
          </div>
        ) : !data?.data?.length ? (
          <div className="flex flex-col items-center justify-center py-12 text-gray-500">
            <p className="text-lg font-medium">No products found</p>
            <p className="text-sm mt-1">
              Upload a CSV file to add products or adjust your filters.
            </p>
          </div>
        ) : (
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider relative group"
                  style={{ width: colWidths.name, minWidth: colWidths.name }}
                >
                  <button
                    onClick={() => handleSort('name')}
                    className="flex items-center gap-2 hover:text-gray-700 select-none"
                  >
                    Name
                    {getSortIcon('name')}
                  </button>
                  <div
                    onMouseDown={handleResizeStart('name')}
                    className="absolute right-0 top-0 h-full w-2 cursor-col-resize"
                    aria-label="Resize name column"
                  >
                    <span className="block h-full w-px bg-transparent group-hover:bg-gray-300" />
                  </div>
                </th>
                <th
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider relative group"
                  style={{ width: colWidths.price, minWidth: colWidths.price }}
                >
                  <button
                    onClick={() => handleSort('price')}
                    className="flex items-center gap-2 hover:text-gray-700 select-none"
                  >
                    Price ({selectedCurrency})
                    {getSortIcon('price')}
                  </button>
                  <div
                    onMouseDown={handleResizeStart('price')}
                    className="absolute right-0 top-0 h-full w-2 cursor-col-resize"
                    aria-label="Resize price column"
                  >
                    <span className="block h-full w-px bg-transparent group-hover:bg-gray-300" />
                  </div>
                </th>
                <th
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider relative group"
                  style={{ width: colWidths.expiration, minWidth: colWidths.expiration }}
                >
                  <button
                    onClick={() => handleSort('expiration')}
                    className="flex items-center gap-2 hover:text-gray-700 select-none"
                  >
                    Expiration
                    {getSortIcon('expiration')}
                  </button>
                  <div
                    onMouseDown={handleResizeStart('expiration')}
                    className="absolute right-0 top-0 h-full w-2 cursor-col-resize"
                    aria-label="Resize expiration column"
                  >
                    <span className="block h-full w-px bg-transparent group-hover:bg-gray-300" />
                  </div>
                </th>
                <th
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider relative group"
                  style={{ width: colWidths.currencies, minWidth: colWidths.currencies }}
                >
                  <span className="flex items-center select-none">All Currencies</span>
                  <div
                    onMouseDown={handleResizeStart('currencies')}
                    className="absolute right-0 top-0 h-full w-2 cursor-col-resize"
                    aria-label="Resize currencies column"
                  >
                    <span className="block h-full w-px bg-transparent group-hover:bg-gray-300" />
                  </div>
                </th>
                <th
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider relative group"
                  style={{ width: colWidths.actions, minWidth: colWidths.actions }}
                >
                  <span className="sr-only">Actions</span>
                  <div
                    onMouseDown={handleResizeStart('actions')}
                    className="absolute right-0 top-0 h-full w-2 cursor-col-resize"
                    aria-label="Resize actions column"
                  >
                    <span className="block h-full w-px bg-transparent group-hover:bg-gray-300" />
                  </div>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {data.data.map((product) => (
                <tr key={product.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap" style={{ width: colWidths.name, minWidth: colWidths.name }}>
                    <div className="text-sm font-medium text-gray-900 truncate" style={{ width: colWidths.name, minWidth: colWidths.name }}>
                      {product.name}
                    </div>
                  </td>
                  <td
                    className="px-6 py-4 whitespace-nowrap"
                    style={{ width: colWidths.price, minWidth: colWidths.price }}
                  >
                    <div className="text-sm text-gray-900 truncate">
                      {formatCurrency(getPrice(product), selectedCurrency)}
                    </div>
                  </td>
                  <td
                    className="px-6 py-4 whitespace-nowrap"
                    style={{ width: colWidths.expiration, minWidth: colWidths.expiration }}
                  >
                    <div className="text-sm text-gray-900 truncate">
                      {formatDate(product.expiration)}
                    </div>
                  </td>
                  <td
                    className="px-6 py-4"
                    style={{ width: colWidths.currencies, minWidth: colWidths.currencies }}
                  >
                    <div className="flex flex-wrap gap-1">
                      {product.pricesInCurrencies &&
                        Object.entries(product.pricesInCurrencies)
                          .slice(0, 5)
                          .map(([currency, price]) => (
                            <span
                              key={currency}
                              className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-800"
                            >
                              {currency}: {price.toFixed(2)}
                            </span>
                          ))}
                    </div>
                  </td>
                  <td
                    className="px-6 py-4 whitespace-nowrap text-right"
                    style={{ width: colWidths.actions, minWidth: colWidths.actions }}
                  >
                    <button
                      onClick={() => handleDeleteProduct(product)}
                      disabled={deletingId === product.id}
                      className="inline-flex items-center justify-center h-8 w-8 text-red-600 border border-red-200 rounded-full hover:bg-red-50 disabled:opacity-50 disabled:cursor-not-allowed"
                      aria-label={`Delete ${product.name}`}
                    >
                      {deletingId === product.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Trash2 className="h-4 w-4" />
                      )}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      {data && data.pagination.totalPages > 0 && (
        <div className="px-6 py-4 border-t border-gray-200 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-sm text-gray-500">
            Showing {((data.pagination.page - 1) * data.pagination.limit) + 1} to{' '}
            {Math.min(data.pagination.page * data.pagination.limit, data.pagination.total)} of{' '}
            {data.pagination.total.toLocaleString()} results
          </div>

          <div className="flex items-center gap-3 flex-wrap justify-end">
            <label className="flex items-center gap-2 text-sm text-gray-600">
              Page size
              <select
                value={filters.limit}
                onChange={(e) => handlePageSizeChange(Number(e.target.value))}
                className="h-9 px-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              >
                {[10, 20, 50, 100].map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </label>

            <div className="flex items-center gap-2">
              <button
                onClick={() => handlePageChange(1)}
                disabled={data.pagination.page === 1}
                className="p-2 border border-gray-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
              >
                <ChevronsLeft className="h-4 w-4" />
              </button>
              <button
                onClick={() => handlePageChange(data.pagination.page - 1)}
                disabled={data.pagination.page === 1}
                className="p-2 border border-gray-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              <span className="px-4 py-2 text-sm text-gray-700">
                Page {data.pagination.page} of {data.pagination.totalPages}
              </span>

              <button
                onClick={() => handlePageChange(data.pagination.page + 1)}
                disabled={data.pagination.page === data.pagination.totalPages}
                className="p-2 border border-gray-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
              <button
                onClick={() => handlePageChange(data.pagination.totalPages)}
                disabled={data.pagination.page === data.pagination.totalPages}
                className="p-2 border border-gray-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
              >
                <ChevronsRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
