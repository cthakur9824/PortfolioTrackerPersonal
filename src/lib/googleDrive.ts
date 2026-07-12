import { initializeApp } from 'firebase/app';
import { getAuth, signInWithPopup, GoogleAuthProvider, onAuthStateChanged, User } from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);

// Keep token in memory (never localStorage or sessionStorage)
let cachedAccessToken: string | null = null;
let isSigningIn = false;

// Create Provider with Drive scopes
const provider = new GoogleAuthProvider();
provider.addScope('https://www.googleapis.com/auth/drive.file');
provider.addScope('https://www.googleapis.com/auth/drive.readonly');

// Initialize Auth State listener
export const initAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(auth, async (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        if (onAuthSuccess) onAuthSuccess(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        if (onAuthFailure) onAuthFailure();
      }
    } else {
      cachedAccessToken = null;
      if (onAuthFailure) onAuthFailure();
    }
  });
};

// Sign in with Google Popup
export const googleSignIn = async (): Promise<{ user: User; accessToken: string } | null> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Failed to get access token from Google Auth');
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (error: any) {
    console.error('Google Sign-In Error:', error);
    throw error;
  } finally {
    isSigningIn = false;
  }
};

// Log Out
export const logout = async () => {
  await auth.signOut();
  cachedAccessToken = null;
};

// Get current Access Token
export const getAccessToken = (): string | null => {
  return cachedAccessToken;
};

// Check if authenticated
export const isAuthenticated = (): boolean => {
  return auth.currentUser !== null && cachedAccessToken !== null;
};

// Interface for Google Drive File
export interface DriveFile {
  id: string;
  name: string;
  mimeType: string;
  createdTime?: string;
  modifiedTime?: string;
  size?: string;
}

// List portfolio backup files in Google Drive
export const listBackups = async (): Promise<DriveFile[]> => {
  const token = getAccessToken();
  if (!token) throw new Error('Not authenticated with Google');

  // Search for files containing portfolio_backup in their name
  const q = encodeURIComponent("name contains 'portfolio_backup_' and trashed = false");
  const url = `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name,mimeType,createdTime,modifiedTime,size)&orderBy=modifiedTime%20desc`;

  const res = await fetch(url, {
    headers: {
      'Authorization': `Bearer ${token}`
    }
  });

  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error?.message || 'Failed to list files from Google Drive');
  }

  const data = await res.json();
  return data.files || [];
};

// Create a new backup in Google Drive
export const createBackup = async (holdingsData: any[]): Promise<DriveFile> => {
  const token = getAccessToken();
  if (!token) throw new Error('Not authenticated with Google');

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const filename = `portfolio_backup_${timestamp}.json`;

  const metadata = {
    name: filename,
    mimeType: 'application/json',
    description: 'Personal Portfolio Intelligence backup log'
  };

  const fileContent = JSON.stringify(holdingsData, null, 2);
  const boundary = '314159265358979323846';
  const delimiter = `\r\n--${boundary}\r\n`;
  const closeDelimiter = `\r\n--${boundary}--`;

  const body = 
    delimiter +
    'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
    JSON.stringify(metadata) +
    delimiter +
    'Content-Type: application/json\r\n\r\n' +
    fileContent +
    closeDelimiter;

  const res = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': `multipart/related; boundary=${boundary}`
    },
    body
  });

  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error?.message || 'Failed to create backup in Google Drive');
  }

  return await res.json();
};

// Restore/Download a backup file's content
export const downloadBackupContent = async (fileId: string): Promise<any[]> => {
  const token = getAccessToken();
  if (!token) throw new Error('Not authenticated with Google');

  const res = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`, {
    headers: {
      'Authorization': `Bearer ${token}`
    }
  });

  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error?.message || 'Failed to download backup content from Google Drive');
  }

  return await res.json();
};

// Delete a backup file
export const deleteBackupFile = async (fileId: string): Promise<void> => {
  const token = getAccessToken();
  if (!token) throw new Error('Not authenticated with Google');

  const res = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}`, {
    method: 'DELETE',
    headers: {
      'Authorization': `Bearer ${token}`
    }
  });

  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error?.message || 'Failed to delete backup file from Google Drive');
  }
};
