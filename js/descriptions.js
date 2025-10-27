const IDS = {
	input: '#textFilter',
	searchCount: '#searchCount',
	searchText: '#searchText',
	tableBody: '#tweetTable'
};
// Helper functions
function setText(id, text) {
	const el = document.querySelector(id);
	if (el) el.textContent = text; 
}
function getTableBody() {
	return document.querySelector(IDS.tableBody);
}

function buildTweetObjects(rawTweets) {
	return rawTweets.map(t => new Tweets(t.text, t.created_at));
}

function renderTable(tweets) {
	const tbody = getTableBody();
	if (!tbody) return;
	tbody.innerHTML = ''; //clear existing 

	tweets.forEach((t, i) => {
		tbody.insertAdjacentHTML('beforeend', t.getHTMLTableRow(i + 1));
	});
}

function makeFilterFn(query) {
	const q = query.trim().toLowerCase();
	if (q.length === 0) return () => false; //empty => show 0 results
	return (tweet) => tweet.written && tweet.writtenText.toLowerCase().includes(q);
}

function hookSearch(tweets) {
	const input = document.querySelector(IDS.input);
	if (!input) {
		console.warn('Search input not found; update IDS.')
		return;
	}

	setText(IDS.searchCount, '0');
	setText(IDS.searchText, '');
	renderTable([]); //clear table

const onType = () => {
	const q = input.value || '';
	setText(IDS.searchText, q);

	if (q.trim().length === 0) {
		setText(IDS.searchCount, '0');
		renderTable([]);
		return;
	}
	// Filter only user-written tweets that match 
	const filterFn = makeFilterFn(q);
	const matches = tweets.filter(filterFn);
	setText(IDS.searchCount, String(matches.length));
	renderTable(matches);
};
	//update after every character typed
	input.addEventListener('input', onType);
}

function main(runkeeper_tweets) {
	if (!runkeeper_tweets) {
		window.alert('No tweets returned');
		return;
	}
	const tweets = buildTweetObjects(runkeeper_tweets);
	hookSearch(tweets);
}
// Boot after DOM loaded
document.addEventListener('DOMContentLoaded', () => {
	loadSavedRunkeeperTweets().then(main);
});
