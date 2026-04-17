"use client";

import React from "react";
import { X, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  PriorizeResponse,
  ConsensusResponse,
  ConsensusAndSaveResponse,
  PriorizeAndSaveResponse,
} from "@/types/ticket";

type AiResult =
  | PriorizeResponse
  | PriorizeAndSaveResponse
  | ConsensusResponse
  | ConsensusAndSaveResponse
  | null;

interface AiResultPanelProps {
  result: AiResult;
  type?: "prioritize" | "prioritize-and-save" | "consensus";
  onClose: () => void;
}

const getPriorityColor = (priority: string) => {
  switch (priority) {
    case "HAUTE":
      return "bg-red-100 text-red-800 border-red-300";
    case "MOYENNE":
      return "bg-yellow-100 text-yellow-800 border-yellow-300";
    case "BASSE":
      return "bg-green-100 text-green-800 border-green-300";
    default:
      return "bg-gray-100 text-gray-800 border-gray-300";
  }
};

const isConsensusResponse = (
  result: AiResult
): result is ConsensusResponse | ConsensusAndSaveResponse => {
  return result !== null && "hf" in result && "gemini" in result;
};

const getOperationLabel = (type?: AiResultPanelProps["type"]) => {
  switch (type) {
    case "prioritize":
      return "AI prioritize";
    case "prioritize-and-save":
      return "AI prioritize and save";
    case "consensus":
      return "AI consensus";
    default:
      return "AI operation";
  }
};

const getSubtitle = (
  type: AiResultPanelProps["type"],
  isConsensus: boolean
) => {
  if (isConsensus) return "Consensus analysis";
  if (type === "prioritize-and-save") return "Priority updated";
  return "Priority recommendation";
};

export const AiResultPanel: React.FC<AiResultPanelProps> = ({
  result,
  type,
  onClose,
}) => {
  if (!result) return null;

  const isConsensus = isConsensusResponse(result);
  const raw = result as Record<string, unknown>;
  const ticketId =
    typeof raw.ticketId === "string" || typeof raw.ticketId === "number"
      ? String(raw.ticketId)
      : null;
  const oldPriority =
    typeof raw.oldPriority === "string" ? raw.oldPriority : null;
  const newPriority =
    typeof raw.newPriority === "string" ? raw.newPriority : null;
  const scores = Array.isArray(raw.scores)
    ? raw.scores.filter((score) => typeof score === "number")
    : null;
  const ticketTitle =
    typeof (raw.ticket as { title?: unknown } | undefined)?.title === "string"
      ? (raw.ticket as { title: string }).title
      : null;

  return (
    <Card className="bg-gradient-to-br from-blue-50 to-indigo-50 border-blue-200">
      <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-3">
        <div>
          <CardTitle className="text-lg">AI Result</CardTitle>
          <p className="text-sm text-muted-foreground mt-1">
            {getSubtitle(type, isConsensus)}
          </p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={onClose}
          className="h-6 w-6 p-0"
        >
          <X className="w-4 h-4" />
        </Button>
      </CardHeader>

      <CardContent className="space-y-4">
        {typeof raw.message === "string" && raw.message.trim() !== "" && (
          <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
            {raw.message}
          </div>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <p className="text-sm font-medium text-foreground mb-2">
              Recommended Priority:
            </p>
            <div
              className={`inline-block px-3 py-1 rounded-full border font-semibold ${getPriorityColor(
                result.priority
              )}`}
            >
              {result.priority}
            </div>
          </div>
          <div>
            <p className="text-sm font-medium text-foreground mb-2">Ticket</p>
            <p className="text-sm text-muted-foreground">
              {ticketTitle ? ticketTitle : ticketId ? `#${ticketId}` : "-"}
            </p>
          </div>
        </div>

        {(oldPriority || newPriority) && (
          <div className="rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm">
            <span className="text-muted-foreground">Updated:</span>{" "}
            <span className="font-semibold text-foreground">
              {oldPriority ?? "-"}
            </span>{" "}
            →{" "}
            <span className="font-semibold text-foreground">
              {newPriority ?? result.priority}
            </span>
          </div>
        )}

        {scores && scores.length > 0 && (
          <div className="text-xs text-muted-foreground">
            Scores: {scores.map((score) => score.toFixed(2)).join(", ")}
          </div>
        )}

        {isConsensus && (
          <div className="space-y-3">
            <div className="border-t border-blue-200 pt-3">
              <p className="text-sm font-medium text-foreground mb-3">
                Provider Analysis:
              </p>

              <div className="space-y-2">
                <div className="bg-white rounded p-3 border border-blue-100">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        HuggingFace
                      </p>
                      {result.hf.ok ? (
                        <p className="text-xs text-green-600 mt-1">
                          ✓ Priority: {result.hf.priority}
                        </p>
                      ) : (
                        <p className="text-xs text-red-600 mt-1">
                          ✗ Error: {result.hf.error}
                        </p>
                      )}
                    </div>
                    <div
                      className={`px-2 py-1 rounded text-xs font-semibold ${
                        result.hf.ok
                          ? "bg-green-100 text-green-700"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {result.hf.ok ? "OK" : "FAILED"}
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded p-3 border border-blue-100">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        Google Gemini
                      </p>
                      {result.gemini.ok ? (
                        <p className="text-xs text-green-600 mt-1">
                          ✓ Priority: {result.gemini.priority}
                        </p>
                      ) : (
                        <p className="text-xs text-red-600 mt-1">
                          ✗ Error: {result.gemini.error}
                        </p>
                      )}
                    </div>
                    <div
                      className={`px-2 py-1 rounded text-xs font-semibold flex items-center gap-1 ${
                        result.gemini.ok
                          ? "bg-green-100 text-green-700"
                          : "bg-yellow-100 text-yellow-700"
                      }`}
                    >
                      {!result.gemini.ok && (
                        <AlertCircle className="w-3 h-3" />
                      )}
                      {result.gemini.ok ? "OK" : "WARN"}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {type && (
          <div className="text-xs text-muted-foreground border-t border-blue-200 pt-3">
            Operation: {getOperationLabel(type)}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
