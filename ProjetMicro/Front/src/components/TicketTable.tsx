"use client";

import React from "react";
import { Ticket } from "@/types/ticket";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  MoreHorizontal,
  Edit,
  Trash2,
  Sparkles,
  Users,
  AlertCircle,
} from "lucide-react";
import { Spinner } from "@/components/ui/spinner";

interface TicketTableProps {
  tickets: Ticket[];
  isLoading?: boolean;
  onEdit: (ticket: Ticket) => void;
  onDelete: (id: string) => void;
  onPrioritize: (id: string) => Promise<void>;
  onPrioritizeAndSave: (id: string) => Promise<void>;
  onConsensusAndSave: (id: string) => Promise<void>;
  onAssignTeam?: (ticket: Ticket) => void;
  loadingActions?: Record<string, boolean>;
}

const getPriorityBadge = (priority: string) => {
  const colors: Record<string, string> = {
    HAUTE: "bg-red-100 text-red-800 border-red-300",
    MOYENNE: "bg-yellow-100 text-yellow-800 border-yellow-300",
    BASSE: "bg-green-100 text-green-800 border-green-300",
  };
  return colors[priority] || "bg-gray-100 text-gray-800 border-gray-300";
};

const getStatusBadge = (status: string) => {
  const colors: Record<string, string> = {
    OPEN: "bg-blue-100 text-blue-800 border-blue-300",
    IN_PROGRESS: "bg-purple-100 text-purple-800 border-purple-300",
    CLOSED: "bg-gray-100 text-gray-800 border-gray-300",
    RESOLVED: "bg-green-100 text-green-800 border-green-300",
  };
  return colors[status] || "bg-gray-100 text-gray-800 border-gray-300";
};

const formatDate = (dateString: string) => {
  try {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return dateString;
  }
};

