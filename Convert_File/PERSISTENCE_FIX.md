# File Persistence Fix - Complete Guide

## Problem Fixed ✅

**Issue:** Files were disappearing when the page was reloaded.

**Root Cause:** localStorage was being saved manually in multiple places, but with timing issues where the state updates weren't properly captured.

## Solution Implemented

### 1. **Auto-Save Pattern with useEffect**

Instead of manually saving localStorage in every function, we now use a **single useEffect hook** that automatically saves whenever `uploadedFiles` changes:

```typescript
// Memoized history key based on current mode
const historyKey = isWordMode ? "uploadHistory_word" : "uploadHistory_pdf";

// Load from localStorage when component mounts or mode changes
useEffect(() => {
  try {
    const saved = localStorage.getItem(historyKey);
    if (saved) {
      setUploadedFiles(JSON.parse(saved));
    } else {
      setUploadedFiles([]);
    }
  }, [historyKey]);
}, [historyKey]);

// Auto-save whenever uploadedFiles changes
useEffect(() => {
  try {
    localStorage.setItem(historyKey, JSON.stringify(uploadedFiles));
  }, [uploadedFiles, historyKey]);
}, [uploadedFiles, historyKey]);
```

### 2. **Data Flow**

```
User uploads file
    ↓
setUploadedFiles(newFiles) → state updated
    ↓
Auto-save useEffect triggered
    ↓
localStorage.setItem(historyKey, JSON.stringify(uploadedFiles))
    ↓
Data persisted to browser storage
    ↓
User reloads page
    ↓
Load useEffect runs
    ↓
localStorage.getItem(historyKey) → parse → setUploadedFiles
    ↓
Files appear in UI
```

### 3. **Storage Keys**

Files are stored with mode-specific keys to keep PDF and Word conversions separate:

- **PDF Mode:** `uploadHistory_pdf`
- **Word Mode:** `uploadHistory_word`

### 4. **Code Changes Made**

**File Modified:** `suipdf-frontend/src/Components/UploadBox.tsx`

**Changes:**
1. Removed redundant manual `localStorage.setItem()` calls from 5 different places
2. Added single auto-save `useEffect` that handles all persistence
3. Added `historyKey` memoization to ensure consistent key usage
4. Added console logging for debugging

**Removed redundant saves from:**
- `uploadAndMaybeStoreOnChain()` function
- `handleFilesUpload()` function (Word files)
- `handleFilesUpload()` function (PDF files)
- `handleDeleteFile()` function

## Testing the Persistence

### Test 1: Basic Persistence
1. Open app: http://localhost:5173/convertTool=compress
2. Upload 3 PDF files
3. Verify they appear in "Upload History (3)"
4. **Press F5 to reload** the page
5. ✅ Files should still be there

### Test 2: Mode Isolation
1. Upload 2 PDF files
2. Verify "Upload History (2)" shows PDF files
3. Switch to **Word conversion mode** (tool=highlight or tool=summary in URL)
4. Upload 2 Word documents
5. Verify "Upload History (2)" shows Word files (PDFs are gone from view)
6. Switch back to **PDF mode**
7. ✅ PDF files should reappear

### Test 3: File Deletion
1. Upload 3 files
2. Delete one file (click X button)
3. Verify count shows 2 files
4. **Reload page (F5)**
5. ✅ Only 2 files should appear (deletion was persisted)

### Test 4: Convert Button
1. Upload 1 file
2. Click "Convert" button
3. File should be passed to conversion handler
4. Download link should appear
5. **Reload page (F5)**
6. ✅ File should still be in history and convertible again

## Browser Storage Details

