import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import {
  Download,
  Laptop,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Tablet,
  X,
  XCircle,
  CheckCircle2,
} from "lucide-react";
import {
  createDevice,
  getDevices,
  setDeviceActiveStatus,
} from "../api/apiClient";
import { useAuth } from "../auth/AuthContext";
import PageHeader from "../components/ui/PageHeader";
import PaginationControls from "../components/ui/PaginationControls";
import type { CreateDeviceRequest, DeviceListItem } from "../types/adminTypes";
import { exportRowsToCsv } from "../utils/exportCsv";
import { formatDateTime, normalizeSearchText } from "../utils/formDisplay";

function SummaryCard({
  label,
  value,
  icon,
  tone,
}: {
  label: string;
  value: number;
  icon: ReactNode;
  tone: "blue" | "emerald" | "red" | "slate";
}) {
  const toneClass = {
    blue: "bg-blue-50 text-blue-700 ring-blue-100",
    emerald: "bg-emerald-50 text-emerald-700 ring-emerald-100",
    red: "bg-red-50 text-red-700 ring-red-100",
    slate: "bg-slate-100 text-slate-700 ring-slate-200",
  }[tone];

  return (
    <div className="rounded-[1.5rem] border border-white/70 bg-white/85 p-5 shadow-xl shadow-slate-200/70 ring-1 ring-slate-100/70 backdrop-blur-xl">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-sm font-bold text-slate-500">{label}</p>
          <p className="mt-2 text-3xl font-black text-slate-950">{value}</p>
        </div>

        <div
          className={`flex h-11 w-11 items-center justify-center rounded-2xl ring-1 ${toneClass}`}
        >
          {icon}
        </div>
      </div>
    </div>
  );
}

