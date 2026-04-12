import React from "react";
import { AlertCircle, X } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ErrorBannerProps {
  message: string;
  onDismiss: () => void;
}

export const ErrorBanner: React.FC<ErrorBannerProps> = ({
  message,
  onDismiss,
}) => {
  return (
    <div className="bg-red-50 border-b border-red-200 px-6 py-4 dark:bg-red-950/40 dark:border-red-900">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 dark:text-red-400" />
          <p className="text-sm text-red-700 dark:text-red-200">{message}</p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={onDismiss}
          className="text-red-600 hover:text-red-700 dark:text-red-400"
        >
          <X className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
};
