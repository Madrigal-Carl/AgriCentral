import { useState } from "react";
import { useRestore, archiveFilter } from "@/hooks/useRestore";
import { Plus } from "lucide-react";
import {
  PageHeader,
  DataTable,
  RowActions,
  StatusPill,
} from "@/components/public";
import { Button, TextButton } from "@/components/ui";

import {
  healthTone,
  STATUS_OPTIONS,
  LIVESTOCK_HEALTH_OPTIONS,
  statusTone,
} from "@/constants/data";
import {
  LivestockDrawer,
  AssignModal,
  StatusUpdateModal,
  DeleteConfirmModal,
  LivestockModal,
} from "@/components/modal";
import { usePermissions } from "@/constants/permissions";
import useAuth from "@/hooks/useAuth";
import {
  useLivestocks,
  useUpdateLivestock,
  useDeleteLivestock,
} from "@/hooks/useLivestocks";
import { useFarmersByAssociationId } from "@/hooks/useFarmers";
import { fmtDate } from "@/utils/format";
import { useSearchParams } from "react-router-dom";
import { useViewRecord, firstListRow, VIEW_PARAM } from "@/hooks/useViewRecord";
import { getLivestocks } from "@/services/livestock.service";

export function LivestocksPage() {
  const can = usePermissions("livestocks");
  const { role } = useAuth();

  // Coordinators/admins are the "managers": they add, edit (tag/animal/
  // breed/gender/dob/color), and delete livestock via
  // LivestockModal + plain View/Edit/Delete actions.
  // FAR can only assign livestock to a farmer and update its health —
  // no add, no delete/return.
  const isManagerRole = role === "coordinator" || role === "admin";

  const [coordModal, setCoordModal] = useState(null); // { mode: 'add' | 'edit', data } — TODO: wire to create/update API
  const [assignRow, setAssignRow] = useState(null);
  const [statusRow, setStatusRow] = useState(null);
  const [deleteRow, setDeleteRow] = useState(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const drawerId = searchParams.get("livestock");
  const openView = (row) => setSearchParams((params) => { const next = new URLSearchParams(params); next.set("livestock", row._id); return next; });
  const closeView = () => setSearchParams((params) => { const next = new URLSearchParams(params); next.delete("livestock"); return next; });
  // ?view=<id> (notification links) becomes ?livestock=<id> in one update.
  useViewRecord({
    fetchRecord: firstListRow(getLivestocks, "livestocks"),
    onOpen: (row) => setSearchParams((params) => { const next = new URLSearchParams(params); next.delete(VIEW_PARAM); next.set("livestock", row._id); return next; }, { replace: true }),
    clearParam: false,
  });

  const [search, setSearch] = useState("");
  const [health, setHealth] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [archived, setArchived] = useState(false);
  const restore = useRestore("livestocks");
  const limit = 10;

  const queryFilters = {
    page,
    limit,
    ...(archived ? { archived: true } : {}),
    ...(search ? { search } : {}),
    // Local state/UI copy uses "health"; the backend query schema
    // (getLivestocksQuerySchema) only recognizes "condition" — translate
    // here at the request boundary, same pattern as LivestockModal.
    ...(health ? { condition: health } : {}),
    ...(status ? { status } : {}),
  };

  const { data, isLoading, isError, error } = useLivestocks(queryFilters);
  const rows = data?.livestocks ?? [];
  const pagination = data?.pagination;

  // Farmer options for the assign modal, scoped to the livestock's own
  // association. Only fires while a row is actually being assigned.
  const { data: farmersData, isLoading: farmersLoading } =
    useFarmersByAssociationId(
      assignRow?.association?._id ?? assignRow?.association,
    );
  const farmerOptions = (farmersData?.farmers ?? []).map((f) => ({
    value: f._id,
    label: f.fullName,
  }));

  const updateMutation = useUpdateLivestock({
    onSuccess: () => {
      setAssignRow(null);
      setStatusRow(null);
    },
    onError: (err) => console.error("Failed to update livestock:", err),
  });
  const deleteMutation = useDeleteLivestock({
    onSuccess: () => setDeleteRow(null),
    onError: (err) => console.error("Failed to delete livestock:", err),
  });

  const openAdd = () => {
    if (!can.add || !isManagerRole) return;
    setCoordModal({
      mode: "add",
      data: {
        id: "",
        propertyNumber: "",
        animalType: "",
        breed: "",
        gender: "male",
        health: "healthy",
        dob: "",
        color: "",
        farmer: "",
        associationId: "",
      },
    });
  };

  const openCoordEdit = (row) => {
    if (!can.edit || !isManagerRole) return;
    setCoordModal({
      mode: "edit",
      data: {
        _id: row._id,
        animalType: row.animalType,
        id: row.propertyNumber,
        propertyNumber: row.propertyNumber,
        animal: row.animal,
        breed: row.breed,
        gender: row.gender,
        health: row.condition,
        dob: row.birthDate,
        color: row.color,
        farmer: row.assignedFarmer?._id,
        associationId: row.association?._id ?? row.association,
        reservedBy: row.reservedBy || null,
        mother: row.mother ?? null,
      },
    });
  };

  const openAssign = (row) => {
    if (!can.edit) return;
    setAssignRow(row);
  };

  const openStatus = (row) => {
    if (!can.edit) return;
    setStatusRow(row);
  };

  const openDelete = (row) => {
    if (!can.delete || !isManagerRole) return;
    setDeleteRow(row);
  };

  // FAR: assign livestock to a farmer.
  const handleAssign = (farmerId) => {
    if (!assignRow || !can.edit) return;
    updateMutation.mutate({
      id: assignRow._id,
      assignedFarmer: farmerId,
      status: "assigned",
    });
  };

  // FAR: update livestock health.
  const handleStatusUpdate = (health) => {
    if (!statusRow || !can.edit) return;
    updateMutation.mutate({ id: statusRow._id, condition: health });
  };

  const handleDelete = () => {
    if (!deleteRow || !can.delete || !isManagerRole) return;
    deleteMutation.mutate(deleteRow._id);
  };

  return (
    <div>
      <PageHeader
        title="Livestock"
        subtitle="Animal welfare and livestock inventory management."
        action={
          can.add && isManagerRole ? (
            <Button variant="accent" onClick={openAdd}>
              <Plus className="h-4 w-4" /> Add Livestock
            </Button>
          ) : null
        }
      />

      {restore.modal}

      {isError && (
        <div className="mb-4 rounded-md bg-red-50 dark:bg-danger-10 px-3 py-2 text-sm text-red-600 dark:text-danger">
          {error?.response?.data?.message ||
            error?.message ||
            "Failed to load livestock"}
        </div>
      )}

      <DataTable
        searchPlaceholder="Search animal…"
        search={search}
        onSearchChange={(v) => {
          setPage(1);
          setSearch(v);
        }}
        data={rows}
        loading={isLoading}
        pagination={
          pagination
            ? {
                page: pagination.page,
                limit: pagination.limit,
                total: pagination.total,
                onPageChange: setPage,
              }
            : undefined
        }
        filters={[
          archiveFilter(archived, (value) => {
            setPage(1);
            setArchived(value);
          }),
          {
            key: "health",
            label: "Health",
            options: LIVESTOCK_HEALTH_OPTIONS,
            value: health,
            onChange: (v) => {
              setPage(1);
              setHealth(v);
            },
          },
          {
            key: "status",
            label: "Status",
            options: STATUS_OPTIONS,
            value: status,
            onChange: (v) => {
              setPage(1);
              setStatus(v);
            },
          },
        ]}
        columns={[
          {
            key: "propertyNumber",
            header: "Property Number",
            cell: (r) => (
              <div className="flex items-center gap-6">
                <div>
                  <div className="font-semibold text-foreground">
                    {r.propertyNumber}
                  </div>
                  <div className="text-xs text-secondary">
                    {r.animalType?.name ?? r.animal} · {r.breed?.name ?? "—"}
                  </div>
                </div>
                {r.reservedBy && (
                  <StatusPill tone={statusTone.reserved} className="mt-1">
                    Reserved
                  </StatusPill>
                )}
              </div>
            ),
          },
          ...(role !== "far"
            ? [
                {
                  key: "association",
                  header: "Association",
                  accessor: (r) => r.association?.name || "",
                  cell: (r) => r.association?.name || "—",
                },
              ]
            : []),
          {
            key: "farmer",
            header: "Assigned Farmer",
            accessor: (r) => r.assignedFarmer?.fullName || "",
            cell: (r) => r.assignedFarmer?.fullName || "—",
          },
          {
            key: "health",
            header: "Health",
            cell: (r) => (
              <StatusPill tone={healthTone[r.condition]}>
                {r.condition}
              </StatusPill>
            ),
          },
          {
            key: "status",
            header: "Status",
            cell: (r) => (
              <StatusPill tone={statusTone[r.status]}>{r.status}</StatusPill>
            ),
          },
          {
            key: "mortality",
            header: "Mortality",
            cell: (r) => r.condition === "deceased" ? `Deceased (${r.deceasedAt ? fmtDate(r.deceasedAt) : "Date unknown"})` : "Alive",
          },
          {
            key: "actions",
            header: "",
            align: "right",
            cell: (r) =>
              isManagerRole ? (
                <RowActions
                  archived={archived}
                  onRestore={archived && can.restore ? () => restore.ask(r._id, r.propertyNumber) : undefined}
                  onView={() => openView(r)}
                  onEdit={can.edit ? () => openCoordEdit(r) : undefined}
                  onDelete={can.delete ? () => openDelete(r) : undefined}
                />
              ) : (
                <div className="flex flex-wrap items-center justify-end gap-1">
                  <TextButton label="View" onClick={() => openView(r)} />
                  {can.edit && (
                    <TextButton label="Assign" onClick={() => openAssign(r)} />
                  )}
                  {can.edit && (
                    <TextButton
                      label="Update Health"
                      onClick={() => openStatus(r)}
                    />
                  )}
                </div>
              ),
          },
        ]}
      />

      {coordModal && isManagerRole && (
        <LivestockModal
          mode={coordModal.mode}
          initial={coordModal.data}
          onClose={() => setCoordModal(null)}
          onSave={() => setCoordModal(null)}
        />
      )}
      {assignRow && can.edit && !isManagerRole && (
        <AssignModal
          row={assignRow}
          options={farmerOptions}
          loading={farmersLoading}
          onClose={() => setAssignRow(null)}
          onSave={handleAssign}
        />
      )}
      {statusRow && can.edit && !isManagerRole && (
        <StatusUpdateModal
          row={statusRow}
          onClose={() => setStatusRow(null)}
          onSave={handleStatusUpdate}
          entityLabel="Livestock"
          fieldLabel="Health Status"
          statusField="condition"
          options={LIVESTOCK_HEALTH_OPTIONS}
        />
      )}
      {deleteRow && can.delete && isManagerRole && (
        <DeleteConfirmModal
          name={deleteRow.propertyNumber}
          onCancel={() => setDeleteRow(null)}
          onConfirm={handleDelete}
        />
      )}
      {drawerId && (
        <LivestockDrawer key={drawerId} row={rows.find((row) => row._id === drawerId) ?? { _id: drawerId }} onClose={closeView} />
      )}
    </div>
  );
}
