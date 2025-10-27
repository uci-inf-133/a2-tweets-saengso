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

  // Convert km → miles
private kmToMiles(km: number): number {
  return km / 1.609; // approximation 
}

// Extracts the (value, unit) pair from a completed tweet, if present.
private extractDistance(): { value: number; unit: 'mi' | 'km' | null } {
  // common formats: "Just completed a 5.75 km run", "Just completed 3.1 mi Run"
  const m = this.text.match(/just completed(?: an?| my)?\s+([\d.]+)\s*(mi|km)\b/i);
  if (!m) return { value: 0, unit: null };
  return { value: parseFloat(m[1]), unit: m[2].toLowerCase() as 'mi' | 'km' };
}

private escapeHTML(s: string): string {
    return s 
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
}

private linkify(text: string): string {
    return text.replace(/https?:\/\/\S+/g, (url) => {
        const safe = this.escapeHTML(url);
        return `<a href="${safe}" target="_blank" rel="noopener">${safe}</a>`;
    })
}

private displayText(): string {
    const note = this.writtenText.trim();
    const base = note.length > 0 ? note : this.cleaned();
    return base;
}

// Normalizes a raw activity phrase to a canonical label
private normalizeActivity(s: string): string {
  const a = s.toLowerCase().trim();
  // map common synonyms to a few canonical types
  if (/(^| )run(ning)?\b/.test(a)) return 'running';
  if (/(^| )walk(ing)?\b/.test(a)) return 'walking';
  if (/(^| )ride\b|cycling|bike( ride)?\b/.test(a)) return 'cycling';
  if (/(^| )hike(ing)?\b/.test(a)) return 'hiking';
  if (/(^| )ski(ing)?\b/.test(a)) return 'skiing';
  if (/(^| )snowboard(ing)?\b/.test(a)) return 'snowboarding';
  if (/(^| )swim(ming)?\b/.test(a)) return 'swimming';
  if (/(^| )row(ing)?\b/.test(a)) return 'rowing';
  if (/(^| )skate(ing)?\b/.test(a)) return 'skating';
  if (/(^| )elliptical\b/.test(a)) return 'elliptical';
  if (/(^| )spin(ning)?\b/.test(a)) return 'spinning';
  if (/(^| )treadmill\b/.test(a)) return 'treadmill';
  // catch-alls for distance-based workouts
  if (/(workout|exercise)/.test(a)) return 'workout';
  return 'unknown';
}

  // returns either 'completed_event', 'achievement', 'live_event', or 'miscellaneous'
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

    // Kind of activity for completed tweets (running, cycling, …)
  get activityType(): string {
    if (this.source !== "completed_event") return "unknown";

    // phrase after the distance up to a separator
    // e.g., "Just completed a 5.75 km run - ..." or "... cycling with Runkeeper"
    const m = this.text.match(
      /just completed(?: an?| my)?\s+[\d.]+\s*(?:mi|km)\s+([^#\-]+?)(?:\s+with|\s+using|\s+in|\s+at|\s*-\s*|$)/i
    );
    if (m && m[1]) return this.normalizeActivity(m[1]);

    // Fallback: scan whole text
    return this.normalizeActivity(this.text);
  }
  // distance in the tweet (number only). Present for completed events.
    get distance(): number {
    if (this.source !== "completed_event") return 0;

    const d = this.extractDistance();
    if (!d.unit || isNaN(d.value)) return 0;

    return d.unit === "mi" ? d.value : this.kmToMiles(d.value);
  }

  getHTMLTableRow(rowNumber: number): string {
    // Make text clickable 
    const textHTML = this.linkify(this.escapeHTML(this.displayText()));
    const activity = this.escapeHTML(this.activityType);

    return `
    <tr>
        <td>${rowNumber}</td>
        <td>${activity}</td>
        <td>${textHTML}</td>
    </tr>
    `;
  }
}

