"use client";

import { createContext, useCallback, useEffect, useState } from "react";
import { adminFetch, adminQuery } from "@/lib/admin-client";

export const AdminContext = createContext(null);

export function useDebounced(value, ms = 350) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(id);
  }, [value, ms]);
  return debounced;
}

/** Loads a paginated admin list and reloads when the params change. */
export function useAdminList(path, params) {
  const [state, setState] = useState({ items: [], total: 0, pages: 1, loading: true, error: "" });
  const key = JSON.stringify(params);

  const load = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: "" }));
    const res = await adminFetch(`${path}${adminQuery(JSON.parse(key))}`);
    if (res.ok) {
      setState({
        items: res.data.items || [],
        total: res.data.total || 0,
        pages: res.data.pages || 1,
        loading: false,
        error: "",
      });
    } else {
      setState((s) => ({ ...s, loading: false, error: res.message }));
    }
  }, [path, key]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- standard fetch-on-change pattern
    load();
  }, [load]);

  return { ...state, reload: load };
}
