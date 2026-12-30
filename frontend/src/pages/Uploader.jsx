import { useState, useRef } from "react";
import { useNavigate } from "react-router";
import { useDocumentUpload } from "../hooks/useDocumentUpload";
import {
  UploadCloud,
  File as FileIcon,
  Loader2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export default function Uploader() {
  const navigate = useNavigate();
  const [selectedFile, setSelectedFile] = useState(null);

  // We use a ref so we can clear the hidden input if the user removes the file
  const fileInputRef = useRef(null);

  const uploadMutation = useDocumentUpload({
    onSuccess: (res) => {
      toast.success("Upload Complete", {
        description: `${res.document.name} has been securely saved.`,
      });
      setSelectedFile(null);
      navigate("/documents");
    },
    onError: (error) => {
      toast.error("Upload Failed", {
        description: error.message,
      });
    },
  });

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
    }
  };

  const removeFile = () => {
    setSelectedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = ""; // Reset the actual input
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (selectedFile) {
      uploadMutation.mutate(selectedFile);
    }
  };

  return (
    // Outer wrapper centers the card on the screen with a subtle background
    <div className="min-h-[calc(100vh-5rem)] flex items-center justify-center p-4 bg-background font-sans">
      {/* Main Card Container */}
      <div className="min-w-0 w-full max-w-md bg-card rounded-2xl shadow-sm border border-border overflow-hidden">
        {/* Header Section */}
        <div className="p-6 border-b border-border">
          <h2 className="text-xl font-semibold text-foreground">
            Upload Document
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Securely add a file to your organization's workspace.
          </p>
        </div>

        {/* Body Section */}
        <div className="p-6">
          <form onSubmit={handleSubmit} className="flex flex-col gap-6">
            {!selectedFile ? (
              <label
                htmlFor="file-upload"
                className="relative flex flex-col items-center justify-center w-full h-48 border-2 border-dashed border-input rounded-xl bg-muted focus-within:ring-2 focus-within:ring-primary hover:bg-accent hover:border-primary transition-colors cursor-pointer group"
              >
                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                  <div className="p-3 bg-card rounded-full shadow-sm mb-3 motion-safe:group-hover:scale-105 transition-transform">
                    <UploadCloud className="w-6 h-6 text-primary" />
                  </div>
                  <p className="mb-1 text-sm text-muted-foreground font-medium">
                    <span className="text-primary font-semibold">
                      Choose a file
                    </span>
                  </p>
                  <p className="text-center text-xs text-muted-foreground">
                    PDF, DOC, DOCX, PNG or JPG · Up to 10 MB
                  </p>
                </div>

                {/* The actual input is hidden! */}
                <input
                  id="file-upload"
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  disabled={uploadMutation.isPending}
                  accept=".pdf,.doc,.docx,.png,.jpg"
                  className="sr-only"
                />
              </label>
            ) : (
              /* Selected File State */
              <div className="flex items-center justify-between p-4 bg-accent border border-border rounded-xl">
                <div className="flex items-center space-x-3 overflow-hidden">
                  <div className="p-2 bg-accent rounded-lg shrink-0">
                    <FileIcon className="w-6 h-6 text-primary" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">
                      {selectedFile.name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                    </p>
                  </div>
                </div>

                {/* Remove File Button */}
                {!uploadMutation.isPending && (
                  <button
                    type="button"
                    aria-label="Remove selected file"
                    onClick={removeFile}
                    className="p-1.5 text-muted-foreground hover:text-red-500 hover:bg-red-50 rounded-md transition-colors shrink-0"
                  >
                    <X className="w-5 h-5" />
                  </button>
                )}
              </div>
            )}

            {/* Submit Button */}
            <Button
              type="submit"
              disabled={!selectedFile || uploadMutation.isPending}
              className="h-11 w-full"
            >
              {uploadMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Uploading to secure vault...
                </>
              ) : (
                "Upload File"
              )}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
