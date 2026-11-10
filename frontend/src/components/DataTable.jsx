import { useEffect, useMemo, useRef } from "react";
import {
    columnFilteringFeature,
    createFilteredRowModel,
    createPaginatedRowModel,
    createSortedRowModel,
    filterFn_equalsString,
    globalFilteringFeature,
    rowPaginationFeature,
    rowSortingFeature,
    sortFn_alphanumeric,
    tableFeatures,
    useTable,
} from "@tanstack/react-table";

const PAGE_SIZES = [10, 25, 50, 100];
const EMPTY_DATA = [];
const EMPTY_COLUMNS = [];
const EMPTY_SEARCH_FIELDS = [];
const EMPTY_FILTERS = [];

function validateRowIds(data, getRowId) {
    if (typeof getRowId !== "function") {
        throw new Error("DataTable requires a getRowId function that returns a stable identifier for every row.");
    }

    const seenIds = new Map();
    return data.map((row, index) => {
        let value;
        try {
            value = getRowId(row, index);
        } catch {
            throw new Error(`DataTable could not read a row identifier at row ${index + 1}.`);
        }

        if ((typeof value !== "string" && typeof value !== "number")
            || (typeof value === "number" && !Number.isFinite(value))
            || String(value).trim() === "") {
            throw new Error(`DataTable requires a non-empty string or finite number identifier at row ${index + 1}.`);
        }

        const id = String(value);
        const firstIndex = seenIds.get(id);
        if (firstIndex !== undefined) {
            throw new Error(`DataTable received duplicate row identifiers at rows ${firstIndex + 1} and ${index + 1}.`);
        }
        seenIds.set(id, index);
        return id;
    });
}

const dataTableFeatures = tableFeatures({
    columnFilteringFeature,
    globalFilteringFeature,
    rowSortingFeature,
    rowPaginationFeature,
    filteredRowModel: createFilteredRowModel(),
    sortedRowModel: createSortedRowModel(),
    paginatedRowModel: createPaginatedRowModel(),
    filterFns: { equalsString: filterFn_equalsString },
    sortFns: { alphanumeric: sortFn_alphanumeric },
});

function readField(record, field) {
    if (typeof field === "function") return field(record);
    return String(field).split(".").reduce((value, key) => value?.[key], record);
}

function normalizeSearchValue(value) {
    return String(value ?? "").trim().toLocaleLowerCase();
}

