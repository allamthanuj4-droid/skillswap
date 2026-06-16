import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { initials } from "@/lib/constants";
import { cn } from "@/lib/utils";

interface UserAvatarProps {
  name: string;
  url?: string | null;
  className?: string;
}

export function UserAvatar({ name, url, className }: UserAvatarProps) {
  return (
    <Avatar className={cn("border border-border", className)}>
      {url ? <AvatarImage src={url} alt={name} /> : null}
      <AvatarFallback className="bg-secondary font-display font-semibold text-secondary-foreground">
        {initials(name || "?")}
      </AvatarFallback>
    </Avatar>
  );
}
