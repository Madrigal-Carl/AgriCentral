import { useState } from "react";
import { useRestore } from "@/hooks/useRestore";
import { Plus } from "lucide-react";

import {
  PageHeader,
  DataTable,
  RowActions,
  StatusPill,
  FarmerAvatar,
} from "@/components/public";
import {
  FarmerDrawer,
  FarmerModal,
  DeleteConfirmModal,
} from "@/components/modal";
import { Button } from "@/components/ui";

import { statusTone, positionLabel } from "@/constants/data";
import { usePermissions } from "@/constants/permissions";
import { useFarmers, useDeleteFarmer } from "@/hooks/useFarmers";
import { useAssociations } from "@/hooks/useAssociations";
import useAuth from "@/hooks/useAuth";
import { useViewRecord, firstListRow } from "@/hooks/useViewRecord";
import { getFarmers } from "@/services/farmer.service";

// One Status filter: the farmer's own status, or archived records (which can be restored).
const STATUS_OPTIONS = [
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
  { value: "archived", label: "Archived" },
];

const blankForm = {
  id: "",
  lastName: "",
  firstName: "",
  middleName: "",
  contact: "",
  email: "",
  gender: "male",
  dob: "",
  municipality: "",
  barangay: "",
  street: "",
  association: "",
  position: "member",
  farms: [],
  livestock: [],
  equipment: [],
  profileImage: [],
};

