const IDS = {
  // text spans
  numberActivities: '#numberActivities',
  firstMost: '#firstMost',
  secondMost: '#secondMost',
  thirdMost: '#thirdMost',
  longestActivityType: '#longestActivityType',
  shortestActivityType: '#shortestActivityType',
  weekdayOrWeekendLonger: '#weekdayOrWeekendLonger',

  // charts
  activityVis: '#activityVis',                   // bar chart of counts
  distanceVis: '#distanceVis',                   // raw scatter (top 3)
  distanceVisAggregated: '#distanceVisAggregated', // aggregated mean chart (top 3)
  toggleBtn: '#aggregate'                        // toggles raw <-> mean
};

function setText(id, text) {
  const el = document.querySelector(id);
  if (el) el.textContent = text;
}

function dayOfWeek(d) {
  // 0 = Sun ... 6 = Sat
  return d.getDay();
}
function isWeekend(d) {
  const n = dayOfWeek(d);
  return n === 0 || n === 6;
}

function parseTweets(runkeeper_tweets) {
  if (!runkeeper_tweets) {
    window.alert('No tweets returned');
    return;
  }

  // Build Tweet objects (uses js/tweet.js compiled from ts/tweet.ts)
  const tweets = runkeeper_tweets.map(t => new Tweet(t.text, t.created_at));

  // work with COMPLETED, distance-based tweets with a recognized activity
  const completed = tweets.filter(
    t => t.source === 'completed_event' && t.distance > 0 && t.activityType !== 'unknown'
  );

  // ---------- Activity counts & “number of different types” ----------
  const counts = new Map(); // activity -> count
  for (const t of completed) {
    counts.set(t.activityType, (counts.get(t.activityType) || 0) + 1);
  }
  const countsArr = Array.from(counts, ([activity, count]) => ({ activity, count }))
    .sort((a, b) => b.count - a.count);

  // Unique activity types
  setText(IDS.numberActivities, String(countsArr.length));

  // Top 3 activities (names only per your HTML sentence)
  const top3 = countsArr.slice(0, 3).map(x => x.activity);
  if (top3[0]) setText(IDS.firstMost, top3[0]);
  if (top3[1]) setText(IDS.secondMost, top3[1]);
  if (top3[2]) setText(IDS.thirdMost, top3[2]);

  // ---------- Longest/shortest activity types by average distance ----------
  const sums = new Map(); // activity -> {sum, n}
  for (const t of completed) {
    if (!sums.has(t.activityType)) sums.set(t.activityType, { sum: 0, n: 0 });
    const cur = sums.get(t.activityType);
    cur.sum += t.distance;
    cur.n += 1;
  }
  const avgs = Array.from(sums, ([activity, { sum, n }]) => ({
    activity, 
    avg: n ? sum / n : 0
  })).filter(x => x.avg > 0);

  const avgsTop3 = avgs.filter(x => top3.includes(x.activity));

  avgsTop3.sort((a, b) => b.avg - a.avg);
  if (avgsTop3.length) {
    setText(IDS.longestActivityType, avgsTop3[0].activity);
    setText(IDS.shortestActivityType, avgsTop3[avgsTop3.length - 1].activity);
  }

  // ---------- Weekday vs Weekend average distance (across all completed) ----------
  let weekSum = 0, weekN = 0, wkndSum = 0, wkndN = 0;
  for (const t of completed) {
    if (isWeekend(t.time)) { wkndSum += t.distance; wkndN++; }
    else { weekSum += t.distance; weekN++; }
  }
  const weekAvg = weekN ? weekSum / weekN : 0;
  const wkndAvg = wkndN ? wkndSum / wkndN : 0;
  setText(IDS.weekdayOrWeekendLonger, weekAvg >= wkndAvg ? 'weekdays' : 'weekends');

  // ---------- Build datasets for charts ----------
  const allCounts = countsArr; // [{ activity, count }]

  const byDayTop3 = completed
    .filter(t => top3.includes(t.activityType))
    .map(t => ({
      activity: t.activityType,
      distance_mi: +t.distance.toFixed(2),
      dow: dayOfWeek(t.time),
      dowLabel: ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][dayOfWeek(t.time)]
    }));

  // ---------- Vega-Lite specs ----------
  // 1) Activity counts bar chart
  const countsSpec = {
    $schema: 'https://vega.github.io/schema/vega-lite/v5.json',
    data: { values: allCounts },
    mark: 'bar',
    encoding: {
      x: { field: 'activity', type: 'nominal', sort: '-y', title: 'Activity Type' },
      y: { field: 'count', type: 'quantitative', title: 'Number of Tweets' },
      tooltip: [{ field: 'activity' }, { field: 'count', type: 'quantitative' }]
    }
  };

  // 2) Raw distances by day of week (top 3), scatter
  const rawSpec = {
    $schema: 'https://vega.github.io/schema/vega-lite/v5.json',
    data: { values: byDayTop3 },
    mark: { type: 'point', filled: true, opacity: 0.5 },
    encoding: {
      x: {
        field: 'dowLabel', type: 'ordinal',
        sort: ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'], title: 'Day of Week'
      },
      y: { field: 'distance_mi', type: 'quantitative', title: 'Distance (miles)' },
      color: { field: 'activity', type: 'nominal', title: 'Activity' },
      tooltip: [
        { field: 'activity' },
        { field: 'dowLabel', title: 'Day' },
        { field: 'distance_mi', title: 'Miles', type: 'quantitative' }
      ]
    }
  };

  // 3) Aggregated mean distance by day of week (top 3), line+points
  const meanSpec = {
    $schema: 'https://vega.github.io/schema/vega-lite/v5.json',
    data: { values: byDayTop3 },
    mark: { type: 'line', point: true },
    encoding: {
      x: {
        field: 'dowLabel', type: 'ordinal',
        sort: ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'], title: 'Day of Week'
      },
      y: {
        aggregate: 'mean', field: 'distance_mi', type: 'quantitative',
        title: 'Mean Distance (miles)'
      },
      color: { field: 'activity', type: 'nominal', title: 'Activity' },
      tooltip: [
        { field: 'activity' },
        { field: 'dowLabel', title: 'Day' },
        { aggregate: 'mean', field: 'distance_mi', title: 'Mean miles', type: 'quantitative' }
      ]
    }
  };

  // ---------- Render charts to exact containers ----------
  vegaEmbed(IDS.activityVis, countsSpec, { actions: false });

  // Render both distance charts, but show only one at a time.
  const rawContainer = document.querySelector(IDS.distanceVis);
  const meanContainer = document.querySelector(IDS.distanceVisAggregated);

  function showRaw() {
    if (rawContainer) rawContainer.style.display = '';
    if (meanContainer) meanContainer.style.display = 'none';
    vegaEmbed(IDS.distanceVis, rawSpec, { actions: false });
  }
  function showMean() {
    if (rawContainer) rawContainer.style.display = 'none';
    if (meanContainer) meanContainer.style.display = '';
    vegaEmbed(IDS.distanceVisAggregated, meanSpec, { actions: false });
  }

  // Initial state: show raw scatter; button text says “Show means”
  showRaw();

  // Toggle behavior
  const btn = document.querySelector(IDS.toggleBtn);
  let showingMean = false;
  if (btn) {
    btn.addEventListener('click', () => {
      showingMean = !showingMean;
      if (showingMean) {
        showMean();
        btn.textContent = 'Show all activities';
      } else {
        showRaw();
        btn.textContent = 'Show means';
      }
    });
  }
}

// Boot
document.addEventListener('DOMContentLoaded', () => {
  loadSavedRunkeeperTweets().then(parseTweets);
});