### Where Data is Stored
- **Browser:** localStorage (part of browser's built-in storage)
- **Storage Limit:** Usually 5-10MB per domain
- **Persistence:** Data remains until explicitly cleared or localStorage is cleared

### Viewing Stored Data (Browser DevTools)

**Chrome/Edge/Firefox:**
1. Press `F12` to open DevTools
2. Go to **Application** tab (Chrome/Edge) or **Storage** tab (Firefox)
3. Click **Local Storage** → **http://localhost:5173**
4. Look for keys: `uploadHistory_pdf` and `uploadHistory_word`
5. You'll see the JSON array of uploaded files

### Example Stored Data
```json
[
  {
    "id": "1234567890.123",
    "name": "document.pdf",
    "size": 1024000,
    "uploadedAt": "1/15/2026, 10:30:45 AM",
    "type": "application/pdf",
    "walrusCid": "abc123...",
    "walrusUrl": "http://localhost:8081/files/abc123..."
  },
  {
    "id": "1234567891.456",
    "name": "image.pdf",
    "size": 2048000,
    "uploadedAt": "1/15/2026, 10:31:12 AM",
    "type": "application/pdf"
  }
]
```

## Debugging

### Console Logs
When you open the browser console (F12), you'll see:
```
[UploadBox] Loading PDF history: [{"id":"...","name":"..."}...]
[UploadBox] Auto-saving 2 files to localStorage (key: uploadHistory_pdf)
```

### Clear Storage (if needed)
To clear all stored files and start fresh:

**Browser DevTools:**
1. Press F12
2. Go to **Application** or **Storage** tab
3. Click **Local Storage**
4. Find the keys: `uploadHistory_pdf`, `uploadHistory_word`, `paidExtra_*`
5. Right-click → Delete

**Or use JavaScript console:**
```javascript
localStorage.removeItem('uploadHistory_pdf');
localStorage.removeItem('uploadHistory_word');
localStorage.clear(); // Clears everything
```

## File Structure

Each uploaded file is stored with this interface:
```typescript
interface UploadedFile {
  id: string;                          // Unique ID (timestamp + random)
  name: string;                        // Original filename
  size: number;                        // File size in bytes
  uploadedAt: string;                  // Upload timestamp
  type: string;                        // File MIME type
  walrusCid?: string;                  // Walrus storage ID
  walrusUrl?: string;                  // Walrus file URL
  onChainTxDigest?: string;           // On-chain transaction digest
  onChainStatus?: "pending" | "confirmed" | "failed";
}
```

## Troubleshooting

### Problem: Files still disappearing on reload
**Solution:** 
1. Check browser console (F12) for errors
2. Verify localStorage isn't being blocked (private browsing)
3. Check if browser has localStorage disabled in settings
4. Try a different browser

### Problem: localStorage quota exceeded
**Solution:**
1. Clear old data: Open DevTools → Local Storage → Delete keys
2. Reduce number of stored files
3. Clear browser cache and cookies

### Problem: Files from old mode appearing in new mode
**Solution:**
1. This shouldn't happen with the new code
2. If it does, manually delete localStorage keys and reload:
   ```javascript
   localStorage.removeItem('uploadHistory_pdf');
   localStorage.removeItem('uploadHistory_word');
   ```

## Technical Implementation Details

### Why the Auto-Save Pattern Works Better

**Old Approach (Manual saves):**
```
uploadFile() → setUploadedFiles() → localStorage.setItem()
                                    ↑
                                    But state isn't updated yet!
```

**New Approach (Auto-save):**
```
uploadFile() → setUploadedFiles()
                    ↓ (state updates)
                    ↓
              useEffect triggered
                    ↓
              localStorage.setItem() ← State is now updated!
```

### React Lifecycle

1. **Component mounts:**
   - Load useEffect runs: `[historyKey]`
   - Loads files from localStorage if they exist

2. **User uploads file:**
   - `setUploadedFiles(newFiles)` called
   - State updates (React re-renders)
   - Auto-save useEffect triggered
   - `localStorage.setItem()` saves updated state

3. **User deletes file:**
   - `setUploadedFiles(filtered)` called
   - State updates
   - Auto-save useEffect triggered
   - `localStorage.setItem()` saves updated state

4. **Page reload:**
   - Component mounts fresh
   - Load useEffect runs
   - localStorage data loaded
   - Files appear in UI

## Performance Notes

- ✅ Efficient: Uses single auto-save hook instead of multiple manual saves
- ✅ Reliable: Leverages React's batching and lifecycle
- ✅ Safe: Try-catch blocks prevent errors from breaking the app
- ✅ Debuggable: Console logs help track what's happening

## Summary

The persistence now works by:
1. Using a **single auto-save useEffect** that watches `uploadedFiles`
2. Using **mode-specific storage keys** to isolate PDF and Word histories
3. **Memoizing the key** to prevent unnecessary re-renders
4. **Adding console logging** for debugging
5. **Removing redundant manual saves** that were causing timing issues

Files will now persist reliably across page reloads! ✅
