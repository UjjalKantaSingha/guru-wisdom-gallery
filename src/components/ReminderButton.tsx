import { Bell, BellRing } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { usePrefs } from "@/lib/prefs";

// The reminder switch is a per-device choice, so it stays on the device.
const KEY = "dq-reminder";
const LAST_KEY = "dq-reminder-last";

function notify(title: string, body: string, icon: string): boolean {
  try {
    new Notification(title, { body, icon });
    return true;
  } catch {
    return false;
  }
}

/** Lets a visitor ask for a daily notification with the day's quote, where the device allows it. */
export function ReminderButton({
  date,
  title,
  body,
  icon,
}: {
  date: string;
  title: string;
  body: string;
  icon: string;
}) {
  const { t } = usePrefs();
  const [on, setOn] = useState(false);

  useEffect(() => {
    const enabled =
      window.localStorage.getItem(KEY) === "1" && "Notification" in window && Notification.permission === "granted";
    setOn(enabled);
    if (enabled && body && window.localStorage.getItem(LAST_KEY) !== date) {
      if (notify(title, body, icon)) window.localStorage.setItem(LAST_KEY, date);
    }
  }, [date, title, body, icon]);

  async function toggle() {
    if (on) {
      window.localStorage.removeItem(KEY);
      setOn(false);
      toast(t("reminderOff"));
      return;
    }
    if (!("Notification" in window)) {
      toast.error(t("reminderUnsupported"));
      return;
    }
    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      toast.error(t("reminderBlocked"));
      return;
    }
    if (!notify(title, body || t("reminderOn"), icon)) {
      toast.error(t("reminderUnsupported"));
      return;
    }
    window.localStorage.setItem(KEY, "1");
    window.localStorage.setItem(LAST_KEY, date);
    setOn(true);
    toast.success(t("reminderOn"));
  }

  return (
    <Button variant="outline" size="sm" className="rounded-full" aria-pressed={on} onClick={() => void toggle()}>
      {on ? <BellRing /> : <Bell />} {on ? t("reminderOn") : t("remindMe")}
    </Button>
  );
}
