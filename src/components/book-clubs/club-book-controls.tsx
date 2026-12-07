"use client";

import { Delete02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useActionState, useEffect, useState } from "react";
import {
  addClubBookAction,
  deleteClubBookAction,
  planPollWinnerAction,
} from "@/app/(signed-in)/book-clubs/actions";
import {
  type BookDraft,
  BookSearchInput,
} from "@/components/polls/book-search-input";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/field";
import { DialogClose, ModalDialog } from "@/components/ui/modal-dialog";

const emptyBook = (): BookDraft => ({
  id: "club-book",
  title: "",
  author: null,
  openLibraryKey: null,
  coverId: null,
});

function AddBookForm({
  clubId,
  onDone,
}: {
  clubId: string;
  onDone: () => void;
}) {
  const [state, action, pending] = useActionState(addClubBookAction, {});
  const [book, setBook] = useState(emptyBook);
  useEffect(() => {
    if (state.success) onDone();
  }, [state.success, onDone]);

  return (
    <form action={action} className="mt-5 flex flex-col gap-4">
      <input type="hidden" name="clubId" value={clubId} />
      <input type="hidden" name="title" value={book.title} />
      <input type="hidden" name="author" value={book.author ?? ""} />
      <input
        type="hidden"
        name="openLibraryKey"
        value={book.openLibraryKey ?? ""}
      />
      <input type="hidden" name="coverId" value={book.coverId ?? ""} />
      <BookSearchInput book={book} label="Book" onChange={setBook} />
      <FormError>{state.error}</FormError>
      <div className="flex justify-end gap-2">
        <DialogClose render={<Button variant="ghost" disabled={pending} />}>
          Cancel
        </DialogClose>
        <Button type="submit" disabled={pending || !book.title.trim()}>
          {pending ? "Adding…" : "Add to the club"}
        </Button>
      </div>
    </form>
  );
}

// Owner: add a book to the club's list without running a poll. Each book
// gets its own meeting to plan.
export function AddClubBookButton({ clubId }: { clubId: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        Add a book
      </Button>
      <ModalDialog
        title="Add a book to the club"
        description="Skip the poll and add a book to plan a meeting around. It’s added to each member’s shelf as Reading."
        open={open}
        onOpenChange={setOpen}
      >
        <AddBookForm clubId={clubId} onDone={() => setOpen(false)} />
      </ModalDialog>
    </>
  );
}

// Owner: put the latest poll winner on the list and open its meeting.
export function PlanPollWinnerButton({ clubId }: { clubId: string }) {
  const [state, action, pending] = useActionState(planPollWinnerAction, {});
  return (
    <form action={action} className="flex flex-col items-end gap-1">
      <input type="hidden" name="clubId" value={clubId} />
      <Button type="submit" variant="outline" size="sm" disabled={pending}>
        {pending ? "Adding…" : "Plan a meeting"}
      </Button>
      <FormError>{state.error}</FormError>
    </form>
  );
}

function DeleteForm({
  clubId,
  meetingId,
  onDone,
}: {
  clubId: string;
  meetingId: string;
  onDone: () => void;
}) {
  const [state, action, pending] = useActionState(deleteClubBookAction, {});
  useEffect(() => {
    if (state.success) onDone();
  }, [state.success, onDone]);
  return (
    <form action={action} className="mt-5 flex flex-col gap-4">
      <input type="hidden" name="clubId" value={clubId} />
      <input type="hidden" name="meetingId" value={meetingId} />
      <FormError>{state.error}</FormError>
      <div className="flex justify-end gap-2">
        <DialogClose render={<Button variant="ghost" disabled={pending} />}>
          Cancel
        </DialogClose>
        <Button type="submit" variant="destructive" disabled={pending}>
          {pending ? "Deleting…" : "Delete meeting"}
        </Button>
      </div>
    </form>
  );
}

// Owner: remove a book and the meeting planned around it.
export function DeleteClubBookButton({
  clubId,
  meetingId,
  title,
}: {
  clubId: string;
  meetingId: string;
  title: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      {/* Icon-only and set apart from "Plan" so it isn't hit by mistake;
          it still asks before deleting. */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Delete the meeting for ${title}`}
        title="Delete meeting"
        className="grid size-8 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors outline-none hover:bg-destructive/10 hover:text-destructive focus-visible:ring-2 focus-visible:ring-destructive/40"
      >
        <HugeiconsIcon icon={Delete02Icon} className="size-4" />
      </button>
      <ModalDialog
        title={`Delete the meeting for ${title}?`}
        description="This removes the book from the club, along with its date, questions, RSVPs and bring-list. Members keep it on their shelves."
        open={open}
        onOpenChange={setOpen}
      >
        <DeleteForm
          clubId={clubId}
          meetingId={meetingId}
          onDone={() => setOpen(false)}
        />
      </ModalDialog>
    </>
  );
}
