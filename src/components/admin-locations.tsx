import { useCallback, useEffect, useState } from "react";
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import {
  ApiError,
  createLocation,
  deleteLocation,
  editLocation,
  listLocations,
  type ApiLocation,
  type LocationInput,
} from "@/lib/api";
import { getDemoState, subscribeDemoState, updateDemoState } from "@/lib/demo-mode";
import { tr } from "@/lib/i18n";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

const emptyForm = () => ({
  code: "",
  name: "",
  description: "",
  floor: "3F",
  x: "",
  y: "",
  yaw: "0",
});

export function LocationsPanel({
  demoMode,
  adminToken,
  onSessionExpired,
}: {
  demoMode: boolean;
  adminToken: string;
  onSessionExpired: () => void;
}) {
  const [locations, setLocations] = useState<ApiLocation[] | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<ApiLocation | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const next = demoMode
        ? getDemoState().locations.map((location) => ({ ...location, yaw: location.yaw ?? 0 }))
        : await listLocations();
      setLocations(next);
      setLoadError("");
    } catch {
      setLoadError(tr("無法載入地點資料。"));
    } finally {
      setLoading(false);
    }
  }, [demoMode]);

  useEffect(() => {
    void reload();
    if (demoMode)
      return subscribeDemoState(() => {
        void reload();
      });
  }, [demoMode, reload]);

  function reportError(failure: unknown) {
    if (failure instanceof ApiError && failure.status === 401) {
      onSessionExpired();
      return;
    }
    if (failure instanceof ApiError && [404, 409].includes(failure.status)) {
      setError(tr(failure.message));
    } else if (failure instanceof ApiError && failure.status === 422) {
      setError(tr("請檢查地點資料與座標格式。"));
    } else {
      setError(tr("無法確認操作結果，請重新載入地點確認後再試。"));
    }
  }

  function resetForm() {
    setForm(emptyForm());
    setEditing(null);
    setError("");
  }

  function startEdit(location: ApiLocation) {
    setEditing(location.code);
    setForm({
      code: location.code,
      name: location.name,
      description: location.description ?? "",
      floor: location.floor ?? "3F",
      x: location.x?.toString() ?? "",
      y: location.y?.toString() ?? "",
      yaw: (location.yaw ?? 0).toString(),
    });
    setMessage("");
    setError("");
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    const code = form.code.trim().toUpperCase();
    if (
      !/^[A-Z0-9]{1,32}$/.test(code) ||
      !form.name.trim() ||
      !form.floor.trim() ||
      [form.x, form.y, form.yaw].some((value) => !value.trim() || !Number.isFinite(Number(value)))
    ) {
      setError(tr("請檢查地點資料與座標格式。"));
      return;
    }
    const input: LocationInput = {
      name: form.name.trim(),
      description: form.description.trim() || null,
      floor: form.floor.trim(),
      x: Number(form.x),
      y: Number(form.y),
      yaw: Number(form.yaw),
    };
    setBusy(true);
    setError("");
    setMessage("");
    try {
      if (demoMode) {
        if (!editing && getDemoState().locations.some((location) => location.code === code)) {
          throw new ApiError("地點代碼已使用，請選擇其他代碼。", 409);
        }
        updateDemoState((state) => {
          const location = { code, ...input, description: input.description ?? "" };
          if (editing)
            state.locations = state.locations.map((item) =>
              item.code === editing ? location : item,
            );
          else state.locations.push(location);
        });
      } else {
        const saved = editing
          ? await editLocation(editing, input, adminToken)
          : await createLocation({ code, ...input }, adminToken);
        setLocations((current) =>
          [...(current ?? []).filter((item) => item.code !== saved.code), saved].sort((a, b) =>
            a.code.localeCompare(b.code),
          ),
        );
      }
      setMessage(tr(editing ? "地點已更新。" : "地點已新增。"));
      resetForm();
    } catch (failure) {
      reportError(failure);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!deleting || busy) return;
    const code = deleting.code;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      if (demoMode) {
        updateDemoState((state) => {
          state.locations = state.locations.filter((item) => item.code !== code);
        });
      } else {
        await deleteLocation(code, adminToken);
        setLocations((current) => (current ?? []).filter((item) => item.code !== code));
      }
      if (editing === code) resetForm();
      setDeleting(null);
      setMessage(tr("地點已刪除。"));
    } catch (failure) {
      reportError(failure);
      setDeleting(null);
    } finally {
      setBusy(false);
    }
  }

  const inputClass =
    "mt-1 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20 disabled:opacity-60";
  return (
    <div className="space-y-4">
      {message && (
        <p role="status" className="rounded-lg border border-success/30 bg-success/10 p-3 text-sm">
          {message}
        </p>
      )}
      {error && (
        <p
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
        >
          {error}
        </p>
      )}
      <div className="grid gap-6 md:grid-cols-[1fr_360px]">
        <section
          className="min-w-0 overflow-hidden rounded-2xl border border-border bg-card"
          style={{ boxShadow: "var(--shadow-card)" }}
        >
          <div className="flex items-center justify-between border-b border-border p-4">
            <h2 className="font-semibold">{tr("已註冊地點")}</h2>
            <button
              type="button"
              onClick={() => {
                void reload();
              }}
              disabled={busy || loading}
              className="rounded-lg px-3 py-2 text-sm text-primary disabled:opacity-50"
            >
              {tr("重新載入")}
            </button>
          </div>
          {loadError && (
            <p role="alert" className="p-4 text-sm text-destructive">
              {loadError}
            </p>
          )}
          {!locations && !loadError ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-5 w-5 animate-spin" />
            </div>
          ) : locations?.length === 0 ? (
            <p className="py-16 text-center text-sm text-muted-foreground">{tr("尚未新增地點")}</p>
          ) : (
            <div className="divide-y divide-border">
              {locations?.map((location) => (
                <article
                  key={location.code}
                  className="flex flex-wrap items-center gap-3 p-4"
                  data-location-code={location.code}
                >
                  <div className="min-w-0 flex-1">
                    <div className="break-words font-medium">
                      <span className="mr-2 font-mono text-primary">{location.code}</span>
                      {tr(location.name)}
                    </div>
                    {location.description && (
                      <p className="mt-1 break-words text-xs text-muted-foreground">
                        {tr(location.description)}
                      </p>
                    )}
                    <p className="mt-1 break-words font-mono text-xs text-muted-foreground">
                      {location.floor ?? "—"} · X: {location.x ?? "—"} · Y: {location.y ?? "—"} ·
                      yaw: {location.yaw ?? "—"}
                    </p>
                  </div>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => startEdit(location)}
                      aria-label={tr("編輯地點 {{code}}", { code: location.code })}
                      className="rounded-lg p-2 text-primary hover:bg-primary/10 disabled:opacity-50"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setDeleting(location);
                        setError("");
                      }}
                      aria-label={tr("刪除地點 {{code}}", { code: location.code })}
                      className="rounded-lg p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive disabled:opacity-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
        <form
          onSubmit={save}
          className="h-fit min-w-0 rounded-2xl border border-border bg-card p-5"
          style={{ boxShadow: "var(--shadow-card)" }}
        >
          <h2 className="font-semibold">{tr(editing ? "編輯地點" : "新增地點")}</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            {tr("地點代碼會嵌入 QR Code，建立後無法更改。")}
          </p>
          <fieldset disabled={busy} className="mt-4 space-y-3">
            <label className="block text-xs font-medium">
              {tr("代碼（英數字）")}
              <input
                required
                pattern="[a-zA-Z0-9]+"
                maxLength={32}
                disabled={Boolean(editing)}
                value={form.code}
                onChange={(event) => setForm({ ...form, code: event.target.value })}
                placeholder="A1"
                className={inputClass}
              />
            </label>
            <label className="block text-xs font-medium">
              {tr("名稱")}
              <input
                required
                maxLength={120}
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                className={inputClass}
              />
            </label>
            <label className="block text-xs font-medium">
              {tr("樓層")}
              <input
                required
                maxLength={30}
                value={form.floor}
                onChange={(event) => setForm({ ...form, floor: event.target.value })}
                className={inputClass}
              />
            </label>
            <label className="block text-xs font-medium">
              {tr("說明（可選）")}
              <input
                maxLength={500}
                value={form.description}
                onChange={(event) => setForm({ ...form, description: event.target.value })}
                className={inputClass}
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              {(["x", "y"] as const).map((key) => (
                <label key={key} className="block text-xs font-medium">
                  {key.toUpperCase()}
                  <input
                    required
                    type="number"
                    step="any"
                    value={form[key]}
                    onChange={(event) => setForm({ ...form, [key]: event.target.value })}
                    className={inputClass}
                  />
                </label>
              ))}
            </div>
            <label className="block text-xs font-medium">
              {tr("朝向 yaw（弧度）")}
              <input
                required
                type="number"
                step="any"
                value={form.yaw}
                onChange={(event) => setForm({ ...form, yaw: event.target.value })}
                className={inputClass}
              />
            </label>
            <p className="text-xs text-muted-foreground">
              {tr("座標請使用機器人地圖中的 X、Y；朝向未指定時可填 0。")}
            </p>
            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-50"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              {tr(editing ? "儲存變更" : "新增")}
            </button>
            {editing && (
              <button
                type="button"
                onClick={resetForm}
                className="w-full rounded-lg border border-border py-2 text-sm"
              >
                {tr("取消編輯")}
              </button>
            )}
          </fieldset>
        </form>
      </div>
      <Dialog
        open={Boolean(deleting)}
        onOpenChange={(open) => {
          if (!open && !busy) setDeleting(null);
        }}
      >
        <DialogContent>
          <DialogTitle>{tr("刪除地點 {{code}}？", { code: deleting?.code ?? "" })}</DialogTitle>
          <DialogDescription>
            {deleting?.name} — {tr("刪除後不再提供下單，既有訂單紀錄會保留。")}
          </DialogDescription>
          <DialogFooter>
            <button
              type="button"
              disabled={busy}
              onClick={() => setDeleting(null)}
              className="rounded-lg border border-border px-4 py-2 text-sm"
            >
              {tr("取消")}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                void remove();
              }}
              className="rounded-lg bg-destructive px-4 py-2 text-sm text-destructive-foreground disabled:opacity-50"
            >
              {tr(busy ? "處理中…" : "確認刪除")}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
