"use client";

import React from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Priority, Status } from "@/types/ticket";
import { Search, X } from "lucide-react";

interface FiltersBarProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  priorityFilter: Priority | "ALL";
  onPriorityChange: (priority: Priority | "ALL") => void;
  statusFilter: Status | "ALL";
  onStatusChange: (status: Status | "ALL") => void;
}

export const FiltersBar: React.FC<FiltersBarProps> = ({
  searchQuery,
  onSearchChange,
  priorityFilter,
  onPriorityChange,
  statusFilter,
  onStatusChange,
}) => {
  const hasActiveFilters =
    searchQuery || priorityFilter !== "ALL" || statusFilter !== "ALL";

  const clearFilters = () => {
    onSearchChange("");
    onPriorityChange("ALL");
    onStatusChange("ALL");
  };

  return (
    <div className="bg-background border-b border-border px-6 py-4">
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search by title or description..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="pl-10 bg-input border-input"
            />
          </div>
          {hasActiveFilters && (
            <Button
              variant="outline"
              size="sm"
              onClick={clearFilters}
              className="gap-2"
            >
              <X className="w-4 h-4" />
              Clear
            </Button>
          )}
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-foreground">
              Priority:
            </label>
            <Select
              value={priorityFilter}
              onValueChange={(value) =>
                onPriorityChange(value as Priority | "ALL")
              }
            >
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Priorities</SelectItem>
                <SelectItem value="HAUTE">Haute (High)</SelectItem>
                <SelectItem value="MOYENNE">Moyenne (Medium)</SelectItem>
                <SelectItem value="BASSE">Basse (Low)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-foreground">
              Status:
            </label>
            <Select
              value={statusFilter}
              onValueChange={(value) => onStatusChange(value as Status | "ALL")}
            >
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Status</SelectItem>
                <SelectItem value="OPEN">Open</SelectItem>
                <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
                <SelectItem value="CLOSED">Closed</SelectItem>
                <SelectItem value="RESOLVED">Resolved</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>
    </div>
  );
};
