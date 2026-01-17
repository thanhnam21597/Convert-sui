# File Persistence & Convert Button Implementation

## Overview
Added functionality to persist uploaded files across page reloads and allow users to convert files from the upload history.

## Features Implemented

### 1. **File Persistence on Page Reload**
- Upload history is automatically saved to localStorage with mode-specific keys:
  - `uploadHistory_pdf` - for PDF uploads
  - `uploadHistory_word` - for Word document uploads
- When the page reloads, the history is automatically loaded from localStorage
- Each uploaded file includes:
  - File name, size, upload timestamp
  - Walrus storage CID and URL (if uploaded)
  - On-chain transaction details (if stored on-chain)

### 2. **Convert Button in Upload History**
- Each file in the upload history now has a "Convert" button
- Clicking "Convert" triggers the conversion flow
- The button shows "Converting..." state while processing
- Passes the file data to the parent Convert.tsx component via the `onUpload` callback

### 3. **Code Changes**

#### UploadBox.tsx
Added:
```typescript
// Track which file is currently being converted
const [convertingFileId, setConvertingFileId] = useState<string | null>(null);

// Handle file conversion
const handleConvertFile = async (file: UploadedFile) => {
  try {
    setConvertingFileId(file.id);
    
    // Prepare file object with Walrus URL if available
    let fileToConvert: any = file;
    if (file.walrusUrl) {
      fileToConvert.walrus = {
        url: file.walrusUrl,
        cid: file.walrusCid,
      };
    }
    
    // Trigger conversion via parent component callback
    if (onUpload) {
      await onUpload(fileToConvert);
    }
    
    setConvertingFileId(null);
    setModalMessage("File conversion triggered successfully!");
    setShowModal(true);
  } catch (e: any) {
    setConvertingFileId(null);
    setModalMessage(`Conversion failed: ${e?.message || "Unknown error"}`);
    setShowModal(true);
  }
};
```

**Convert Button UI:**
```typescript
<button
  onClick={() => handleConvertFile(file)}
  disabled={convertingFileId === file.id}
  style={{
    padding: "6px 12px",
    backgroundColor: convertingFileId === file.id ? "#ccc" : "var(--pink, #e11d48)",
    color: "white",
    border: "none",
    borderRadius: "6px",
    fontSize: "12px",
    fontWeight: 600,
    cursor: convertingFileId === file.id ? "not-allowed" : "pointer",
  }}
>
  {convertingFileId === file.id ? "Converting..." : "Convert"}
</button>
```

## How It Works

### Persistence Flow
1. User uploads files → Files saved to localStorage with mode-specific key
2. Files displayed in "Upload History" section
3. User reloads page → History automatically loaded from localStorage
4. Files remain visible with all metadata (size, upload time, Walrus URL, on-chain status)

### Conversion Flow
1. User clicks "Convert" button on a file in history
2. Component calls `handleConvertFile()` which:
   - Sets file as "converting" (button shows loading state)
   - Prepares file object with Walrus URL if available
   - Calls parent `onUpload` callback with file data
3. Parent Convert.tsx receives file and triggers conversion
4. User sees success/error notification

## Data Structure

Each uploaded file in localStorage contains:
```typescript
interface UploadedFile {
  id: string;                          // Unique identifier
  name: string;                        // Original filename
  size: number;                        // File size in bytes
  uploadedAt: string;                  // Upload timestamp
  type: string;                        // File type (pdf/word)
  walrusCid?: string;                  // Walrus content ID
  walrusUrl?: string;                  // Walrus file URL
  onChainTxDigest?: string;           // On-chain transaction digest
  onChainStatus?: "pending" | "confirmed" | "failed";
}
```

## Usage Example

After implementing these changes:

1. **First visit:**
   - User uploads 3 PDF files
   - Files appear in "Upload History (3)"

2. **Page reload:**
   - All 3 files still appear (loaded from localStorage)
   - No re-upload needed

3. **Converting a file:**
   - User clicks "Convert" on any file
   - File is passed to conversion handler
   - Walrus URL is automatically included if available
   - User can download converted file

## Browser Compatibility
- Requires localStorage support (available in all modern browsers)
- Works with IndexedDB as fallback if needed

## Files Modified
- `suipdf-frontend/src/Components/UploadBox.tsx`
  - Added `convertingFileId` state
  - Added `handleConvertFile()` function
  - Updated file history UI with Convert button

## Testing

### Manual Testing Steps
1. Start dev server: `npm run dev`
2. Start mock Walrus: `node mock-walrus-server.js`
3. Upload 3-5 files
4. Refresh page (F5) - files should still be there
5. Click "Convert" on any file
6. Verify conversion flow works

### Expected Results
- ✅ Files persist on page reload
- ✅ Convert button appears and is clickable
- ✅ Convert button shows loading state
- ✅ Success message appears after conversion
- ✅ Walrus URLs are included in conversion request
