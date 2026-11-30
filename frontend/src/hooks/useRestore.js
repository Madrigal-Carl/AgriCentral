import { createElement, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/api/axios";
import { RestoreConfirmModal } from "@/components/modal/RestoreConfirmModal";
import { getErrorMessage } from "@/utils/getErrorMessage";

/**
 * Restore an archived record after a confirmation (POST /<resource>/:id/restore), then refresh its lists.
 * `restore.ask(id, name)` opens the shared RestoreConfirmModal; render `{restore.modal}` once on the page.
 * `alsoInvalidate`: other query roots the restore changes (a farm's planting moves crop stock).
 */
export function useRestore(resource, { alsoInvalidate = [] } = {}) {
    const queryClient = useQueryClient();
    const [target, setTarget] = useState(null); // { id, name } while the modal is open
    const mutation = useMutation({
        mutationFn: (id) => api.post(`/${resource}/${id}/restore`).then((r) => r.data),
        onSuccess: () => {
            for (const key of [resource, ...alsoInvalidate]) queryClient.invalidateQueries({ queryKey: [key] });
            setTarget(null);
        },
    });

    const ask = (id, name) => {
        mutation.reset();
        setTarget({ id, name });
    };

    const modal =
        target &&
        createElement(RestoreConfirmModal, {
            name: target.name,
            busy: mutation.isPending,
            error: mutation.error ? getErrorMessage(mutation.error, "Failed to restore") : null,
            onCancel: () => setTarget(null),
            onConfirm: () => mutation.mutate(target.id),
        });

    return { ask, modal, isPending: mutation.isPending };
}

/** DataTable filter: "Active" (default) or "Archived" records. */
export const archiveFilter = (archived, onChange) => ({
    key: "archived",
    label: "Status",
    allLabel: "Active",
    options: [{ value: "archived", label: "Archived" }],
    value: archived ? "archived" : "",
    onChange: (value) => onChange(value === "archived"),
});
