import { useState, useEffect } from "react";
import { useRestore, archiveFilter } from "@/hooks/useRestore";
import { Plus } from "lucide-react";
import {
  PageHeader,
  DataTable,
  RowActions,
  StatusPill,
} from "@/components/public";
import { Button } from "@/components/ui";
import { RequestDecisionModal } from "@/components/modal/RequestDecisionModal";
import { typeLabel, typeTone, sevTone, sevLabel } from "@/constants/data";
import { usePermissions } from "@/constants/permissions";
import {
  DeleteConfirmModal,
  RequestDrawer,
  RequestModal,
  ReleaseModal,
  ReviewConfirmModal,
} from "@/components/modal";
import {
  getCurrentStage,
  canRevertDecision,
  getRequestLines,
  getDisplayStatus,
  isFullyApproved,
  statusTone,
  statusLabel,
  releaseStatusTone,
  releaseStatusLabel,
  REQUEST_STATUS_OPTIONS,
} from "@/utils/request";
import {
  useUpdateRequestApproval,
  useDeleteRequest,
  useRequests,
} from "@/hooks/useRequests";
import useAuth from "@/hooks/useAuth";
import { useViewRecord, firstListRow } from "@/hooks/useViewRecord";
import { getRequests } from "@/services/request.service";
import { fmtRequestedAt } from "@/utils/format";

