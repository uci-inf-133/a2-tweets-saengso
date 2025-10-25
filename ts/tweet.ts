class Tweet {
  private text: string;
  time: Date;

  constructor(tweet_text: string, tweet_time: string) {
    this.text = tweet_text;
    this.time = new Date(tweet_time);
  }

  // Helper: strip URL(s) + #Runkeeper tag and trim spaces
  private cleaned(): string {
    // remove URL(s)
    let t = this.text.replace(/https?:\/\/\S+/g, "");
    // remove hashtag (case-insensitive) and extra spaces
    t = t.replace(/#runkeeper/gi, "").replace(/\s+/g, " ").trim();
    return t;
  }

  // Helper: return the substring after " - " (user note), if any
  private userNote(): string {
    const c = this.cleaned();
    const dash = c.lastIndexOf(" - ");
    if (dash === -1) return "";
    const note = c.slice(dash + 3).trim();
    return note;
  }

  // returns either 'live_event', 'achievement', 'completed_event', or 'miscellaneous'
  get source(): string {
    const t = this.text;
    if (/^Just completed/i.test(t)) return "completed_event";
    if (/^Just posted/i.test(t)) return "live_event";
    if (/^Achieved/i.test(t) || /set a goal/i.test(t)) return "achievement";
    return "miscellaneous";
  }

  // returns a boolean, whether the text includes any content written by the person tweeting
  get written(): boolean {
    // For these data, user-written text (when present) appears after " - "
    // e.g., "Just completed a 5.75 km run - Lovely weather"
    const note = this.userNote();
    return note.length > 0;
  }

  // returns the text written by the person tweeting (without link or hashtag)
  get writtenText(): string {
    return this.userNote();
  }

  // distance in the tweet (number only). Present for completed events.
  get distance(): number {
    if (this.source !== "completed_event") return 0;
    const m = this.text.match(/(\d+(?:\.\d+)?)\s*(km|mi)\b/i);
    if (!m) return 0;
    const value = parseFloat(m[1]);
    // Keep the numeric value “as is”; units can be checked from m[2] if needed later
    return isNaN(value) ? 0 : value;
  }

  getHTMLTableRow(rowNumber: number): string {
    // will be used in Part 3; leave simple but valid for now
    // (A later part can replace with a full row including a link.)
    return `<tr data-row="${rowNumber}"></tr>`;
  }
}
