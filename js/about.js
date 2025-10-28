function parseTweets(runkeeper_tweets) {
  // Do not proceed if no tweets loaded
  if (runkeeper_tweets === undefined) {
    window.alert('No tweets returned');
    return;
  }

  // Build Tweet objects
  const tweet_array = runkeeper_tweets.map(t => new Tweet(t.text, t.created_at));

  // ===== 1) Count total =====
  document.getElementById('numberTweets').innerText = tweet_array.length;

  // ===== 2) Earliest & latest dates =====
  const times = tweet_array.map(t => t.time.getTime());
  const earliest = new Date(Math.min(...times));
  const latest = new Date(Math.max(...times));

  const fmtOpts = { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' };
  document.getElementById('firstDate').innerText = earliest.toLocaleDateString('en-US', fmtOpts);
  document.getElementById('lastDate').innerText = latest.toLocaleDateString('en-US', fmtOpts);

  // ===== 3) Categories & percentages =====
  const totals = {
    completed_event: 0,
    live_event: 0,
    achievement: 0,
    miscellaneous: 0
  };

  tweet_array.forEach(t => {
    const s = t.source;
    if (totals.hasOwnProperty(s)) totals[s]++;
    else totals.miscellaneous++; // in case anything unexpected slips through
  });

  const total = tweet_array.length;
  const pct = (n) => ( (n / total) * 100 ).toFixed(2) + '%';

  // Helper: update first matching element(s) by class name
  const setAllByClass = (cls, text) => {
    Array.from(document.getElementsByClassName(cls)).forEach(el => el.innerText = text);
  };

  setAllByClass('completedEvents', totals.completed_event);
  setAllByClass('completedEventsPct', pct(totals.completed_event));

  setAllByClass('liveEvents', totals.live_event);
  setAllByClass('liveEventsPct', pct(totals.live_event));

  setAllByClass('achievements', totals.achievement);
  setAllByClass('achievementsPct', pct(totals.achievement));

  setAllByClass('miscellaneous', totals.miscellaneous);
  setAllByClass('miscellaneousPct', pct(totals.miscellaneous));

  // ===== 4) % of completed tweets that include user-written text =====
  const completedTweets = tweet_array.filter(t => t.source === 'completed_event');
  const completedWithText = completedTweets.filter(t => t.written);
  const writtenPct = completedTweets.length === 0
    ? '0.00%'
    : ((completedWithText.length / completedTweets.length) * 100).toFixed(2) + '%';

  setAllByClass('written', completedWithText.length);
  setAllByClass('writtenPct', writtenPct);
}

// Wait for the DOM to load
document.addEventListener('DOMContentLoaded', function () {
  loadSavedRunkeeperTweets().then(parseTweets);
});
