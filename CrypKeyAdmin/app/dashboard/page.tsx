'use client';

import { AlertCircle, Ban, Check, ChevronLeft, ChevronRight, Clock, Copy, Eye, Filter, LogOut, Mail, RefreshCw, Search, Smartphone, Trash2, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

interface Request {
    _id: string;
    fullName: string;
    email: string;
    phone: string;
    deviceId: string;
    deviceName: string;
    deviceModel: string;
    status: 'pending' | 'approved' | 'rejected';
    createdAt: string;
    generatedKey?: string;
    requestType?: 'new' | 'unrevoke';
    revokedLicenseKey?: string;
    unrevocationReason?: string;
    licenseStatus?: 'active' | 'revoked' | 'expired';
    unrevokeRequest?: {
        reason: string;
        date: string;
    };
    emailSent?: boolean;
    emailSentAt?: string;
}

export default function Dashboard() {
    const router = useRouter();
    const [requests, setRequests] = useState<Request[]>([]);
    const [loading, setLoading] = useState(true);
    const [processingId, setProcessingId] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
    const [requestTypeFilter, setRequestTypeFilter] = useState<'all' | 'new' | 'unrevoke'>('all');
    const [currentPage, setCurrentPage] = useState(1);
    const [selectedRequest, setSelectedRequest] = useState<Request | null>(null);
    const [copiedKey, setCopiedKey] = useState<string | null>(null);
    const [autoApprove, setAutoApprove] = useState(false);
    const [settingsLoading, setSettingsLoading] = useState(false);
    const itemsPerPage = 10;

    const handleLogout = async () => {
        try {
            const res = await fetch('/api/admin/logout', { method: 'POST' });
            if (res.ok) {
                router.push('/login');
            }
        } catch (error) {
            console.error('Logout failed', error);
        }
    };

    const fetchRequests = async () => {
        setLoading(true);
        try {
            const res = await fetch('/api/admin/requests');
            const data = await res.json();
            setRequests(data);
        } catch (error) {
            console.error('Failed to fetch requests', error);
        } finally {
            setLoading(false);
        }
    };

    const fetchSettings = async () => {
        try {
            const res = await fetch('/api/admin/settings');
            const data = await res.json();
            if (data.autoApprove !== undefined) {
                setAutoApprove(data.autoApprove);
            }
        } catch (error) {
            console.error('Failed to fetch settings', error);
        }
    };

    useEffect(() => {
        fetchRequests();
        fetchSettings();
    }, []);

    const handleToggleAutoApprove = async () => {
        const newValue = !autoApprove;
        if (!confirm(`Are you sure you want to ${newValue ? 'ENABLE' : 'DISABLE'} Auto-Approval for all new license requests?`)) {
            return;
        }

        setSettingsLoading(true);
        try {
            const res = await fetch('/api/admin/settings', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ autoApprove: newValue }),
            });

            if (res.ok) {
                setAutoApprove(newValue);
            } else {
                alert('Failed to update settings');
            }
        } catch (error) {
            console.error('Failed to update settings', error);
        } finally {
            setSettingsLoading(false);
        }
    };

    const handleApprove = async (id: string) => {
        setProcessingId(id);
        try {
            const res = await fetch('/api/admin/approve', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id }),
            });

            const data = await res.json();

            if (data.success) {
                alert(`License Generated: ${data.licenseKey}\n\nPlease copy this key and send it to the user.`);
                fetchRequests(); // Refresh
            } else {
                alert('Failed to approve request: ' + data.error);
            }
        } catch (error) {
            alert('Error approving request');
        } finally {
            setProcessingId(null);
        }
    };

    const handleRevoke = async (licenseKey: string) => {
        if (!confirm(`Are you sure you want to revoke this license?\n\nKey: ${licenseKey}\n\nThe user will lose access to the app when they go online.`)) {
            return;
        }

        setProcessingId(licenseKey);
        try {
            const res = await fetch('/api/admin/revoke', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ licenseKey }),
            });

            const data = await res.json();

            if (data.success) {
                alert(`License revoked successfully!\n\nThe user will be logged out when they connect to the internet.`);
                fetchRequests(); // Refresh
            } else {
                alert('Failed to revoke license: ' + data.error);
            }
        } catch (error) {
            alert('Error revoking license');
        } finally {
            setProcessingId(null);
        }
    };

    const handleUnrevoke = async (req: Request) => {
        if (!confirm('Are you sure you want to reactivate this license?')) return;
        setProcessingId(req._id);
        try {
            const res = await fetch('/api/admin/unrevoke', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ requestId: req._id }),
            });
            if (res.ok) {
                fetchRequests();
            }
        } catch (error) {
            console.error('Unrevoke failed', error);
        } finally {
            setProcessingId(null);
        }
    };

    const handleDelete = async (req: Request) => {
        if (!confirm('Are you sure you want to PERMANENTLY delete this license? The user will be reset to Unlicensed state.')) return;

        setProcessingId(req._id);
        try {
            const res = await fetch(`/api/admin/delete?id=${req._id}`, {
                method: 'DELETE'
            });

            if (res.ok) {
                fetchRequests();
            } else {
                alert('Failed to delete');
            }
        } catch (error) {
            console.error('Delete failed', error);
        } finally {
            setProcessingId(null);
        }
    };

    const handleSendEmail = async (req: Request) => {
        if (!req.generatedKey) {
            alert('No license key found');
            return;
        }

        setProcessingId(req._id);
        try {
            const res = await fetch('/api/admin/send-key', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id: req._id }),
            });

            const data = await res.json();

            if (data.success) {
                alert(`✅ License key sent to ${req.email}`);
                fetchRequests();
            } else {
                alert('Failed to send email: ' + data.error);
            }
        } catch (error) {
            alert('Error sending email');
        } finally {
            setProcessingId(null);
        }
    };

    const copyToClipboard = (text: string) => {
        navigator.clipboard.writeText(text);
        setCopiedKey(text);
        setTimeout(() => setCopiedKey(null), 2000);
    };

    // Filter and search logic
    const filteredRequests = requests.filter((req) => {
        const matchesSearch =
            req.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
            req.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
            req.phone.includes(searchQuery) ||
            req.deviceId.toLowerCase().includes(searchQuery.toLowerCase()) ||
            req.deviceName.toLowerCase().includes(searchQuery.toLowerCase());

        const matchesStatus = statusFilter === 'all' || req.status === statusFilter;
        const matchesRequestType =
            requestTypeFilter === 'all' ||
            (requestTypeFilter === 'new' && (!req.requestType || req.requestType === 'new')) ||
            (requestTypeFilter === 'unrevoke' && (req.requestType === 'unrevoke' || !!req.unrevokeRequest));

        return matchesSearch && matchesStatus && matchesRequestType;
    });

    // Sorting: Prioritize Pending Un-revokes -> Pending New -> Others
    const sortedRequests = [...filteredRequests].sort((a, b) => {
        // defined helper to check if item is pending unrevoke
        const isPendingUnrevoke = (r: Request) => !!r.unrevokeRequest || (r.requestType === 'unrevoke' && r.status === 'pending');

        const aUnrevoke = isPendingUnrevoke(a);
        const bUnrevoke = isPendingUnrevoke(b);

        if (aUnrevoke && !bUnrevoke) return -1;
        if (!aUnrevoke && bUnrevoke) return 1;

        // Then pending new requests
        const aPending = a.status === 'pending';
        const bPending = b.status === 'pending';

        if (aPending && !bPending) return -1;
        if (!aPending && bPending) return 1;

        // Default to original order (createdAt desc)
        return 0;
    });

    // Pagination logic
    const totalPages = Math.ceil(sortedRequests.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentRequests = sortedRequests.slice(startIndex, endIndex);

    // Reset to page 1 when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchQuery, statusFilter, requestTypeFilter]);

    const getStatusCount = (status: 'pending' | 'approved' | 'rejected') => {
        return requests.filter(req => req.status === status).length;
    };

    return (
        <div className="min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8">
            <div className="max-w-7xl mx-auto">
                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-6 sm:mb-8 gap-4">
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">License Requests</h1>
                        <p className="text-gray-500 mt-1 text-sm sm:text-base">Manage and approve device access requests</p>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="flex items-center gap-3 px-4 py-2 bg-white border border-gray-300 rounded-lg mr-2 hidden lg:flex">
                            <div className="flex flex-col">
                                <span className="text-xs font-semibold text-gray-500 uppercase">Auto-Approve</span>
                                <span className={`text-[10px] font-bold ${autoApprove ? 'text-green-600' : 'text-gray-400'}`}>
                                    {autoApprove ? 'ACTIVE' : 'OFF'}
                                </span>
                            </div>
                            <button
                                onClick={handleToggleAutoApprove}
                                disabled={settingsLoading}
                                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${autoApprove ? 'bg-green-600' : 'bg-gray-200'}`}
                            >
                                <span
                                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${autoApprove ? 'translate-x-6' : 'translate-x-1'}`}
                                />
                            </button>
                        </div>
                        <button
                            onClick={fetchRequests}
                            className="flex items-center gap-2 px-3 sm:px-4 py-2 bg-white border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 text-sm sm:text-base"
                        >
                            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
                            <span className="hidden sm:inline">Refresh</span>
                        </button>
                        <button
                            onClick={handleLogout}
                            className="flex items-center gap-2 px-3 sm:px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 text-sm sm:text-base"
                        >
                            <LogOut size={16} />
                            <span className="hidden sm:inline">Logout</span>
                        </button>
                    </div>
                </div>

                {/* Stats Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4 mb-6">
                    <div className="bg-white p-3 sm:p-4 rounded-lg border border-gray-200">
                        <div className="text-gray-500 text-xs sm:text-sm">Total Requests</div>
                        <div className="text-xl sm:text-2xl font-bold text-gray-900">{requests.length}</div>
                    </div>
                    <div className="bg-white p-3 sm:p-4 rounded-lg border border-gray-200">
                        <div className="text-gray-500 text-xs sm:text-sm">Pending</div>
                        <div className="text-xl sm:text-2xl font-bold text-yellow-600">{getStatusCount('pending')}</div>
                    </div>
                    <div className="bg-white p-3 sm:p-4 rounded-lg border border-gray-200">
                        <div className="text-gray-500 text-xs sm:text-sm">Approved</div>
                        <div className="text-xl sm:text-2xl font-bold text-green-600">{getStatusCount('approved')}</div>
                    </div>
                    <div className="bg-white p-3 sm:p-4 rounded-lg border border-gray-200">
                        <div className="text-gray-500 text-xs sm:text-sm">Rejected</div>
                        <div className="text-xl sm:text-2xl font-bold text-red-600">{getStatusCount('rejected')}</div>
                    </div>
                    <div className={`p-3 sm:p-4 rounded-lg border cursor-pointer transition-all ${autoApprove ? 'bg-green-50 border-green-200' : 'bg-gray-50 border-gray-200'}`} onClick={handleToggleAutoApprove}>
                        <div className="text-gray-500 text-xs sm:text-sm">Robot Status</div>
                        <div className={`text-xl sm:text-2xl font-bold ${autoApprove ? 'text-green-600' : 'text-gray-400'}`}>
                            {autoApprove ? 'Automated' : 'Manual'}
                        </div>
                    </div>
                </div>

                {/* Search and Filter */}
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 mb-6">
                    <div className="flex flex-col gap-4">
                        {/* Search */}
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
                            <input
                                type="text"
                                placeholder="Search by name, email, phone, or device..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full text-black pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm sm:text-base"
                            />
                        </div>

                        {/* Status Filter */}
                        <div className="flex items-center gap-2 flex-wrap">
                            <Filter size={16} className="text-gray-400" />
                            <select
                                value={statusFilter}
                                onChange={(e) => setStatusFilter(e.target.value as any)}
                                className="px-4 py-2 text-black border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm sm:text-base"
                            >
                                <option value="all">All Status</option>
                                <option value="pending">Pending</option>
                                <option value="approved">Approved</option>
                                <option value="rejected">Rejected</option>
                            </select>

                            {/* Request Type Filter */}
                            <select
                                value={requestTypeFilter}
                                onChange={(e) => setRequestTypeFilter(e.target.value as any)}
                                className="px-4 py-2 text-black border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm sm:text-base"
                            >
                                <option value="all">All Types</option>
                                <option value="new">✨ New License</option>
                                <option value="unrevoke">🔄 Un-revoke</option>
                            </select>
                        </div>
                    </div>

                    {/* Active Filters Display */}
                    {(searchQuery || statusFilter !== 'all') && (
                        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
                            <span className="text-gray-500">Active filters:</span>
                            {searchQuery && (
                                <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded text-xs sm:text-sm">
                                    Search: "{searchQuery}"
                                </span>
                            )}
                            {statusFilter !== 'all' && (
                                <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded text-xs sm:text-sm">
                                    Status: {statusFilter}
                                </span>
                            )}
                            <button
                                onClick={() => {
                                    setSearchQuery('');
                                    setStatusFilter('all');
                                }}
                                className="text-blue-600 hover:text-blue-700 ml-2 text-xs sm:text-sm"
                            >
                                Clear all
                            </button>
                        </div>
                    )}
                </div>

                {/* Table - Responsive with card layout for mobile */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                    {/* Desktop Table View */}
                    <div className="hidden md:block overflow-x-auto">
                        <table className="w-full text-left">
                            <thead>
                                <tr className="bg-gray-50 border-b border-gray-100">
                                    <th className="px-6 py-4 font-semibold text-gray-700">User Details</th>
                                    <th className="px-6 py-4 font-semibold text-gray-700">Device Info</th>
                                    <th className="px-6 py-4 font-semibold text-gray-700">Status</th>
                                    <th className="px-6 py-4 font-semibold text-gray-700">Date</th>
                                    <th className="px-6 py-4 font-semibold text-gray-700 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {currentRequests.length === 0 && !loading ? (
                                    <tr>
                                        <td colSpan={5} className="px-6 py-12 text-center text-gray-500">
                                            {searchQuery || statusFilter !== 'all'
                                                ? 'No requests match your filters'
                                                : 'No requests found'}
                                        </td>
                                    </tr>
                                ) : (
                                    currentRequests.map((req) => (
                                        <tr key={req._id} className="hover:bg-gray-50 transition-colors">
                                            <td className="px-6 py-4">
                                                <div className="font-medium text-gray-900">{req.fullName}</div>
                                                <div className="text-sm text-gray-500">{req.email}</div>
                                                <div className="text-sm text-gray-500">{req.phone}</div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-2 text-gray-700">
                                                    <Smartphone size={16} />
                                                    <span className="font-medium">{req.deviceName || 'Unknown Device'}</span>
                                                </div>
                                                <div className="text-sm text-gray-500 font-mono mt-1 text-xs">
                                                    ID: {req.deviceId.substring(0, 8)}...
                                                </div>
                                                <div className="text-xs text-gray-400">
                                                    {req.deviceModel}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex flex-col gap-2">
                                                    {/* Status Badge */}
                                                    <div>
                                                        {req.status === 'pending' && (
                                                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                                                                <Clock size={12} /> Pending
                                                            </span>
                                                        )}
                                                        {req.status === 'approved' && (
                                                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                                                <Check size={12} /> Approved
                                                            </span>
                                                        )}
                                                        {req.status === 'rejected' && (
                                                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
                                                                <AlertCircle size={12} /> Rejected
                                                            </span>
                                                        )}
                                                        {req.unrevokeRequest && (
                                                            <div className="mt-1">
                                                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
                                                                    🔄 Un-revoke
                                                                </span>
                                                            </div>
                                                        )}
                                                    </div>
                                                    {/* Request Type Badge */}
                                                    <div>
                                                        {req.requestType === 'unrevoke' ? (
                                                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
                                                                🔄 Un-revoke
                                                            </span>
                                                        ) : (
                                                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                                                                ✨ New License
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 text-sm text-gray-500">
                                                {new Date(req.createdAt).toLocaleDateString()}
                                                <div className="text-xs text-gray-400">
                                                    {new Date(req.createdAt).toLocaleTimeString()}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex items-center justify-end gap-2">
                                                    <button
                                                        onClick={() => setSelectedRequest(req)}
                                                        className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                                                        title="View Details"
                                                    >
                                                        <Eye size={18} />
                                                    </button>
                                                    {req.status === 'pending' ? (
                                                        req.requestType === 'unrevoke' ? (
                                                            <button
                                                                onClick={() => handleUnrevoke(req)}
                                                                disabled={!!processingId}
                                                                className="px-4 py-2 bg-orange-600 text-white text-sm font-medium rounded-lg hover:bg-orange-700 disabled:opacity-50 transition-colors"
                                                            >
                                                                {processingId === req._id ? 'Processing...' : 'Reactivate'}
                                                            </button>
                                                        ) : (
                                                            <button
                                                                onClick={() => handleApprove(req._id)}
                                                                disabled={!!processingId}
                                                                className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
                                                            >
                                                                {processingId === req._id ? 'Processing...' : 'Approve'}
                                                            </button>
                                                        )
                                                    ) : req.status === 'approved' && req.generatedKey ? (
                                                        <>
                                                            <button
                                                                onClick={() => copyToClipboard(req.generatedKey!)}
                                                                className="flex items-center gap-2 px-3 py-2 bg-green-50 text-green-700 text-sm font-medium rounded-lg hover:bg-green-100 transition-colors"
                                                            >
                                                                {copiedKey === req.generatedKey ? (
                                                                    <>
                                                                        <Check size={16} />
                                                                        Copied!
                                                                    </>
                                                                ) : (
                                                                    <>
                                                                        <Copy size={16} />
                                                                        Copy Key
                                                                    </>
                                                                )}
                                                            </button>
                                                            {/* Send Email Button */}
                                                            <button
                                                                onClick={() => handleSendEmail(req)}
                                                                disabled={processingId === req._id}
                                                                className={`flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-lg transition-colors ${req.emailSent
                                                                    ? 'bg-gray-100 text-gray-600 cursor-default'
                                                                    : 'bg-blue-50 text-blue-700 hover:bg-blue-100 disabled:opacity-50'
                                                                    }`}
                                                                title={req.emailSent ? `Email sent on ${new Date(req.emailSentAt!).toLocaleString()}` : 'Send license key via email'}
                                                            >
                                                                <Mail size={16} />
                                                                {processingId === req._id ? 'Sending...' : req.emailSent ? 'Email Sent' : 'Send Email'}
                                                            </button>
                                                            {req.unrevokeRequest ? (
                                                                <button
                                                                    onClick={() => handleUnrevoke(req)}
                                                                    disabled={!!processingId}
                                                                    className="flex items-center gap-2 px-3 py-2 bg-orange-600 text-white text-sm font-medium rounded-lg hover:bg-orange-700 disabled:opacity-50 transition-colors"
                                                                >
                                                                    Reactivate
                                                                </button>
                                                            ) : req.licenseStatus === 'revoked' ? (
                                                                <span className="flex items-center gap-2 px-3 py-2 bg-red-100 text-red-700 text-sm font-medium rounded-lg cursor-not-allowed opacity-75">
                                                                    <Ban size={16} />
                                                                    Revoked
                                                                </span>
                                                            ) : (
                                                                <button
                                                                    onClick={() => handleRevoke(req.generatedKey!)}
                                                                    disabled={!!processingId}
                                                                    className="flex items-center gap-2 px-3 py-2 bg-red-50 text-red-700 text-sm font-medium rounded-lg hover:bg-red-100 disabled:opacity-50 transition-colors"
                                                                    title="Revoke License"
                                                                >
                                                                    <Ban size={16} />
                                                                    Revoke
                                                                </button>
                                                            )}
                                                        </>
                                                    ) : null}
                                                    {/* Delete Action */}
                                                    <button
                                                        onClick={() => handleDelete(req)}
                                                        disabled={processingId === req._id}
                                                        className="p-2 hover:bg-red-50 rounded text-red-600 transition-colors"
                                                        title="Delete Request"
                                                    >
                                                        <Trash2 size={18} />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Mobile Card View */}
                    <div className="md:hidden">
                        {currentRequests.length === 0 && !loading ? (
                            <div className="px-6 py-12 text-center text-gray-500">
                                {searchQuery || statusFilter !== 'all'
                                    ? 'No requests match your filters'
                                    : 'No requests found'}
                            </div>
                        ) : (
                            <div className="divide-y divide-gray-100">
                                {currentRequests.map((req) => (
                                    <div key={req._id} className="p-4 hover:bg-gray-50 transition-colors">
                                        <div className="flex justify-between items-start mb-3">
                                            <div className="font-medium text-gray-900">{req.fullName}</div>
                                            {req.status === 'pending' && (
                                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                                                    <Clock size={12} /> Pending
                                                </span>
                                            )}
                                            {req.status === 'approved' && (
                                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                                    <Check size={12} /> Approved
                                                </span>
                                            )}
                                            {req.status === 'rejected' && (
                                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
                                                    <AlertCircle size={12} /> Rejected
                                                </span>
                                            )}
                                        </div>

                                        <div className="mb-3">
                                            {req.requestType === 'unrevoke' ? (
                                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
                                                    🔄 Un-revoke
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                                                    ✨ New License
                                                </span>
                                            )}
                                        </div>

                                        <div className="space-y-2 text-sm">
                                            <div className="text-gray-500">{req.email}</div>
                                            <div className="text-gray-500">{req.phone}</div>

                                            <div className="flex items-center gap-2 text-gray-700 pt-2">
                                                <Smartphone size={16} />
                                                <span className="font-medium">{req.deviceName || 'Unknown Device'}</span>
                                            </div>
                                            <div className="text-gray-500 font-mono text-xs">
                                                ID: {req.deviceId.substring(0, 8)}...
                                            </div>
                                            <div className="text-xs text-gray-400">
                                                {req.deviceModel}
                                            </div>

                                            <div className="text-gray-500 pt-2">
                                                {new Date(req.createdAt).toLocaleDateString()} at {new Date(req.createdAt).toLocaleTimeString()}
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-2 mt-4">
                                            <button
                                                onClick={() => setSelectedRequest(req)}
                                                className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                                                title="View Details"
                                            >
                                                <Eye size={18} />
                                            </button>
                                            {req.status === 'pending' ? (
                                                req.requestType === 'unrevoke' ? (
                                                    <button
                                                        onClick={() => handleUnrevoke(req)}
                                                        disabled={!!processingId}
                                                        className="px-4 py-2 bg-orange-600 text-white text-sm font-medium rounded-lg hover:bg-orange-700 disabled:opacity-50 transition-colors flex-1"
                                                    >
                                                        {processingId === req._id ? 'Processing...' : 'Reactivate'}
                                                    </button>
                                                ) : (
                                                    <button
                                                        onClick={() => handleApprove(req._id)}
                                                        disabled={!!processingId}
                                                        className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors flex-1"
                                                    >
                                                        {processingId === req._id ? 'Processing...' : 'Approve'}
                                                    </button>
                                                )
                                            ) : req.status === 'approved' && req.generatedKey ? (
                                                <>
                                                    <button
                                                        onClick={() => copyToClipboard(req.generatedKey!)}
                                                        className="flex items-center gap-2 px-3 py-2 bg-green-50 text-green-700 text-sm font-medium rounded-lg hover:bg-green-100 transition-colors flex-1 justify-center"
                                                    >
                                                        {copiedKey === req.generatedKey ? (
                                                            <>
                                                                <Check size={16} />
                                                                Copied!
                                                            </>
                                                        ) : (
                                                            <>
                                                                <Copy size={16} />
                                                                Copy Key
                                                            </>
                                                        )}
                                                    </button>
                                                    {/* Send Email Button */}
                                                    <button
                                                        onClick={() => handleSendEmail(req)}
                                                        disabled={processingId === req._id}
                                                        className={`flex items-center justify-center gap-2 flex-1 py-2 rounded-lg text-sm font-medium ${req.emailSent
                                                            ? 'bg-gray-100 text-gray-600'
                                                            : 'bg-blue-50 text-blue-700'
                                                            }`}
                                                    >
                                                        <Mail size={16} />
                                                        {processingId === req._id ? 'Sending...' : req.emailSent ? 'Sent' : 'Send Email'}
                                                    </button>
                                                    {req.unrevokeRequest ? (
                                                        <button
                                                            onClick={() => handleUnrevoke(req)}
                                                            disabled={!!processingId}
                                                            className="flex items-center justify-center gap-2 px-3 py-2 bg-orange-600 text-white text-sm font-medium rounded-lg hover:bg-orange-700 disabled:opacity-50 transition-colors flex-1"
                                                        >
                                                            Reactivate
                                                        </button>
                                                    ) : req.licenseStatus === 'revoked' ? (
                                                        <div className="flex items-center justify-center px-3 py-2 bg-red-100 text-red-700 rounded-lg">
                                                            <Ban size={16} />
                                                        </div>
                                                    ) : (
                                                        <button
                                                            onClick={() => handleRevoke(req.generatedKey!)}
                                                            disabled={!!processingId}
                                                            className="flex items-center gap-2 px-3 py-2 bg-red-50 text-red-700 text-sm font-medium rounded-lg hover:bg-red-100 disabled:opacity-50 transition-colors"
                                                            title="Revoke License"
                                                        >
                                                            <Ban size={16} />
                                                            Revoke
                                                        </button>
                                                    )}
                                                </>
                                            ) : null}

                                            {/* Delete Action */}
                                            <button
                                                onClick={() => handleDelete(req)}
                                                disabled={processingId === req._id}
                                                className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                                title="Delete Request"
                                            >
                                                <Trash2 size={18} />
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                    <div className="border-t border-gray-200 px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div className="text-sm text-gray-500">
                            Showing {startIndex + 1} to {Math.min(endIndex, filteredRequests.length)} of {filteredRequests.length} results
                        </div>
                        <div className="flex items-center justify-center gap-2">
                            <button
                                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                                disabled={currentPage === 1}
                                className="p-2 rounded-lg border border-gray-300 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                <ChevronLeft size={18} />
                            </button>

                            <div className="flex items-center gap-1">
                                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                                    <button
                                        key={page}
                                        onClick={() => setCurrentPage(page)}
                                        className={`px-3 py-1 rounded-lg text-sm font-medium transition-colors ${currentPage === page
                                            ? 'bg-blue-600 text-white'
                                            : 'text-gray-700 hover:bg-gray-100'
                                            }`}
                                    >
                                        {page}
                                    </button>
                                ))}
                            </div>

                            <button
                                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                                disabled={currentPage === totalPages}
                                className="p-2 rounded-lg border border-gray-300 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                <ChevronRight size={18} />
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Modal */}
            {
                selectedRequest && (
                    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                        <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                            {/* Modal Header */}
                            <div className="flex items-center justify-between p-4 sm:p-6 border-b border-gray-200">
                                <h2 className="text-xl sm:text-2xl font-bold text-gray-900">Request Details</h2>
                                <button
                                    onClick={() => setSelectedRequest(null)}
                                    className="p-2 hover:bg-gray-100 text-black rounded-lg transition-colors"
                                >
                                    <X size={20} />
                                </button>
                            </div>

                            {/* Modal Body */}
                            <div className="p-4 sm:p-6 space-y-6">
                                {/* Status Badge */}
                                <div>
                                    {selectedRequest.status === 'pending' && (
                                        <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium bg-yellow-100 text-yellow-800">
                                            <Clock size={16} /> Pending Approval
                                        </span>
                                    )}
                                    {selectedRequest.status === 'approved' && (
                                        <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium bg-green-100 text-green-800">
                                            <Check size={16} /> Approved
                                        </span>
                                    )}
                                    {selectedRequest.status === 'rejected' && (
                                        <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium bg-red-100 text-red-800">
                                            <AlertCircle size={16} /> Rejected
                                        </span>
                                    )}
                                </div>

                                {/* Request Type & Un-revoke Details */}
                                <div className="mb-4">
                                    {selectedRequest.unrevokeRequest && (
                                        <div className="mb-4 p-4 bg-orange-50 rounded-lg border border-orange-100">
                                            <div className="flex items-center gap-2 mb-3">
                                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
                                                    🔄 Un-revoke Request
                                                </span>
                                            </div>
                                            <div className="text-sm font-semibold text-orange-900 mb-1">
                                                Reason for Un-revocation:
                                            </div>
                                            <div className="p-3 bg-white rounded border border-orange-200 text-gray-800 text-sm mb-3 italic">
                                                "{selectedRequest.unrevokeRequest.reason}"
                                            </div>
                                            <div className="text-xs text-gray-500">
                                                Requested at: {new Date(selectedRequest.unrevokeRequest.date).toLocaleString()}
                                            </div>
                                        </div>
                                    )}
                                    {selectedRequest.requestType === 'unrevoke' && !selectedRequest.unrevokeRequest ? (
                                        <div className="p-4 bg-orange-50 rounded-lg border border-orange-100">
                                            <div className="flex items-center gap-2 mb-3">
                                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
                                                    🔄 Un-revoke Request
                                                </span>
                                            </div>
                                            <div className="text-sm font-semibold text-orange-900 mb-1">
                                                Reason for Un-revocation:
                                            </div>
                                            <div className="p-3 bg-white rounded border border-orange-200 text-gray-800 text-sm mb-3 italic">
                                                "{selectedRequest.unrevocationReason}"
                                            </div>
                                            <div className="text-xs text-gray-500 font-mono">
                                                Original Key: {selectedRequest.revokedLicenseKey}
                                            </div>
                                        </div>
                                    ) : !selectedRequest.unrevokeRequest && (
                                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                                            ✨ New License Request
                                        </span>
                                    )}
                                </div>

                                {/* User Information */}
                                <div>
                                    <h3 className="text-lg font-semibold text-gray-900 mb-3">User Information</h3>
                                    <div className="bg-gray-50 rounded-lg p-4 space-y-3">
                                        <div>
                                            <div className="text-sm text-gray-500">Full Name</div>
                                            <div className="font-medium text-gray-900">{selectedRequest.fullName}</div>
                                        </div>
                                        <div>
                                            <div className="text-sm text-gray-500">Email Address</div>
                                            <div className="font-medium text-gray-900">{selectedRequest.email}</div>
                                        </div>
                                        <div>
                                            <div className="text-sm text-gray-500">Phone Number</div>
                                            <div className="font-medium text-gray-900">{selectedRequest.phone}</div>
                                        </div>
                                    </div>
                                </div>

                                {/* Device Information */}
                                <div>
                                    <h3 className="text-lg font-semibold text-gray-900 mb-3">Device Information</h3>
                                    <div className="bg-gray-50 rounded-lg p-4 space-y-3">
                                        <div>
                                            <div className="text-sm text-gray-500">Device Name</div>
                                            <div className="font-medium text-gray-900 flex items-center gap-2">
                                                <Smartphone size={16} />
                                                {selectedRequest.deviceName || 'Unknown Device'}
                                            </div>
                                        </div>
                                        <div>
                                            <div className="text-sm text-gray-500">Device Model</div>
                                            <div className="font-medium text-gray-900">{selectedRequest.deviceModel}</div>
                                        </div>
                                        <div>
                                            <div className="text-sm text-gray-500">Device ID</div>
                                            <div className="font-mono text-sm text-gray-900 bg-white p-2 rounded border border-gray-200 break-all">
                                                {selectedRequest.deviceId}
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Request Information */}
                                <div>
                                    <h3 className="text-lg font-semibold text-gray-900 mb-3">Request Information</h3>
                                    <div className="bg-gray-50 rounded-lg p-4 space-y-3">
                                        <div>
                                            <div className="text-sm text-gray-500">Request ID</div>
                                            <div className="font-mono text-sm text-gray-900">{selectedRequest._id}</div>
                                        </div>
                                        <div>
                                            <div className="text-sm text-gray-500">Submitted On</div>
                                            <div className="font-medium text-gray-900">
                                                {new Date(selectedRequest.createdAt).toLocaleString()}
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* License Key */}
                                {selectedRequest.status === 'approved' && selectedRequest.generatedKey && (
                                    <div>
                                        <h3 className="text-lg font-semibold text-gray-900 mb-3">License Key</h3>
                                        <div className="bg-green-50 rounded-lg p-4 border border-green-200">
                                            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                                                <code className="font-mono text-sm text-green-900 break-all flex-1">
                                                    {selectedRequest.generatedKey}
                                                </code>
                                                <button
                                                    onClick={() => copyToClipboard(selectedRequest.generatedKey!)}
                                                    className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700 transition-colors justify-center"
                                                >
                                                    {copiedKey === selectedRequest.generatedKey ? (
                                                        <>
                                                            <Check size={16} />
                                                            Copied!
                                                        </>
                                                    ) : (
                                                        <>
                                                            <Copy size={16} />
                                                            Copy
                                                        </>
                                                    )}
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Modal Footer */}
                            <div className="border-t border-gray-200 p-4 sm:p-6 flex flex-col sm:flex-row sm:justify-end gap-3">
                                {selectedRequest.status === 'pending' ? (
                                    <button
                                        onClick={() => {
                                            handleApprove(selectedRequest._id);
                                            setSelectedRequest(null);
                                        }}
                                        disabled={!!processingId}
                                        className="px-6 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors w-full sm:w-auto"
                                    >
                                        {processingId === selectedRequest._id ? 'Processing...' : 'Approve Request'}
                                    </button>
                                ) : selectedRequest.unrevokeRequest && (
                                    <button
                                        onClick={() => {
                                            handleUnrevoke(selectedRequest);
                                            setSelectedRequest(null);
                                        }}
                                        disabled={!!processingId}
                                        className="px-6 py-2 bg-orange-600 text-white font-medium rounded-lg hover:bg-orange-700 disabled:opacity-50 transition-colors w-full sm:w-auto"
                                    >
                                        {processingId === selectedRequest._id ? 'Processing...' : 'Reactivate License'}
                                    </button>
                                )}
                                <button
                                    onClick={() => setSelectedRequest(null)}
                                    className="px-6 py-2 bg-gray-200 text-gray-700 font-medium rounded-lg hover:bg-gray-300 transition-colors w-full sm:w-auto"
                                >
                                    Close
                                </button>
                            </div>
                        </div>
                    </div>
                )
            }
        </div >
    );
}