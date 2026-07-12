import React, { useState, useEffect } from 'react';
import { 
  Cloud, 
  CloudUpload, 
  CloudDownload, 
  Trash2, 
  RefreshCw, 
  AlertTriangle, 
  CheckCircle2, 
  LogOut, 
  Database,
  Lock
} from 'lucide-react';
import { 
  initAuth, 
  googleSignIn, 
  logout, 
  listBackups, 
  createBackup, 
  downloadBackupContent, 
  deleteBackupFile, 
  DriveFile 
} from '../lib/googleDrive';
import { User } from 'firebase/auth';
import { Holding } from '../types';

interface GoogleDriveSyncProps {
  holdings: Holding[];
  onSyncSuccess: () => void;
}

export default function GoogleDriveSync({ holdings, onSyncSuccess }: GoogleDriveSyncProps) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [backups, setBackups] = useState<DriveFile[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Initialize auth state
  useEffect(() => {
    const unsubscribe = initAuth(
      (currentUser, accessToken) => {
        setUser(currentUser);
        setToken(accessToken);
        fetchBackupsList();
      },
      () => {
        setUser(null);
        setToken(null);
        setBackups([]);
      }
    );
    return () => unsubscribe();
  }, []);

  // Fetch list of backups from Drive
  const fetchBackupsList = async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await listBackups();
      setBackups(list);
    } catch (err: any) {
      console.error('Failed to list backups:', err);
      setError(err.message || 'Failed to sync with Google Drive.');
    } finally {
      setLoading(false);
    }
  };

  // Login handler
  const handleLogin = async () => {
    setError(null);
    setLoading(true);
    try {
      const result = await googleSignIn();
      if (result) {
        setUser(result.user);
        setToken(result.accessToken);
        setSuccessMessage('Successfully connected Google Drive!');
        setTimeout(() => setSuccessMessage(null), 3000);
      }
    } catch (err: any) {
      setError(err.message || 'Sign-In failed.');
    } finally {
      setLoading(false);
    }
  };

  // Logout handler
  const handleLogout = async () => {
    setError(null);
    try {
      await logout();
      setUser(null);
      setToken(null);
      setBackups([]);
    } catch (err: any) {
      setError(err.message || 'Logout failed.');
    }
  };

  // Create new backup file
  const handleCreateBackup = async () => {
    if (holdings.length === 0) {
      setError('Cannot backup an empty portfolio. Please add some holdings first.');
      return;
    }

    setSyncing(true);
    setError(null);
    try {
      const newFile = await createBackup(holdings);
      setSuccessMessage(`Backup "${newFile.name}" created successfully!`);
      await fetchBackupsList();
      setTimeout(() => setSuccessMessage(null), 4000);
    } catch (err: any) {
      setError(err.message || 'Failed to create backup.');
    } finally {
      setSyncing(false);
    }
  };

  // Restore/Import backup file (with explicit confirmation)
  const handleRestoreBackup = async (file: DriveFile) => {
    const confirmed = window.confirm(
      `Are you sure you want to restore the backup "${file.name}"?\nThis will overwrite your active portfolio with ${backups.length > 0 ? 'the archived' : ''} holdings.`
    );
    if (!confirmed) return;

    setSyncing(true);
    setError(null);
    try {
      const backupData = await downloadBackupContent(file.id);
      
      // Save to server
      const res = await fetch('/api/holdings/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ holdingsList: backupData })
      });

      if (!res.ok) {
        const errObj = await res.json();
        throw new Error(errObj.error || 'Failed to sync restored portfolio to backend.');
      }

      setSuccessMessage('Portfolio restored successfully from Google Drive!');
      onSyncSuccess();
      setTimeout(() => setSuccessMessage(null), 4000);
    } catch (err: any) {
      setError(err.message || 'Failed to restore backup.');
    } finally {
      setSyncing(false);
    }
  };

  // Delete backup file (with explicit confirmation)
  const handleDeleteBackup = async (file: DriveFile) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete the backup "${file.name}" from your Google Drive?\nThis action is permanent.`
    );
    if (!confirmed) return;

    setLoading(true);
    setError(null);
    try {
      await deleteBackupFile(file.id);
      setSuccessMessage('Backup deleted successfully.');
      await fetchBackupsList();
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err: any) {
      setError(err.message || 'Failed to delete backup.');
    } finally {
      setLoading(false);
    }
  };

  // Format date helper
  const formatDate = (dateStr?: string) => {
    if (!dateStr) return 'N/A';
    return new Date(dateStr).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div id="google-drive-sync-panel" className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <Cloud className="text-blue-600" size={18} />
          <h3 className="text-slate-900 font-bold text-sm">Google Drive Sync</h3>
        </div>
        {user && (
          <span className="bg-blue-50 text-blue-700 text-[9px] font-mono font-bold px-2 py-0.5 rounded uppercase tracking-wider">
            Cloud Connected
          </span>
        )}
      </div>

      {/* Description / Auth Button */}
      {!user ? (
        <div className="space-y-3">
          <p className="text-xs text-slate-500 leading-relaxed">
            Connect your Google account to back up your portfolio logs safely on Google Drive. You can restore your data onto any device instantly.
          </p>
          <button
            onClick={handleLogin}
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 py-2 px-4 rounded-lg font-semibold text-xs transition cursor-pointer shadow-sm disabled:opacity-50"
          >
            <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" className="w-4 h-4 shrink-0">
              <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
              <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
              <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
              <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
            </svg>
            <span>Sign in with Google</span>
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Active Connection Card */}
          <div className="bg-slate-50 border border-slate-100 rounded-lg p-3 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2.5">
              {user.photoURL ? (
                <img 
                  src={user.photoURL} 
                  alt={user.displayName || 'Google user'} 
                  className="w-8 h-8 rounded-full border border-slate-200"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
                  {user.displayName?.charAt(0) || user.email?.charAt(0) || 'G'}
                </div>
              )}
              <div className="min-w-0">
                <span className="font-bold text-slate-900 block truncate leading-tight">
                  {user.displayName || 'Google Account'}
                </span>
                <span className="text-[10px] text-slate-500 font-mono block truncate">
                  {user.email}
                </span>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="text-slate-400 hover:text-red-600 p-1.5 rounded transition cursor-pointer"
              title="Disconnect Account"
            >
              <LogOut size={14} />
            </button>
          </div>

          {/* Backup Action Bar */}
          <div className="pt-1">
            <button
              onClick={handleCreateBackup}
              disabled={syncing || holdings.length === 0}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-3 rounded-lg text-xs transition cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50"
            >
              <CloudUpload size={14} className={syncing ? 'animate-spin' : ''} />
              <span>Create Google Drive Backup ({holdings.length} holdings)</span>
            </button>
          </div>

          {/* Backups List Section */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-slate-400 font-mono font-bold uppercase tracking-widest">
                Saved Backup Logs
              </span>
              <button
                onClick={fetchBackupsList}
                disabled={loading}
                className="text-slate-400 hover:text-slate-700 p-1 transition cursor-pointer"
                title="Refresh list"
              >
                <RefreshCw size={11} className={loading ? 'animate-spin' : ''} />
              </button>
            </div>

            {loading && backups.length === 0 ? (
              <div className="text-center py-4 text-xs font-mono text-slate-400">
                Loading files from Drive...
              </div>
            ) : backups.length === 0 ? (
              <div className="bg-slate-50/50 border border-dashed border-slate-200 rounded-lg p-4 text-center text-xs text-slate-400 font-mono">
                No active portfolio backups found in your Drive. Click above to create one.
              </div>
            ) : (
              <div className="space-y-1.5 max-h-[160px] overflow-y-auto pr-1">
                {backups.map(file => (
                  <div 
                    key={file.id} 
                    className="group bg-slate-50 hover:bg-slate-100 border border-slate-200/60 rounded-lg p-2.5 flex items-center justify-between text-xs transition"
                  >
                    <div className="min-w-0 pr-2">
                      <div className="flex items-center gap-1.5">
                        <Database size={11} className="text-blue-500 shrink-0" />
                        <span className="font-mono text-[11px] font-semibold text-slate-800 truncate block max-w-[140px] sm:max-w-full" title={file.name}>
                          {file.name}
                        </span>
                      </div>
                      <span className="text-[9px] text-slate-400 font-mono block mt-0.5">
                        Synced: {formatDate(file.modifiedTime || file.createdTime)}
                      </span>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => handleRestoreBackup(file)}
                        disabled={syncing}
                        className="text-blue-600 hover:text-blue-800 hover:bg-blue-50 p-1.5 rounded transition cursor-pointer"
                        title="Restore portfolio from this backup"
                      >
                        <CloudDownload size={13} />
                      </button>
                      <button
                        onClick={() => handleDeleteBackup(file)}
                        disabled={loading}
                        className="text-slate-400 hover:text-red-600 hover:bg-red-50 p-1.5 rounded transition cursor-pointer"
                        title="Delete backup"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Messages */}
      {error && (
        <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-amber-800 text-xs flex gap-2 items-start leading-normal">
          <AlertTriangle size={15} className="mt-0.5 shrink-0 text-amber-600" />
          <span>{error}</span>
        </div>
      )}

      {successMessage && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-700 text-xs flex gap-2 items-start leading-normal">
          <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-emerald-600" />
          <span>{successMessage}</span>
        </div>
      )}
    </div>
  );
}