export const TicketTable: React.FC<TicketTableProps> = ({
  tickets,
  isLoading = false,
  onEdit,
  onDelete,
  onPrioritize,
  onPrioritizeAndSave,
  onConsensusAndSave,
  onAssignTeam,
  loadingActions = {},
}) => {
  const [deleteTarget, setDeleteTarget] = React.useState<{
    id: string;
    title: string;
  } | null>(null);

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    onDelete(deleteTarget.id);
    setDeleteTarget(null);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Spinner />
      </div>
    );
  }

  if (tickets.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <AlertCircle className="w-12 h-12 text-muted-foreground mb-4" />
        <p className="text-lg font-medium text-foreground">No tickets found</p>
        <p className="text-sm text-muted-foreground mt-1">
          Create a new ticket to get started
        </p>
      </div>
    );
  }

  return (
    <div className="border border-border rounded-lg overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/50">
            <TableHead className="w-20">ID</TableHead>
            <TableHead className="w-40">Title</TableHead>
            <TableHead className="w-32">Priority</TableHead>
            <TableHead className="w-32">Status</TableHead>
            <TableHead className="w-28">Assignee</TableHead>
            <TableHead className="w-24">Team</TableHead>
            <TableHead className="w-24">Created</TableHead>
            <TableHead className="w-12 text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {tickets.map((ticket) => {
            const ticketId = String(ticket.id);

            return (
            <TableRow
              key={ticketId}
              className="hover:bg-muted/50 transition-colors"
            >
              <TableCell className="font-mono text-sm text-muted-foreground">
                {ticketId.length <= 12 ? ticketId : `${ticketId.slice(0, 10)}…`}
              </TableCell>
              <TableCell className="font-medium truncate max-w-xs">
                {ticket.title}
              </TableCell>
              <TableCell>
                <span
                  className={`inline-block px-2 py-1 rounded text-xs font-semibold border ${getPriorityBadge(
                    ticket.priority
                  )}`}
                >
                  {ticket.priority}
                </span>
              </TableCell>
              <TableCell>
                <span
                  className={`inline-block px-2 py-1 rounded text-xs font-semibold border ${getStatusBadge(
                    ticket.status
                  )}`}
                >
                  {ticket.status.replace(/_/g, " ")}
                </span>
              </TableCell>
              <TableCell className="text-sm">
                {(ticket.assignedUserName || ticket.assignee) ? (
                  <div className="flex items-center gap-1">
                    <Users className="w-3 h-3 text-muted-foreground" />
                    <span>{ticket.assignedUserName || ticket.assignee}</span>
                  </div>
                ) : (
                  <span className="text-muted-foreground text-xs">Unassigned</span>
                )}
              </TableCell>
              <TableCell className="text-sm">
                {ticket.teamId ? (
                  <span className="inline-block px-2 py-1 rounded text-xs font-semibold border bg-indigo-100 text-indigo-800 border-indigo-300">
                    {ticket.teamId}
                  </span>
                ) : (
                  <span className="text-muted-foreground text-xs">--</span>
                )}
              </TableCell>
              <TableCell className="text-sm text-muted-foreground">
                {formatDate(ticket.createdAt)}
              </TableCell>
              <TableCell className="text-right">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                      <MoreHorizontal className="h-4 w-4" />
                      <span className="sr-only">Open menu</span>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem
                      onClick={() => onEdit(ticket)}
                      className="gap-2"
                    >
                      <Edit className="w-4 h-4" />
                      Edit
                    </DropdownMenuItem>

                    {onAssignTeam && (
                      <DropdownMenuItem
                        onClick={() => onAssignTeam(ticket)}
                        className="gap-2"
                      >
                        <Users className="w-4 h-4" />
                        Assign Team
                      </DropdownMenuItem>
                    )}

                    <DropdownMenuSeparator />

                    <DropdownMenuItem
                      onClick={() => onPrioritize(ticketId)}
                      disabled={loadingActions[`prioritize-${ticketId}`]}
                      className="gap-2"
                    >
                      {loadingActions[`prioritize-${ticketId}`] && (
                        <Spinner className="w-4 h-4" />
                      )}
                      {!loadingActions[`prioritize-${ticketId}`] && (
                        <Sparkles className="w-4 h-4" />
                      )}
                      AI Prioritize
                    </DropdownMenuItem>

                    <DropdownMenuItem
                      onClick={() => onPrioritizeAndSave(ticketId)}
                      disabled={loadingActions[`prioritize-save-${ticketId}`]}
                      className="gap-2"
                    >
                      {loadingActions[`prioritize-save-${ticketId}`] && (
                        <Spinner className="w-4 h-4" />
                      )}
                      {!loadingActions[`prioritize-save-${ticketId}`] && (
                        <Sparkles className="w-4 h-4" />
                      )}
                      AI Prioritize & Save
                    </DropdownMenuItem>

                    <DropdownMenuItem
                      onClick={() => onConsensusAndSave(ticketId)}
                      disabled={loadingActions[`consensus-save-${ticketId}`]}
                      className="gap-2"
                    >
                      {loadingActions[`consensus-save-${ticketId}`] && (
                        <Spinner className="w-4 h-4" />
                      )}
                      {!loadingActions[`consensus-save-${ticketId}`] && (
                        <Sparkles className="w-4 h-4" />
                      )}
                      AI Consensus & Save
                    </DropdownMenuItem>

                    <DropdownMenuSeparator />

                    <DropdownMenuItem
                      onClick={() =>
                        setDeleteTarget({ id: ticketId, title: ticket.title })
                      }
                      disabled={loadingActions[`delete-${ticketId}`]}
                      className="gap-2 text-red-600 hover:text-red-700"
                    >
                      {loadingActions[`delete-${ticketId}`] && (
                        <Spinner className="w-4 h-4" />
                      )}
                      {!loadingActions[`delete-${ticketId}`] && (
                        <Trash2 className="w-4 h-4" />
                      )}
                      Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
          );
          })}
        </TableBody>
      </Table>

      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete ticket</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. The ticket
              {deleteTarget?.title ? ` "${deleteTarget.title}"` : ""} will be
              permanently removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 text-white hover:bg-red-700"
              onClick={handleConfirmDelete}
              disabled={
                !!deleteTarget &&
                loadingActions[`delete-${deleteTarget.id}`]
              }
            >
              {deleteTarget && loadingActions[`delete-${deleteTarget.id}`]
                ? "Deleting..."
                : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