function DataTable({
    data = EMPTY_DATA,
    columns = EMPTY_COLUMNS,
    getRowId,
    globalSearchFields = EMPTY_SEARCH_FIELDS,
    columnFilters = EMPTY_FILTERS,
    rowActions,
    loading = false,
    error = "",
    emptyMessage = "No records found.",
    searchLabel = "Search records",
    searchPlaceholder = "Search records",
    tableLabel = "Records",
    initialSorting = [],
}) {
    const tableData = Array.isArray(data) ? data : EMPTY_DATA;
    const rowIds = useMemo(() => validateRowIds(tableData, getRowId), [getRowId, tableData]);
    const tableColumns = useMemo(() => {
        const configuredColumns = columns.map((column) => ({
            sortFn: "alphanumeric",
            sortUndefined: "last",
            ...column,
            accessorFn: column.accessorFn || column.accessorKey
                ? (row, index) => {
                    const value = column.accessorFn
                        ? column.accessorFn(row, index)
                        : readField(row, column.accessorKey);
                    return value === null ? undefined : value;
                }
                : column.accessorFn,
            cell: column.cell || ((context) => context.getValue() ?? "—"),
        }));

        if (!rowActions) return configuredColumns;

        return [
            ...configuredColumns,
            {
                id: "rowActions",
                header: "Actions",
                enableSorting: false,
                enableGlobalFilter: false,
                enableColumnFilter: false,
                cell: ({ row }) => <div className="table-actions">{rowActions(row.original)}</div>,
            },
        ];
    }, [columns, rowActions]);

    const globalFilterFn = useMemo(() => (row, _columnId, filterValue) => {
        const query = normalizeSearchValue(filterValue);
        if (!query) return true;
        return globalSearchFields.some((field) => normalizeSearchValue(readField(row.original, field)).includes(query));
    }, [globalSearchFields]);

    const table = useTable({
        features: dataTableFeatures,
        columns: tableColumns,
        data: tableData,
        getRowId: (_row, index) => rowIds[index],
        globalFilterFn,
        initialState: {
            sorting: initialSorting,
            pagination: { pageIndex: 0, pageSize: 10 },
        },
    });

    const previousDataRef = useRef(tableData);
    useEffect(() => {
        if (previousDataRef.current === tableData) return;
        previousDataRef.current = tableData;
        table.firstPage();
    }, [table, tableData]);

    const filteredCount = table.getFilteredRowModel().rows.length;
    const pageState = table.state.pagination;
    const firstResult = filteredCount === 0 ? 0 : pageState.pageIndex * pageState.pageSize + 1;
    const lastResult = Math.min((pageState.pageIndex + 1) * pageState.pageSize, filteredCount);
    const hasActiveFilters = Boolean(table.state.globalFilter)
        || table.state.columnFilters.some((filter) => filter.value !== undefined && filter.value !== "");
    const visibleRows = table.getRowModel().rows;

    const updateSearch = (event) => {
        table.setGlobalFilter(event.currentTarget.value || undefined);
        table.firstPage();
    };

    const updateColumnFilter = (columnId, value) => {
        table.getColumn(columnId)?.setFilterValue(value || undefined);
        table.firstPage();
    };

    return (
        <div className="data-table-component">
            <div className="data-table-toolbar">
                <label className="data-table-search">
                    <span>{searchLabel}</span>
                    <input
                        aria-label={searchLabel}
                        className="form-control"
                        onChange={updateSearch}
                        placeholder={searchPlaceholder}
                        type="search"
                        value={table.state.globalFilter ?? ""}
                    />
                </label>
                {columnFilters.map((filter) => (
                    <label className="data-table-filter" key={filter.id}>
                        <span>{filter.label}</span>
                        <select
                            aria-label={filter.ariaLabel || filter.label}
                            className="form-select"
                            onChange={(event) => updateColumnFilter(filter.id, event.currentTarget.value)}
                            value={table.getColumn(filter.id)?.getFilterValue() ?? ""}
                        >
                            <option value="">{filter.allLabel || "All"}</option>
                            {filter.options.map((option) => (
                                <option key={option.value} value={option.value}>{option.label}</option>
                            ))}
                        </select>
                    </label>
                ))}
            </div>

            <div aria-busy={loading} className="table-responsive data-table-scroll">
                <table aria-label={tableLabel} className="table table-hover data-table mb-0">
                    <thead className="table-light">
                        {table.getHeaderGroups().map((headerGroup) => (
                            <tr key={headerGroup.id}>
                                {headerGroup.headers.map((header) => {
                                    const sortState = header.column.getIsSorted();
                                    const headerLabel = typeof header.column.columnDef.header === "string"
                                        ? header.column.columnDef.header
                                        : header.column.id;

                                    return (
                                        <th
                                            aria-sort={header.column.getCanSort()
                                                ? sortState === "asc" ? "ascending" : sortState === "desc" ? "descending" : "none"
                                                : undefined}
                                            key={header.id}
                                            scope="col"
                                        >
                                            {header.isPlaceholder ? null : header.column.getCanSort() ? (
                                                <button
                                                    aria-label={`Sort by ${headerLabel}${sortState === "asc" ? " descending" : " ascending"}`}
                                                    className="data-table-sort"
                                                    onClick={header.column.getToggleSortingHandler()}
                                                    type="button"
                                                >
                                                    <table.FlexRender header={header} />
                                                    <span aria-hidden="true" className="data-table-sort-indicator">
                                                        {sortState === "asc" ? "↑" : sortState === "desc" ? "↓" : "↕"}
                                                    </span>
                                                </button>
                                            ) : <table.FlexRender header={header} />}
                                        </th>
                                    );
                                })}
                            </tr>
                        ))}
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr><td className="table-empty" colSpan={tableColumns.length}>Loading records…</td></tr>
                        ) : error ? (
                            <tr><td className="table-empty" colSpan={tableColumns.length}>Records could not be loaded.</td></tr>
                        ) : visibleRows.length ? visibleRows.map((row) => (
                            <tr key={row.id}>
                                {row.getAllCells().map((cell) => (
                                    <td key={cell.id}><table.FlexRender cell={cell} /></td>
                                ))}
                            </tr>
                        )) : (
                            <tr>
                                <td className="table-empty" colSpan={tableColumns.length}>
                                    {hasActiveFilters ? "No records match the current search and filters." : emptyMessage}
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            <div className="data-table-footer">
                <p aria-live="polite" className="data-table-summary">
                    Showing {firstResult}–{lastResult} of {filteredCount} records
                </p>
                <label className="data-table-page-size">
                    <span>Rows per page</span>
                    <select
                        aria-label="Rows per page"
                        className="form-select"
                        onChange={(event) => {
                            table.setPageSize(Number(event.currentTarget.value));
                            table.firstPage();
                        }}
                        value={pageState.pageSize}
                    >
                        {PAGE_SIZES.map((size) => <option key={size} value={size}>{size}</option>)}
                    </select>
                </label>
                <span aria-live="polite" className="data-table-page-status">
                    Page {filteredCount === 0 ? 0 : pageState.pageIndex + 1} of {table.getPageCount()}
                </span>
                <nav aria-label={`${tableLabel} pagination`} className="data-table-pagination">
                    <button aria-label="First page" className="btn btn-sm btn-outline-secondary" disabled={!table.getCanPreviousPage()} onClick={() => table.firstPage()} type="button">First</button>
                    <button aria-label="Previous page" className="btn btn-sm btn-outline-secondary" disabled={!table.getCanPreviousPage()} onClick={() => table.previousPage()} type="button">Previous</button>
                    <button aria-label="Next page" className="btn btn-sm btn-outline-secondary" disabled={!table.getCanNextPage()} onClick={() => table.nextPage()} type="button">Next</button>
                    <button aria-label="Last page" className="btn btn-sm btn-outline-secondary" disabled={!table.getCanNextPage()} onClick={() => table.lastPage()} type="button">Last</button>
                </nav>
            </div>
        </div>
    );
}

export default DataTable;