/* ---------------- Page ---------------- */
export function FarmersPage() {
  const can = usePermissions("farmers");
  const { role } = useAuth();
  const [associationId, setAssociationId] = useState("");
  const { data: associationsData } = useAssociations({ all: true }, { enabled: role !== "far" });

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [archived, setArchived] = useState(false);
  const restore = useRestore("farmers");
  const limit = 10;

  const filters = {
    page,
    limit,
    ...(archived ? { archived: true } : {}),
    ...(status ? { status } : {}),
    ...(search ? { search } : {}),
    ...(role !== "far" && associationId ? { associationId } : {}),
  };

  const { data, isLoading, isError, error } = useFarmers(filters);
  const rows = data?.farmers ?? [];
  const pagination = data?.pagination;

  const [modal, setModal] = useState(null);
  const [drawer, setDrawer] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [deleteError, setDeleteError] = useState(null);

  const { mutate: deleteFarmerMutate, isPending: isDeleting } = useDeleteFarmer(
    {
      onSuccess: () => {
        setConfirmDelete(null);
        setDeleteError(null);
      },
      onError: (err) => {
        setDeleteError(
          err?.response?.data?.message ||
            err.message ||
            "Failed to delete farmer",
        );
      },
    },
  );

  const openAdd = () => {
    if (!can.add) return;
    setModal({ mode: "add", data: { ...blankForm } });
  };
  const openEdit = (row) => {
    if (!can.edit) return;
    setModal({
      mode: "edit",
      data: {
        id: row._id,
        municipality: row.municipality,
        barangay: row.barangay,
        street: row.street,
        lastName: row.lastName,
        firstName: row.firstName,
        middleName: row.middleName || "",
        contact: row.contactNumber,
        email: row.emailAddress,
        gender: row.gender,
        dob: row.birthDate?.slice ? row.birthDate.slice(0, 10) : row.birthDate,
        address: row.address,
        // association comes back populated ({ _id, name }) from the list
        // endpoints; unwrap to the id for the form's <select>.
        association: row.association?._id ?? row.association ?? "",
        position: row.position,
        status: row.status,
        profileImage: row.profileImage ? [row.profileImage] : [],
        farms: row.farms || [],
        livestock: row.livestock || [],
        equipment: row.equipment || [],
        user: row.user,
      },
    });
  };
  const openView = (row) => setDrawer(row);
  // Opens the drawer for ?view=<id> (notification links).
  useViewRecord({ fetchRecord: firstListRow(getFarmers, "farmers"), onOpen: openView });
  const askDelete = (row) => {
    if (!can.delete) return;
    setDeleteError(null);
    setConfirmDelete(row);
  };
  const confirmRemove = () => {
    if (!confirmDelete || !can.delete) return;
    deleteFarmerMutate(confirmDelete._id);
  };

  return (
    <div>
      <PageHeader
        title="Farmers"
        subtitle="All registered farmers and their portfolio."
        action={
          can.add ? (
            <Button variant="accent" onClick={openAdd}>
              <Plus className="h-4 w-4" /> Add Farmer
            </Button>
          ) : null
        }
      />

      {restore.modal}

      {isError && (
        <div className="mb-4 rounded-md bg-red-50 dark:bg-danger-10 px-3 py-2 text-sm text-red-600 dark:text-danger">
          {error?.response?.data?.message ||
            error?.message ||
            "Failed to load farmers"}
        </div>
      )}

      <DataTable
        searchPlaceholder="Search farmer by name..."
        search={search}
        onSearchChange={(v) => {
          setPage(1);
          setSearch(v);
        }}
        loading={isLoading}
        data={rows}
        filters={[
          ...(role !== "far" ? [{
            key: "association",
            label: "Associations",
            options: (associationsData?.associations ?? []).map((a) => ({ value: a._id, label: a.name })),
            value: associationId,
            onChange: (v) => { setPage(1); setAssociationId(v); },
          }] : []),
          {
            key: "status",
            label: "Status",
            options: STATUS_OPTIONS,
            value: archived ? "archived" : status,
            onChange: (v) => {
              setPage(1);
              setArchived(v === "archived");
              setStatus(v === "archived" ? "" : v);
            },
          },
        ]}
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
            header: "Name",
            cell: (r) => (
              <div className="flex items-center gap-3">
                <FarmerAvatar row={r} size="sm" />
                <div className="font-semibold text-foreground">
                  {r.fullName}
                </div>
              </div>
            ),
          },
          ...(role !== "far" ? [{
            key: "association",
            header: "Association",
            cell: (r) => (
              <span className="text-sm text-foreground">
                {r.association?.name || "—"}
              </span>
            ),
          }] : []),
          {
            key: "farms",
            header: "Farms",
            cell: (r) => (r.farms || []).length,
          },
          {
            key: "livestock",
            header: "Livestock",
            cell: (r) => (r.livestock || []).length,
          },
          {
            key: "equipment",
            header: "Equipment",
            cell: (r) => (r.equipment || []).length,
          },
          {
            key: "status",
            header: "Status",
            cell: (r) => (
              <StatusPill tone={statusTone[r.status]}>{r.status}</StatusPill>
            ),
          },
          {
            key: "position",
            header: "Position",
            cell: (r) => (
              <span className="text-sm font-medium text-foreground">
                {positionLabel[r.position] || "—"}
              </span>
            ),
          },
          {
            key: "actions",
            header: "",
            align: "right",
            cell: (r) => (
              <RowActions
                archived={archived}
                onRestore={archived && can.restore ? () => restore.ask(r._id, r.fullName) : undefined}
                onView={() => openView(r)}
                onEdit={can.edit ? () => openEdit(r) : undefined}
                onDelete={can.delete ? () => askDelete(r) : undefined}
              />
            ),
          },
        ]}
      />

      {modal && (can.add || can.edit) && (
        <FarmerModal
          mode={modal.mode}
          initial={modal.data}
          onClose={() => setModal(null)}
          onSave={() => setModal(null)}
        />
      )}
      {drawer && <FarmerDrawer row={drawer} onClose={() => setDrawer(null)} />}
      {confirmDelete && can.delete && (
        <DeleteConfirmModal
          id={confirmDelete._id}
          name={confirmDelete.fullName}
          error={deleteError}
          busy={isDeleting}
          onCancel={() => setConfirmDelete(null)}
          onConfirm={confirmRemove}
        />
      )}
    </div>
  );
}
