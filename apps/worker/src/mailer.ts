import nodemailer from "nodemailer";

export interface Mailer {
  sendRevisionReminder(to: string, name: string, items: { title: string; minutes: number; reason: string }[]): Promise<void>;
  sendStreakNudge(to: string, name: string, info: StreakNudgeInfo): Promise<void>;
}

export interface StreakNudgeInfo {
  /** The streak that ended with yesterday's miss (0 or 1 means there wasn't much of one). */
  lostStreak: number;
  /** The shortest due revision, offered as today's one small task. */
  quickTask: { title: string; minutes: number } | null;
}

export function createMailer(opts: { host: string; port: number; from: string; appUrl: string }): Mailer {
  const transport = nodemailer.createTransport({ host: opts.host, port: opts.port, secure: false });
  return {
    async sendRevisionReminder(to, name, items) {
      const settings = `${opts.appUrl}/settings#notifications`;
      const total = items.reduce((s, i) => s + i.minutes, 0);
      const lines = items.map((i) => `• ${i.title} (${i.minutes} min) — ${i.reason}`).join("\n");
      await transport.sendMail({
        from: opts.from,
        to,
        subject: `${items.length} quick revision${items.length > 1 ? "s" : ""} due · about ${total} min`,
        text: `Hi ${name.split(" ")[0]},\n\nA short recall now is the cheapest way to keep what you've learned:\n\n${lines}\n\nOpen FocusPath: ${opts.appUrl}/today\n\nDon't want these emails? Turn them off in Settings: ${settings}\n`,
        headers: { "List-Unsubscribe": `<${settings}>` },
      });
    },

    async sendStreakNudge(to, name, { lostStreak, quickTask }) {
      const settings = `${opts.appUrl}/settings#notifications`;
      const opener =
        lostStreak > 1
          ? `You missed yesterday, so your ${lostStreak}-day streak has ended. That happens.`
          : "You missed yesterday. That happens.";
      const ask = quickTask
        ? `One small task tonight is enough: ${quickTask.title} (about ${quickTask.minutes} min).`
        : "One small task tonight is enough: pass a quiz, solve an exercise or explain a concept.";
      await transport.sendMail({
        from: opts.from,
        to,
        subject: "Don't miss two days in a row",
        text: `Hi ${name.split(" ")[0]},\n\n${opener} The rule that matters is never missing two days in a row.\n\n${ask}\n\nPick up where you left off: ${opts.appUrl}/today\n\nDon't want these emails? Turn off streak reminders in Settings: ${settings}\n`,
        headers: { "List-Unsubscribe": `<${settings}>` },
      });
    },
  };
}
