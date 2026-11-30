import { useState, useMemo } from "react";
import { useRestore, archiveFilter } from "@/hooks/useRestore";
import { Plus } from "lucide-react";

import {
  PageHeader,
  DataTable,
  RowActions,
  StatusPill,
} from "@/components/public";
import {
  DeleteConfirmModal,
  CropModal,
  ReviewConfirmModal,
  CropDrawer,
} from "@/components/modal";
import { Button } from "@/components/ui";

import { useCrops, useDeleteCrop, useDistributeCrop } from "@/hooks/useCrops";
import { useViewRecord, firstListRow } from "@/hooks/useViewRecord";
import { getCrops } from "@/services/crop.service";
import { usePermissions } from "@/constants/permissions";

const blankForm = {
  id: "",
  cropType: "",
  quantity: "",
  assignedFarmer: "",
  association: "",
};

export function CropsPage() {
  const capabilities = usePermissions("crops");

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [archived, setArchived] = useState(false);
  const restore = useRestore("crops");
  const limit = 10;

  const filters = {
    page,
    limit,
    ...(archived ? { archived: true } : {}),
    ...(search ? { search } : {}),
  };

  const { data, isLoading, isError, error } = useCrops(filters);
  const rows = data?.crops ?? [];
  const pagination = data?.pagination;

  const [modal, setModal] = useState(null);
  const [viewRow, setViewRow] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [deleteError, setDeleteError] = useState(null);
  const [confirmDistribute, setConfirmDistribute] = useState(null);
  const [distributeError, setDistributeError] = useState(null);

  const { mutate: deleteCropMutate, isPending: isDeleting } = useDeleteCrop({
    onSuccess: () => {
      setConfirmDelete(null);
      setDeleteError(null);
    },
    onError: (err) => {
      setDeleteError(
        err?.response?.data?.message || err.message || "Failed to delete crop",
      );
    },
  });

  const { mutate: distributeCropMutate, isPending: isDistributing } =
    useDistributeCrop({
      onSuccess: () => {
        setConfirmDistribute(null);
        setDistributeError(null);
      },
      onError: (err) => {
        setDistributeError(
          err?.response?.data?.message ||
            err.message ||
            "Failed to distribute crop",
        );
      },
    });

  const openAdd = () => setModal({ mode: "add", data: { ...blankForm } });
  const openEdit = (row) =>
    setModal({
      mode: "edit",
      data: {
        id: row._id,
        cropType: row.cropType,
        name: row.name,
        quantity: row.quantity,
        assignedFarmer: row.assignedFarmer?._id ?? row.assignedFarmer ?? "",
        association: row.association?._id ?? row.association ?? "",
      },
    });
  const openView = (row) => setViewRow(row);
  // Opens the drawer for ?view=<id> (notification links).
  useViewRecord({ fetchRecord: firstListRow(getCrops, "crops"), onOpen: openView });
  const askDelete = (row) => {
    setDeleteError(null);
    setConfirmDelete(row);
  };
  const askDistribute = (row) => {
    setDistributeError(null);
    setConfirmDistribute(row);
  };
  const confirmRemove = () => {
    if (!confirmDelete) return;
    deleteCropMutate(confirmDelete._id);
  };
  const confirmDistributeAction = () => {
    if (!confirmDistribute) return;
    distributeCropMutate(confirmDistribute._id);
  };

  return (
    <div>
      <PageHeader
        title="Crops"
        subtitle="Crop batches, yield weight, and farmer assignment."
        action={
          capabilities.add && (
            <Button variant="accent" onClick={openAdd}>
              <Plus className="h-4 w-4" /> Add Crop
            </Button>
          )
        }
      />

      {restore.modal}

      {isError && (
        <div className="mb-4 rounded-md bg-red-50 dark:bg-danger-10 px-3 py-2 text-sm text-red-600 dark:text-danger">
          {error?.response?.data?.message ||
            error?.message ||
            "Failed to load crops"}
        </div>
      )}

      <DataTable
        searchPlaceholder="Search by crop name…"
        search={search}
        onSearchChange={(v) => {
          setPage(1);
          setSearch(v);
        }}
        loading={isLoading}
        filters={[
          archiveFilter(archived, (value) => {
            setPage(1);
            setArchived(value);
          }),
        ]}
        data={rows}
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
        columns={[
          {
            key: "name",
            header: "Crop Name",
            cell: (r) => (
              <div className="font-semibold text-foreground">{r.name}</div>
            ),
          },
          {
            key: "quantity",
            header: "Quantity",
            cell: (r) => `${(r.quantity || 0).toLocaleString()}`,
          },
          {
            key: "unplanted",
            header: "Unplanted",
            cell: (r) => `${(r.unplanted || 0).toLocaleString()}`,
          },
          {
            key: "assignedFarmer",
            header: "Assigned Farmer",
            cell: (r) => r.assignedFarmer?.fullName || "—",
          },
          {
            key: "isDistributed",
            header: "Distributed",
            cell: (r) => (
              <StatusPill tone={r.isDistributed ? "success" : "neutral"}>
                {r.isDistributed ? "Yes" : "No"}
              </StatusPill>
            ),
          },
          {
            key: "actions",
            header: "",
            align: "right",
            cell: (r) => (
              <RowActions
                archived={archived}
                onRestore={archived && capabilities.restore ? () => restore.ask(r._id, r.name) : undefined}
                onView={() => openView(r)}
                onEdit={
                  capabilities.edit && !r.isDistributed
                    ? () => openEdit(r)
                    : undefined
                }
                onDelete={
                  capabilities.delete && !r.isDistributed
                    ? () => askDelete(r)
                    : undefined
                }
                onRelease={
                  capabilities.distribute && !r.isDistributed
                    ? () => askDistribute(r)
                    : undefined
                }
              />
            ),
          },
        ]}
      />

      {modal && (
        <CropModal
          mode={modal.mode}
          initial={modal.data}
          onClose={() => setModal(null)}
          onSave={() => setModal(null)}
        />
      )}

      {viewRow && (
        <CropDrawer
          row={viewRow}
          farmerName={viewRow.assignedFarmer?.fullName}
          onClose={() => setViewRow(null)}
        />
      )}

      {confirmDelete && (
        <DeleteConfirmModal
          id={confirmDelete._id}
          name={confirmDelete.name}
          error={deleteError}
          busy={isDeleting}
          onCancel={() => setConfirmDelete(null)}
          onConfirm={confirmRemove}
        />
      )}

      {confirmDistribute && (
        <ReviewConfirmModal
          row={{ title: confirmDistribute.name }}
          action="release"
          onCancel={() => setConfirmDistribute(null)}
          onConfirm={confirmDistributeAction}
        />
      )}

      {distributeError && (
        <div className="fixed bottom-4 right-4 z-50 rounded-md bg-red-50 dark:bg-danger-10 px-3 py-2 text-sm text-red-600 dark:text-danger shadow-lg">
          {distributeError}
        </div>
      )}
    </div>
  );
}
