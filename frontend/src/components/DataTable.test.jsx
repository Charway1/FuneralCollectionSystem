import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import DataTable from "./DataTable";

const data = Array.from({ length: 26 }, (_value, index) => ({
    id: `member-${index + 1}`,
    name: `Member ${index + 1}`,
    status: index % 2 === 0 ? "ACTIVE" : "INACTIVE",
    address: index === 0 ? null : `Address ${index + 1}`,
}));

const columns = [
    { accessorKey: "name", header: "Name", enableGlobalFilter: true, filterFn: "equalsString" },
    { accessorKey: "status", header: "Status", filterFn: "equalsString" },
    { accessorKey: "address", header: "Address", enableGlobalFilter: false },
];

const filterOptions = [{
    id: "status",
    label: "Filter by status",
    allLabel: "All statuses",
    options: [
        { value: "ACTIVE", label: "Active" },
        { value: "INACTIVE", label: "Inactive" },
    ],
}];

function renderDataTable(overrides = {}) {
    return render(
        <DataTable
            columnFilters={filterOptions}
            columns={columns}
            data={data}
            getRowId={(row) => row.id}
            globalSearchFields={["name", "address"]}
            searchLabel="Search records"
            searchPlaceholder="Search records"
            tableLabel="Test records"
            {...overrides}
        />,
    );
}