export function RequestsPage() {
  const can = usePermissions("requests");
  const { role } = useAuth();

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [archived, setArchived] = useState(false);
  const restore = useRestore("requests");
  const limit = 10;

  const [modal, setModal] = useState(null);
  const [drawer, setDrawer] = useState(null);
  const [decisionRow, setDecisionRow] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [reviewRow, setReviewRow] = useState(null); // { row, action: "approve" | "deny" }
  const [releaseRow, setReleaseRow] = useState(null);

  // Debounce search input -> search query param
  useEffect(() => {
    const t = setTimeout(() => setSearch(searchInput), 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  // Reset to page 1 whenever filters change
  useEffect(() => {
    setPage(1);
  }, [search, status, archived]);

  const { data, isLoading } = useRequests({
    page,
    limit,
    ...(archived ? { archived: true } : {}),
    search: search || undefined,
    status: status || undefined,
  });

  const rows = data?.requests ?? [];
  const pagination = data?.pagination;

  const { mutate: submitApproval, isPending: isReviewing, error: reviewError, reset: resetReview } = useUpdateRequestApproval({
    onSuccess: () => { setReviewRow(null); setDrawer(null); },
  });
  const { mutate: removeRequest } = useDeleteRequest({
    onSuccess: () => setConfirmDelete(null),
  });

  const openAdd = () => {
    if (!can.add) return;
    setModal({ mode: "add", data: null });
  };
  const openEdit = (row) => {
    if (!can.edit) return;
    setModal({ mode: "edit", data: row });
  };
  const openView = (row) => setDrawer(row);
  // Opens the drawer for ?view=<id> (notification links).
  useViewRecord({ fetchRecord: firstListRow(getRequests, "requests"), onOpen: openView });
  const askDelete = (row) => {
    if (!can.delete) return;
    setConfirmDelete(row);
  };
  const confirmRemove = () => {
    if (!confirmDelete) return;
    removeRequest(confirmDelete._id);
  };

  const askApprove = (row) => { resetReview(); setReviewRow({ row, action: "approve" }); };
  const askDeny = (row) => { resetReview(); setReviewRow({ row, action: "deny" }); };
  // Releasing opens the release modal, which requires images.
  const askRelease = (row) => setReleaseRow(row);

  const confirmReview = (remarks) => {
    if (!reviewRow) return;

    submitApproval({
      id: reviewRow.row._id,
      status: reviewRow.action === "approve" ? "approved" : "denied",
      ...(remarks ? { remarks } : {}),
    });
  };

  // RequestModal owns its own create/update mutations internally (mirrors
  // FarmerModal), so this just closes the modal once it reports success.
  const handleSave = () => {
    setModal(null);
  };

  return (
    <div>
      <PageHeader
        title="Requests"
        subtitle="Resource requests across equipment and livestock."
        action={
          can.add ? (
            <Button variant="accent" onClick={openAdd}>
              <Plus className="h-4 w-4" /> Add Request
            </Button>
          ) : null
        }
      />
      {restore.modal}
      <DataTable
        loading={isLoading}
        data={rows}
        search={searchInput}
        onSearchChange={setSearchInput}
        searchPlaceholder="Search request…"
        filters={[
          archiveFilter(archived, setArchived),
          {
            key: "status",
            label: "Status",
            options: REQUEST_STATUS_OPTIONS,
            value: status,
            onChange: setStatus,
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
            key: "title",
            header: "Title",
            cell: (r) => (
              <div className="font-semibold text-foreground">{r.title}</div>
            ),
          },
          {
            key: "type",
            header: "Type",
            cell: (r) => (
              <StatusPill tone={typeTone[r.entityType]}>
                {typeLabel[r.entityType]}
              </StatusPill>
            ),
          },
          {
            key: "quantity",
            header: "Requested items",
            cell: (r) => getRequestLines(r).map((line) => `${line.quantity} × ${line.name ?? "Unknown item"}`).join(", ") || `${r.entityIds?.length ?? 0} items`,
          },
          {
            key: "severity",
            header: "Severity",
            cell: (r) => (
              <StatusPill tone={sevTone[r.severity]}>
                {sevLabel[r.severity]}
              </StatusPill>
            ),
          },
          {
            key: "status",
            header: "Status",
            cell: (r) => {
              const displayStatus = getDisplayStatus(r, role);
              return (
                <div className="flex flex-wrap items-center gap-1.5">
                  <StatusPill tone={statusTone[displayStatus]}>
                    {statusLabel[displayStatus]}
                  </StatusPill>
                  {isFullyApproved(r) && (
                    <StatusPill tone={releaseStatusTone[r.releaseStatus]}>
                      {releaseStatusLabel[r.releaseStatus]}
                    </StatusPill>
                  )}
                </div>
              );
            },
          },
          {
            key: "requestedAt",
            header: "Submitted",
            cell: (r) => fmtRequestedAt(r.createdAt),
          },
          {
            key: "actions",
            header: "",
            align: "right",
            cell: (r) => {
              const currentStage = getCurrentStage(r);
              const canReviewThis =
                can.review && currentStage && role === currentStage && getDisplayStatus(r) === "pending";
               const coordinatorReviewed = Object.values(r.approvalStatus ?? {}).some((entry) => ["approved", "denied"].includes(entry?.status));
              const canEditThis = can.edit && !coordinatorReviewed;
              const canDeleteThis = can.delete && !coordinatorReviewed;

              const canReleaseThis =
                role === "coordinator" &&
                isFullyApproved(r) &&
                r.releaseStatus !== "released";

              return (
                <RowActions
                  archived={archived}
                  onRestore={archived && can.restore ? () => restore.ask(r._id, r.title) : undefined}
                  onView={() => openView(r)}
                  onChangeDecision={canRevertDecision(r, role) ? () => setDecisionRow(r) : undefined}
                  onEdit={canEditThis ? () => openEdit(r) : undefined}
                  onDelete={canDeleteThis ? () => askDelete(r) : undefined}
                  onApprove={canReviewThis ? () => askApprove(r) : undefined}
                  onDeny={canReviewThis ? () => askDeny(r) : undefined}
                  onRelease={canReleaseThis ? () => askRelease(r) : undefined}
                />
              );
            },
          },
        ]}
      />

      {modal && (can.add || can.edit) && (
        <RequestModal
          mode={modal.mode}
          initial={modal.data}
          onClose={() => setModal(null)}
          onSave={handleSave}
        />
      )}
      {drawer && <RequestDrawer row={drawer} onClose={() => setDrawer(null)}
        role={role}
        onChangeDecision={canRevertDecision(drawer, role) ? () => setDecisionRow(drawer) : undefined}
        onApprove={!archived && can.review && role === getCurrentStage(drawer) && getDisplayStatus(drawer) === "pending" ? () => askApprove(drawer) : undefined}
        onDeny={!archived && can.review && role === getCurrentStage(drawer) && getDisplayStatus(drawer) === "pending" ? () => askDeny(drawer) : undefined}
      />}
      {decisionRow && canRevertDecision(decisionRow, role) && (
        <RequestDecisionModal row={decisionRow} role={role} onClose={() => setDecisionRow(null)}
          onSave={() => { setDecisionRow(null); setDrawer(null); }} />
      )}
      {confirmDelete && can.delete && (
        <DeleteConfirmModal
          id={confirmDelete._id}
          title={confirmDelete.title}
          onCancel={() => setConfirmDelete(null)}
          onConfirm={confirmRemove}
        />
      )}
      {reviewRow && can.review && (
          <ReviewConfirmModal
            row={reviewRow.row}
            action={reviewRow.action}
            onCancel={() => setReviewRow(null)}
            onConfirm={confirmReview}
            busy={isReviewing}
            submitError={reviewError?.response?.data?.message}
          />
        )}
      {releaseRow && role === "coordinator" && (
        <ReleaseModal
          row={releaseRow}
          onClose={() => setReleaseRow(null)}
          onSave={() => { setReleaseRow(null); setDrawer(null); }}
        />
      )}
    </div>
  );
}