export default function DevicesPage() {
  const { hasPermission } = useAuth();
  const canManageDevices = hasPermission("devices.manage");

  const [devices, setDevices] = useState<DeviceListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [searchText, setSearchText] = useState("");

  const [deviceCode, setDeviceCode] = useState("");
  const [deviceName, setDeviceName] = useState("");
  const [deviceType, setDeviceType] = useState("Android Tablet");
  const [assignedBranch, setAssignedBranch] = useState("");
  const [appVersion, setAppVersion] = useState("");

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  async function loadDevices(showRefreshing = false) {
    try {
      setError("");

      if (showRefreshing) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const data = (await getDevices()) as DeviceListItem[];
      setDevices(data);
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Failed to load devices.");
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    loadDevices();
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchText, pageSize]);

  const stats = useMemo(() => {
    return {
      total: devices.length,
      active: devices.filter((device) => device.isActive).length,
      inactive: devices.filter((device) => !device.isActive).length,
    };
  }, [devices]);

  const filteredDevices = useMemo(() => {
    const search = normalizeSearchText(searchText);

    return devices.filter((device) => {
      const searchableText = normalizeSearchText(
        `${device.deviceCode} ${device.deviceName} ${device.deviceType} ${
          device.assignedBranch ?? ""
        } ${device.appVersion ?? ""}`
      );

      return searchableText.includes(search);
    });
  }, [devices, searchText]);

  const pagedDevices = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return filteredDevices.slice(startIndex, startIndex + pageSize);
  }, [filteredDevices, currentPage, pageSize]);

  function handleExportCsv() {
    const rows = filteredDevices.map((device) => ({
      DeviceCode: device.deviceCode,
      DeviceName: device.deviceName,
      DeviceType: device.deviceType,
      AssignedBranch: device.assignedBranch ?? "",
      AppVersion: device.appVersion ?? "",
      LastSeenAtUtc: device.lastSeenAtUtc ?? "",
      IsActive: device.isActive,
      CreatedAtUtc: device.createdAtUtc,
      UpdatedAtUtc: device.updatedAtUtc,
    }));

    exportRowsToCsv("devices.csv", rows);
  }

  async function handleCreateDevice(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setActionError("");

    if (!deviceCode.trim()) {
      setActionError("Device code is required.");
      return;
    }

    if (!deviceName.trim()) {
      setActionError("Device name is required.");
      return;
    }

    const request: CreateDeviceRequest = {
      deviceCode: deviceCode.trim(),
      deviceName: deviceName.trim(),
      deviceType: deviceType.trim(),
      assignedBranch: assignedBranch.trim() || null,
      appVersion: appVersion.trim() || null,
      notes: null,
      isActive: true,
    };

    try {
      await createDevice(request);

      setDeviceCode("");
      setDeviceName("");
      setDeviceType("Android Tablet");
      setAssignedBranch("");
      setAppVersion("");
      setShowCreateForm(false);

      await loadDevices(true);
    } catch (err) {
      if (err instanceof Error) {
        setActionError(err.message);
      } else {
        setActionError("Failed to create device.");
      }
    }
  }

  async function handleStatusChange(device: DeviceListItem, isActive: boolean) {
    try {
      setActionError("");
      await setDeviceActiveStatus(device.deviceId, isActive);
      await loadDevices(true);
    } catch (err) {
      if (err instanceof Error) {
        setActionError(err.message);
      } else {
        setActionError("Failed to update device status.");
      }
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="flex items-center gap-3 rounded-2xl bg-white px-5 py-4 text-slate-600 shadow-xl shadow-slate-200">
          <Loader2 className="animate-spin" size={20} />
          Loading devices...
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        eyebrow="Device fleet"
        title="Device Management"
        description="Manage Android tablets, Wacom devices, and signing workstations connected to the platform."
        action={
          <div className="flex flex-wrap gap-3">
            <button
              onClick={handleExportCsv}
              className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700 shadow-sm transition hover:bg-slate-50"
            >
              <Download size={16} />
              Export CSV
            </button>

            {canManageDevices && (
              <button
                onClick={() => setShowCreateForm(!showCreateForm)}
                className="inline-flex items-center gap-2 rounded-2xl bg-slate-950 px-5 py-3 text-sm font-bold text-white shadow-xl shadow-slate-300 transition hover:-translate-y-0.5 hover:bg-slate-800"
              >
                {showCreateForm ? <X size={16} /> : <Plus size={16} />}
                {showCreateForm ? "Close" : "Register Device"}
              </button>
            )}
          </div>
        }
      />

      {(error || actionError) && (
        <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800">
          {error || actionError}
        </div>
      )}

      <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-3">
        <SummaryCard
          label="Total Devices"
          value={stats.total}
          icon={<Tablet size={20} />}
          tone="slate"
        />

        <SummaryCard
          label="Active"
          value={stats.active}
          icon={<CheckCircle2 size={20} />}
          tone="emerald"
        />

        <SummaryCard
          label="Inactive"
          value={stats.inactive}
          icon={<XCircle size={20} />}
          tone="red"
        />
      </div>

      {showCreateForm && canManageDevices && (
        <form
          onSubmit={handleCreateDevice}
          className="mb-6 rounded-[1.75rem] border border-white/70 bg-white/85 p-6 shadow-xl shadow-slate-200/70 ring-1 ring-slate-100/70 backdrop-blur-xl"
        >
          <h3 className="mb-5 text-lg font-black text-slate-950">
            Register New Device
          </h3>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-5">
            <div>
              <label className="mb-2 block text-sm font-bold text-slate-600">
                Device Code
              </label>

              <input
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm font-medium"
                value={deviceCode}
                onChange={(event) => setDeviceCode(event.target.value)}
                placeholder="WACOM-001"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-bold text-slate-600">
                Device Name
              </label>

              <input
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm font-medium"
                value={deviceName}
                onChange={(event) => setDeviceName(event.target.value)}
                placeholder="Front Desk Tablet"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-bold text-slate-600">
                Device Type
              </label>

              <select
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm font-semibold text-slate-700"
                value={deviceType}
                onChange={(event) => setDeviceType(event.target.value)}
              >
                <option>Android Tablet</option>
                <option>Wacom Tablet</option>
                <option>Windows Signing Station</option>
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-bold text-slate-600">
                Branch
              </label>

              <input
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm font-medium"
                value={assignedBranch}
                onChange={(event) => setAssignedBranch(event.target.value)}
                placeholder="Accra"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-bold text-slate-600">
                App Version
              </label>

              <input
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm font-medium"
                value={appVersion}
                onChange={(event) => setAppVersion(event.target.value)}
                placeholder="1.0.0"
              />
            </div>
          </div>

          <div className="mt-5 flex justify-end">
            <button
              type="submit"
              className="rounded-2xl bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-xl shadow-blue-200 transition hover:bg-blue-700"
            >
              Register Device
            </button>
          </div>
        </form>
      )}

      <div className="mb-6 rounded-[1.75rem] border border-white/70 bg-white/85 p-5 shadow-xl shadow-slate-200/70 ring-1 ring-slate-100/70 backdrop-blur-xl">
        <div className="mb-4 flex items-center gap-2">
          <SlidersHorizontal size={18} className="text-blue-600" />
          <h3 className="font-black text-slate-950">Filter devices</h3>
        </div>

        <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-3">
          <Search size={18} className="text-slate-400" />

          <input
            className="w-full border-0 bg-transparent py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:shadow-none"
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
            placeholder="Search device code, name, branch, version..."
          />
        </div>

        <div className="mt-5 flex justify-end">
          <button
            onClick={() => loadDevices(true)}
            disabled={refreshing}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-blue-600 px-4 py-2 text-sm font-bold text-white shadow-lg shadow-blue-200 transition hover:bg-blue-700 disabled:opacity-50"
          >
            <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-[1.75rem] border border-white/70 bg-white/85 shadow-xl shadow-slate-200/70 ring-1 ring-slate-100/70 backdrop-blur-xl">
        {filteredDevices.length === 0 ? (
          <div className="p-10 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-3xl bg-slate-100 text-slate-500">
              <Tablet size={24} />
            </div>

            <h3 className="mt-4 text-lg font-black text-slate-950">
              No devices found
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              No devices matched your current search.
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1050px]">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="p-4 text-left text-xs font-black uppercase tracking-wide text-slate-500">
                      Device
                    </th>
                    <th className="p-4 text-left text-xs font-black uppercase tracking-wide text-slate-500">
                      Type
                    </th>
                    <th className="p-4 text-left text-xs font-black uppercase tracking-wide text-slate-500">
                      Branch
                    </th>
                    <th className="p-4 text-left text-xs font-black uppercase tracking-wide text-slate-500">
                      Version
                    </th>
                    <th className="p-4 text-left text-xs font-black uppercase tracking-wide text-slate-500">
                      Last Seen
                    </th>
                    <th className="p-4 text-left text-xs font-black uppercase tracking-wide text-slate-500">
                      Status
                    </th>
                    <th className="p-4 text-right text-xs font-black uppercase tracking-wide text-slate-500">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {pagedDevices.map((device) => (
                    <tr
                      key={device.deviceId}
                      className="border-t border-slate-200 transition hover:bg-slate-50"
                    >
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
                            {device.deviceType
                              .toLowerCase()
                              .includes("windows") ? (
                              <Laptop size={18} />
                            ) : (
                              <Tablet size={18} />
                            )}
                          </div>

                          <div>
                            <p className="font-black text-slate-950">
                              {device.deviceName}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                              {device.deviceCode}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="p-4">
                        <span className="rounded-xl bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
                          {device.deviceType}
                        </span>
                      </td>

                      <td className="p-4 text-sm font-semibold text-slate-700">
                        {device.assignedBranch ?? "—"}
                      </td>

                      <td className="p-4 text-sm text-slate-500">
                        {device.appVersion ?? "—"}
                      </td>

                      <td className="p-4 text-sm text-slate-500">
                        {device.lastSeenAtUtc
                          ? formatDateTime(device.lastSeenAtUtc)
                          : "Never"}
                      </td>

                      <td className="p-4">
                        {device.isActive ? (
                          <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                            Active
                          </span>
                        ) : (
                          <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-bold text-red-800">
                            Inactive
                          </span>
                        )}
                      </td>

                      <td className="p-4 text-right">
                        {canManageDevices &&
                          (device.isActive ? (
                            <button
                              onClick={() => handleStatusChange(device, false)}
                              className="inline-flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-3 py-2 text-sm font-bold text-red-700 transition hover:bg-red-100"
                            >
                              <XCircle size={16} />
                              Deactivate
                            </button>
                          ) : (
                            <button
                              onClick={() => handleStatusChange(device, true)}
                              className="inline-flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-bold text-emerald-700 transition hover:bg-emerald-100"
                            >
                              <CheckCircle2 size={16} />
                              Activate
                            </button>
                          ))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <PaginationControls
              currentPage={currentPage}
              pageSize={pageSize}
              totalItems={filteredDevices.length}
              onPageChange={setCurrentPage}
              onPageSizeChange={setPageSize}
            />
          </>
        )}
      </div>
    </div>
  );
}