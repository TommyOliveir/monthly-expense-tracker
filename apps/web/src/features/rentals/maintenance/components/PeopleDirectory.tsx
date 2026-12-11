"use client";

import { useState } from "react";
import {
  EllipsisVerticalIcon,
  PencilIcon,
  PhoneIcon,
  PlusIcon,
  Trash2Icon,
} from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/shared/components/ui/alert-dialog";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/components/ui/dropdown-menu";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { RetryAlert } from "@/shared/components/RetryAlert";
import { getErrorMessage } from "@/shared/lib/getErrorMessage";
import type { IMaintenancePerson } from "../types/maintenance";
import { useDeleteMaintenancePerson } from "../hooks/useDeleteMaintenancePerson";
import { useMaintenancePeople } from "../hooks/useMaintenancePeople";
import { useUpdateMaintenancePerson } from "../hooks/useUpdateMaintenancePerson";
import { TRADE_LABELS } from "../utils/maintenanceLabels";
import { PersonFormDialog } from "./PersonFormDialog";

interface IPersonDialogState {
  open: boolean;
  // The person being edited; undefined while adding one.
  person?: IMaintenancePerson;
}

function describeOpenWork(count: number) {
  if (count === 0) return null;
  return count === 1 ? "1 open job" : `${count} open jobs`;
}

/** The plumbers, electricians and handymen the owner calls. */
export const PeopleDirectory = () => {
  const { people, isPeopleLoading, peopleError, refetchPeople } =
    useMaintenancePeople();
  const { updatePerson } = useUpdateMaintenancePerson();
  const { deletePerson, isDeletingPerson } = useDeleteMaintenancePerson();
  const [personDialog, setPersonDialog] = useState<IPersonDialogState>({
    open: false,
  });
  const [pendingDelete, setPendingDelete] = useState<IMaintenancePerson | null>(
    null,
  );

  const handleToggleActive = (person: IMaintenancePerson) => {
    updatePerson(
      { id: person.id, payload: { isActive: !person.isActive } },
      {
        onSuccess: (saved) =>
          toast.success(
            saved.isActive
              ? `${saved.name} is active again`
              : `${saved.name} is marked inactive`,
          ),
        onError: (error) =>
          toast.error("Couldn't update the contact.", {
            description: getErrorMessage(error),
          }),
      },
    );
  };

  const handleConfirmDelete = () => {
    if (!pendingDelete) return;
    deletePerson(pendingDelete.id, {
      onSuccess: () => {
        toast.success(`${pendingDelete.name} deleted`);
        setPendingDelete(null);
      },
      onError: (error) =>
        toast.error("Couldn't delete the contact.", {
          description: getErrorMessage(error),
        }),
    });
  };

  const renderPeople = () => {
    if (isPeopleLoading) return <Skeleton className="h-32 rounded-xl" />;
    if (peopleError && people.length === 0) {
      return (
        <RetryAlert
          variant="destructive"
          title="Couldn't load your repair contacts"
          description={getErrorMessage(peopleError)}
          onRetry={() => refetchPeople()}
        />
      );
    }
    if (people.length === 0) {
      return (
        <p className="text-sm text-muted-foreground">
          No contacts yet. Add the people you call for repairs, then assign them
          to requests.
        </p>
      );
    }
    return (
      <ul className="divide-y rounded-xl border bg-card">
        {people.map((person) => {
          const openWork = describeOpenWork(person.openRequestCount);
          return (
            <li
              key={person.id}
              className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3"
            >
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{person.name}</span>
                  {!person.isActive && (
                    <Badge
                      variant="secondary"
                      className="bg-muted text-muted-foreground"
                    >
                      Inactive
                    </Badge>
                  )}
                </div>
                <span className="text-sm text-muted-foreground">
                  {TRADE_LABELS[person.trade]}
                  {openWork && ` · ${openWork}`}
                </span>
              </div>
              <a
                href={`tel:${person.phone}`}
                className="inline-flex items-center gap-1 text-sm text-brand-foreground underline-offset-4 hover:underline"
              >
                <PhoneIcon aria-hidden className="size-3.5" />
                {person.phone}
              </a>
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      aria-label={`More for ${person.name}`}
                    />
                  }
                >
                  <EllipsisVerticalIcon aria-hidden />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuItem
                    className="h-9"
                    onClick={() => setPersonDialog({ open: true, person })}
                  >
                    <PencilIcon aria-hidden />
                    Edit
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    className="h-9"
                    onClick={() => handleToggleActive(person)}
                  >
                    {person.isActive ? "Mark inactive" : "Mark active"}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    variant="destructive"
                    className="h-9"
                    onClick={() => setPendingDelete(person)}
                  >
                    <Trash2Icon aria-hidden />
                    Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </li>
          );
        })}
      </ul>
    );
  };

  return (
    <section aria-label="Repair contacts" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-xl font-medium">Repair contacts</h2>
        <Button
          variant="outline"
          className="h-10 px-4"
          onClick={() => setPersonDialog({ open: true })}
        >
          <PlusIcon aria-hidden />
          Add contact
        </Button>
      </div>

      {renderPeople()}

      <PersonFormDialog
        open={personDialog.open}
        onClose={() => setPersonDialog({ open: false })}
        person={personDialog.person}
      />

      <AlertDialog
        open={pendingDelete !== null}
        onOpenChange={(nextOpen) => !nextOpen && setPendingDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {pendingDelete?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              Someone who has worked on a request can&apos;t be deleted; mark
              them inactive instead.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeletingPerson}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={handleConfirmDelete}
              disabled={isDeletingPerson}
            >
              {isDeletingPerson ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
};
