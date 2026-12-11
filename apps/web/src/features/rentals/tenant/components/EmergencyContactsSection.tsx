"use client";

import { useState } from "react";
import { PencilIcon, PhoneIcon, PlusIcon, Trash2Icon } from "lucide-react";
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
import { Button } from "@/shared/components/ui/button";
import { getErrorMessage } from "@/shared/lib/getErrorMessage";
import type { IEmergencyContact } from "../types/tenant";
import { useDeleteEmergencyContact } from "../hooks/useDeleteEmergencyContact";
import { EmergencyContactFormDialog } from "./EmergencyContactFormDialog";

interface IEmergencyContactsSectionProps {
  tenantId: string;
  contacts: IEmergencyContact[];
}

interface IContactDialogState {
  open: boolean;
  // The contact being edited; undefined while adding one.
  contact?: IEmergencyContact;
}

export const EmergencyContactsSection = ({
  tenantId,
  contacts,
}: IEmergencyContactsSectionProps) => {
  const { deleteEmergencyContact, isDeletingContact } =
    useDeleteEmergencyContact();
  const [dialog, setDialog] = useState<IContactDialogState>({ open: false });
  const [contactToDelete, setContactToDelete] =
    useState<IEmergencyContact | null>(null);

  const handleConfirmDelete = () => {
    if (!contactToDelete) return;
    deleteEmergencyContact(
      { id: contactToDelete.id, tenantId },
      {
        onSuccess: () => {
          toast.success(`Removed ${contactToDelete.name}`);
          setContactToDelete(null);
        },
        onError: (error) =>
          toast.error("Couldn't remove the contact.", {
            description: getErrorMessage(error),
          }),
      },
    );
  };

  return (
    <section aria-label="Emergency contacts" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-xl font-medium">Emergency contacts</h2>
        <Button
          variant="outline"
          className="h-10 px-4"
          onClick={() => setDialog({ open: true })}
        >
          <PlusIcon aria-hidden />
          Add contact
        </Button>
      </div>

      {contacts.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No emergency contacts yet.
        </p>
      ) : (
        <ul className="divide-y rounded-xl border bg-card">
          {contacts.map((contact) => (
            <li
              key={contact.id}
              className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3"
            >
              <div className="flex min-w-0 grow basis-full flex-col sm:basis-0">
                <span className="font-medium">{contact.name}</span>
                <span className="text-sm text-muted-foreground">
                  {contact.relationship}
                </span>
              </div>
              <a
                href={`tel:${contact.phone}`}
                className="flex items-center gap-1.5 text-sm font-medium text-brand-foreground underline-offset-4 hover:underline"
              >
                <PhoneIcon aria-hidden className="size-3.5" />
                {contact.phone}
              </a>
              <div className="ml-auto flex gap-1">
                <Button
                  size="icon-sm"
                  variant="ghost"
                  aria-label={`Edit ${contact.name}`}
                  onClick={() => setDialog({ open: true, contact })}
                >
                  <PencilIcon aria-hidden />
                </Button>
                <Button
                  size="icon-sm"
                  variant="ghost"
                  aria-label={`Remove ${contact.name}`}
                  onClick={() => setContactToDelete(contact)}
                >
                  <Trash2Icon aria-hidden />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <EmergencyContactFormDialog
        open={dialog.open}
        onClose={() => setDialog({ open: false })}
        tenantId={tenantId}
        contact={dialog.contact}
      />

      <AlertDialog
        open={contactToDelete !== null}
        onOpenChange={(nextOpen) => !nextOpen && setContactToDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove {contactToDelete?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              They&apos;re removed from this tenant&apos;s emergency contacts.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeletingContact}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={handleConfirmDelete}
              disabled={isDeletingContact}
            >
              {isDeletingContact ? "Removing…" : "Remove"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
};