describe("DataTable", () => {
    it("renders the default 10-row page and a results summary", () => {
        renderDataTable();

        expect(screen.getAllByRole("row")).toHaveLength(11);
        expect(screen.getByText("Showing 1–10 of 26 records")).toBeTruthy();
        expect(screen.getByLabelText("Rows per page").value).toBe("10");
    });

    it("requires valid unique row identifiers without exposing their values", () => {
        expect(() => render(
            <DataTable columns={columns} data={[{ name: "Private record" }]} />,
        )).toThrow(/requires a getRowId function/);

        const privateId = "sensitive-member-key";
        let diagnostic = "";
        try {
            renderDataTable({
                data: [{ id: privateId, name: "First" }, { id: privateId, name: "Second" }],
            });
        } catch (error) {
            diagnostic = error.message;
        }
        expect(diagnostic).toMatch(/duplicate row identifiers/);
        expect(diagnostic).not.toContain(privateId);
    });

    it("rejects missing identifiers returned by getRowId", () => {
        expect(() => renderDataTable({
            data: [{ name: "No identifier" }],
            getRowId: (row) => row.id,
        })).toThrow(/non-empty string or finite number identifier/);
    });

    it("changes page size and shows the selected number of rows", () => {
        renderDataTable();
        fireEvent.change(screen.getByLabelText("Rows per page"), { target: { value: "25" } });

        expect(screen.getAllByRole("row")).toHaveLength(26);
        expect(screen.getByText("Showing 1–25 of 26 records")).toBeTruthy();
        expect(screen.getByText("Member 25")).toBeTruthy();
        expect(screen.queryByText("Member 26")).toBeNull();
    });

    it("applies global search over only the configured fields", () => {
        renderDataTable();
        fireEvent.change(screen.getByRole("searchbox", { name: "Search records" }), {
            target: { value: "Address 2" },
        });

        expect(screen.getByText("Showing 1–8 of 8 records")).toBeTruthy();
        expect(screen.getByText("Member 2")).toBeTruthy();
        expect(screen.getByText("Address 2")).toBeTruthy();
    });

    it("combines global search and column filtering", () => {
        renderDataTable();
        fireEvent.change(screen.getByRole("searchbox", { name: "Search records" }), {
            target: { value: "Member 2" },
        });
        fireEvent.change(screen.getByLabelText("Filter by status"), { target: { value: "INACTIVE" } });

        expect(screen.getByText("Showing 1–5 of 5 records")).toBeTruthy();
        expect(screen.getByText("Member 2")).toBeTruthy();
        expect(screen.getByText("Member 20")).toBeTruthy();
        expect(screen.queryByText("Member 21")).toBeNull();
    });

    it("applies multiple column filters at the same time", () => {
        renderDataTable({
            columnFilters: [
                ...filterOptions,
                {
                    id: "name",
                    label: "Filter by name",
                    allLabel: "All names",
                    options: [{ value: "Member 20", label: "Member 20" }],
                },
            ],
        });
        fireEvent.change(screen.getByLabelText("Filter by status"), { target: { value: "INACTIVE" } });
        fireEvent.change(screen.getByLabelText("Filter by name"), { target: { value: "Member 20" } });

        expect(screen.getByText("Showing 1–1 of 1 records")).toBeTruthy();
        expect(within(screen.getByRole("table", { name: "Test records" })).getByText("Member 20")).toBeTruthy();
        expect(screen.queryByText("Member 22")).toBeNull();
    });

    it("sorts in ascending and descending order", () => {
        renderDataTable({ data: [
            { id: "zed", name: "Zed", status: "ACTIVE" },
            { id: "amy", name: "Amy", status: "ACTIVE" },
            { id: "missing", name: null, status: "ACTIVE" },
        ] });
        const sortButton = screen.getByRole("button", { name: "Sort by Name ascending" });
        const nameHeader = screen.getByRole("columnheader", { name: /Name/ });
        expect(nameHeader.getAttribute("aria-sort")).toBe("none");

        fireEvent.click(sortButton);
        expect(nameHeader.getAttribute("aria-sort")).toBe("ascending");
        expect(screen.getByRole("button", { name: "Sort by Name descending" })).toBeTruthy();
        let bodyRows = within(screen.getByRole("table", { name: "Test records" })).getAllByRole("row").slice(1);
        expect(bodyRows[0].cells[0].textContent).toContain("Amy");
        expect(bodyRows[1].cells[0].textContent).toContain("Zed");
        expect(bodyRows[2].cells[0].textContent).toContain("—");

        fireEvent.click(screen.getByRole("button", { name: "Sort by Name descending" }));
        expect(nameHeader.getAttribute("aria-sort")).toBe("descending");
        expect(screen.getByRole("button", { name: "Sort by Name ascending" })).toBeTruthy();
        bodyRows = within(screen.getByRole("table", { name: "Test records" })).getAllByRole("row").slice(1);
        expect(bodyRows[0].cells[0].textContent).toContain("Zed");
        expect(bodyRows[1].cells[0].textContent).toContain("Amy");
    });

    it("does not mutate the API data array while sorting", () => {
        const rows = [
            { id: "b", name: "Beta", status: "ACTIVE" },
            { id: "a", name: "Alpha", status: "ACTIVE" },
        ];
        const originalOrder = [...rows];
        renderDataTable({ data: rows });

        fireEvent.click(screen.getByRole("button", { name: "Sort by Name ascending" }));

        expect(rows).toEqual(originalOrder);
    });

    it("navigates to the first, next, and last pages with correct boundaries", () => {
        renderDataTable();
        const previous = screen.getByRole("button", { name: "Previous page" });
        const next = screen.getByRole("button", { name: "Next page" });
        const first = screen.getByRole("button", { name: "First page" });
        const last = screen.getByRole("button", { name: "Last page" });

        expect(previous.disabled).toBe(true);
        fireEvent.click(next);
        expect(screen.getByText("Page 2 of 3")).toBeTruthy();
        fireEvent.click(last);
        expect(screen.getByText("Page 3 of 3")).toBeTruthy();
        expect(next.disabled).toBe(true);
        expect(screen.getByText("Member 26")).toBeTruthy();
        fireEvent.click(first);
        expect(screen.getByText("Page 1 of 3")).toBeTruthy();
    });

    it("resets to the first page when search changes from a later page", () => {
        renderDataTable();
        fireEvent.click(screen.getByRole("button", { name: "Last page" }));
        expect(screen.getByText("Page 3 of 3")).toBeTruthy();

        fireEvent.change(screen.getByRole("searchbox", { name: "Search records" }), {
            target: { value: "Member 1" },
        });

        expect(screen.getByText("Page 1 of 2")).toBeTruthy();
        expect(screen.getByText("Member 1")).toBeTruthy();
    });

    it("resets pagination when refreshed data shrinks below the current page", () => {
        const { rerender } = renderDataTable();
        fireEvent.click(screen.getByRole("button", { name: "Last page" }));
        expect(screen.getByText("Page 3 of 3")).toBeTruthy();

        rerender(
            <DataTable columns={columns} data={data.slice(0, 5)} getRowId={(row) => row.id} tableLabel="Test records" />,
        );

        expect(screen.getByText("Page 1 of 1")).toBeTruthy();
        expect(screen.getByText("Showing 1–5 of 5 records")).toBeTruthy();
    });

    it("shows distinct empty, loading, and error states", () => {
        const { rerender } = renderDataTable({ data: [] });
        expect(screen.getByText("No records found.")).toBeTruthy();

        rerender(<DataTable columns={columns} data={data} getRowId={(row) => row.id} loading />);
        expect(screen.getByText("Loading records…")).toBeTruthy();
        expect(screen.queryByText("Member 1")).toBeNull();

        rerender(<DataTable columns={columns} data={data} error="Network unavailable" getRowId={(row) => row.id} />);
        expect(screen.getByText("Records could not be loaded.")).toBeTruthy();
        expect(screen.queryByText("Member 1")).toBeNull();
    });

    it("renders only supplied row actions and invokes their callback", () => {
        const onArchive = vi.fn();
        const rowActions = (row) => <button onClick={() => onArchive(row.id)} type="button">Archive</button>;
        const { rerender } = renderDataTable({ data: [data[0]], rowActions });
        fireEvent.click(screen.getByRole("button", { name: "Archive" }));
        expect(onArchive).toHaveBeenCalledWith("member-1");

        rerender(<DataTable columns={columns} data={[data[0]]} getRowId={(row) => row.id} />);
        expect(screen.queryByRole("columnheader", { name: "Actions" })).toBeNull();
    });

    it("handles duplicate values, missing values, and fewer rows than the page size", () => {
        renderDataTable({ data: [
            { id: "a", name: "Same", status: "ACTIVE" },
            { id: "b", name: "Same", status: "INACTIVE" },
            { id: "c", name: undefined, status: "ACTIVE" },
        ] });

        expect(screen.getAllByRole("row")).toHaveLength(4);
        expect(screen.getByText("Showing 1–3 of 3 records")).toBeTruthy();
        expect(screen.getByRole("button", { name: "Next page" }).disabled).toBe(true);
        expect(screen.getByLabelText("Filter by status")).toBeTruthy();
    });
});
