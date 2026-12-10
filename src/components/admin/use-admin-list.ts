"use client";

import { useCallback, useEffect, useState } from "react";

import { adminRequest, type AdminPagination } from "@/lib/admin/client";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function useAdminList<T>(endpoint: string, responseKey: string) {
  const [items, setItems] = useState<T[]>([]);
  const [pagination, setPagination] = useState<AdminPagination>({
    page: 1,
    limit: 100,
    total: 0,
    totalPages: 1,
  });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshVersion, setRefreshVersion] = useState(0);

  useEffect(() => {
    let active = true;
    adminRequest<Record<string, unknown>>(`${endpoint}?page=${page}&limit=100`)
      .then((result) => {
        const rows = result[responseKey];
        const pageInfo = result.pagination;
        if (!Array.isArray(rows) || !isRecord(pageInfo)) {
          throw new Error("Format data admin tidak valid.");
        }

        const nextPagination: AdminPagination = {
          page: typeof pageInfo.page === "number" ? pageInfo.page : page,
          limit: typeof pageInfo.limit === "number" ? pageInfo.limit : 100,
          total: typeof pageInfo.total === "number" ? pageInfo.total : rows.length,
          totalPages: typeof pageInfo.totalPages === "number" ? Math.max(1, pageInfo.totalPages) : 1,
        };
        if (active) {
          setItems(rows as T[]);
          setPagination(nextPagination);
          if (page > nextPagination.totalPages) setPage(nextPagination.totalPages);
          setError(null);
        }
      })
      .catch((caught: unknown) => {
        if (active) setError(caught instanceof Error ? caught.message : "Data admin tidak dapat dimuat.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [endpoint, page, refreshVersion, responseKey]);

  const refresh = useCallback(() => {
    setLoading(true);
    setError(null);
    setRefreshVersion((version) => version + 1);
  }, []);

  const changePage = useCallback((nextPage: number) => {
    setLoading(true);
    setPage(Math.max(1, Math.min(nextPage, pagination.totalPages)));
  }, [pagination.totalPages]);

  return {
    items,
    pagination,
    page,
    loading,
    error,
    refresh,
    changePage,
  };
}
