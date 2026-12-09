import { STATUS_LABELS } from "../utils/maintenanceLabels";
import {
  BOARD_STATUSES,
  type RequestColumns,
} from "../utils/maintenanceRequests";
import { type IRequestCardActions, RequestCard } from "./RequestCard";

interface IRequestBoardProps extends IRequestCardActions {
  columns: RequestColumns;
}

const EMPTY_COLUMN_TEXT = {
  OPEN: "No new requests.",
  ASSIGNED: "Nobody is waiting to start.",
  IN_PROGRESS: "No work in progress.",
} as const;

/** Open work in three columns: new, assigned, in progress. */
export const RequestBoard = ({ columns, ...actions }: IRequestBoardProps) => {
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      {BOARD_STATUSES.map((status) => {
        const requests = columns[status];
        return (
          <section
            key={status}
            aria-label={STATUS_LABELS[status]}
            className="flex flex-col gap-3 rounded-2xl bg-muted/50 p-3"
          >
            <h3 className="flex items-center justify-between px-1 text-sm font-medium">
              {STATUS_LABELS[status]}
              <span className="text-muted-foreground tabular-nums">
                {requests.length}
              </span>
            </h3>
            {requests.length === 0 ? (
              <p className="px-1 pb-1 text-sm text-muted-foreground">
                {EMPTY_COLUMN_TEXT[status]}
              </p>
            ) : (
              requests.map((request) => (
                <RequestCard
                  key={request.id}
                  request={request}
                  showStatus={false}
                  {...actions}
                />
              ))
            )}
          </section>
        );
      })}
    </div>
  );
};
