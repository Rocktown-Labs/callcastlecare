import { cn } from "@callcastlecare/ui/lib/utils";

export const BookingErrorText = ({
  className,
  message,
  reveal = true,
}: {
  className?: string;
  message: string;
  reveal?: boolean;
}) =>
  message ? (
    <p
      className={cn("outline-none", className)}
      data-booking-error={reveal ? "" : undefined}
      role="alert"
      tabIndex={reveal ? -1 : undefined}
    >
      {message}
    </p>
  ) : null;
