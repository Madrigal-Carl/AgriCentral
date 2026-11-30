import { useState } from "react";
import { useRestore, archiveFilter } from "@/hooks/useRestore";
import { usePermissions } from "@/constants/permissions";
import { Plus } from "lucide-react";

import { PageHeader, DataTable, RowActions } from "@/components/public";
import { Button } from "@/components/ui";
import {
  AssociationDrawer,
  DeleteConfirmModal,
  AssociationModal,
} from "@/components/modal";

import {
  useAssociations,
  useCreateAssociation,
  useUpdateAssociation,
  useDeleteAssociation,
} from "@/hooks/useAssociations";

/* ---------------- Page ---------------- */
export function AssociationsPage() {
  const can = usePermissions("associations");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [archived, setArchived] = useState(false);
  const restore = useRestore("associations");
  const limit = 10;
  const [modal, setModal] = useState(null);
  const [drawer, setDrawer] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [deleteError, setDeleteError] = useState(null);

  const filters = {
    page,
    limit,
    ...(archived ? { archived: true } : {}),
    ...(search ? { search } : {}),
  };

  const { data, isLoading, isError, error } = useAssociations(filters, {
    keepPreviousData: true,
  });

  const rows = data?.associations ?? [];
  const pagination = data?.pagination;

  const createMutation = useCreateAssociation({
    onSuccess: () => setModal(null),
  });
  const updateMutation = useUpdateAssociation({
    onSuccess: () => setModal(null),
  });
  const deleteMutation = useDeleteAssociation({
    onSuccess: () => {
      setConfirmDelete(null);
      setDeleteError(null);
    },
    onError: (err) => {
      setDeleteError(
        err?.response?.data?.message ||
          err.message ||
          "Failed to delete association",
      );
    },
  });

  const busy = createMutation.isPending || updateMutation.isPending;

  const openAdd = () => setModal({ mode: "add" });
  const openEdit = (row) => setModal({ mode: "edit", data: { ...row } });
  const openView = (row) => setDrawer(row);
  const askDelete = (row) => {
    setDeleteError(null);
    setConfirmDelete(row);
  };

  const confirmRemove = () => {
    if (!confirmDelete) return;
    deleteMutation.mutate(confirmDelete._id);
  };

  const handleSave = (values) => {
    const payload = { name: values.name, municipality: values.municipality, barangay: values.barangay };

    if (modal.mode === "edit") {
      updateMutation.mutate({ id: modal.data._id, ...payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const handleSearchChange = (value) => {
    setPage(1);
    setSearch(value);
  };

  return (
    <div>
      <PageHeader
        title="Associations"
        subtitle="Farmer associations registered in the system."
        action={
          <Button variant="accent" onClick={openAdd}>
            <Plus className="h-4 w-4" /> Add Association
          </Button>
        }
      />

      {restore.modal}

      {isError && (
        <div className="mb-4 rounded-md bg-red-50 dark:bg-danger-10 px-3 py-2 text-sm text-red-600 dark:text-danger">
          {error?.response?.data?.message ||
            error?.message ||
            "Failed to load associations"}
        </div>
      )}

      <DataTable
        searchPlaceholder="Search association…"
        search={search}
        onSearchChange={handleSearchChange}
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
            header: "Association Name",
            cell: (r) => (
              <div className="font-semibold text-foreground">{r.name}</div>
            ),
          },
          {
            key: "municipality",
            header: "Municipality",
            cell: (r) => r.municipality?.name ?? "—",
          },
          {
            key: "barangay",
            header: "Barangay",
            cell: (r) => r.barangay?.name ?? "—",
          },
          {
            key: "representative",
            header: "Farmers Representative",
            cell: (r) => r.far || "—",
          },
          {
            key: "membersCount",
            header: "Members",
            cell: (r) => r.members?.length ?? 0,
          },
          {
            key: "actions",
            header: "",
            align: "right",
            cell: (r) => (
              <RowActions
                archived={archived}
                onRestore={archived && can.restore ? () => restore.ask(r._id, r.name) : undefined}
                onView={() => openView(r)}
                onEdit={() => openEdit(r)}
                onDelete={() => askDelete(r)}
              />
            ),
          },
        ]}
      />

      {modal && (
        <AssociationModal
          mode={modal.mode}
          initial={modal.data}
          busy={busy}
          submitError={
            createMutation.error?.response?.data?.message ||
            createMutation.error?.message ||
            updateMutation.error?.response?.data?.message ||
            updateMutation.error?.message
          }
          onClose={() => setModal(null)}
          onSave={handleSave}
        />
      )}
      {drawer && (
        <AssociationDrawer row={drawer} onClose={() => setDrawer(null)} />
      )}
      {confirmDelete && (
        <DeleteConfirmModal
          id={confirmDelete._id}
          name={confirmDelete.name}
          error={deleteError}
          busy={deleteMutation.isPending}
          onCancel={() => setConfirmDelete(null)}
          onConfirm={confirmRemove}
        />
      )}
    </div>
  );
}
