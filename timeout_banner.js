(function () {
  var TIMEOUT_SECONDS = 30;
  var banner = document.getElementById('toBanner');
  var teamElement = document.getElementById('toTeam');
  var secondsElement = document.getElementById('toSec');
  if (!banner || !teamElement || !secondsElement || banner.dataset.bound === '1') return;
  banner.dataset.bound = '1';

  function timeoutMillis(value) {
    if (typeof value === 'number' && isFinite(value)) return value;
    if (value && typeof value.seconds === 'number') return value.seconds * 1000;
    var numeric = Number(value);
    return isFinite(numeric) ? numeric : null;
  }

  function tick() {
    var remaining = 0;
    var teamName = '';

    try {
      var game = JSON.parse(localStorage.getItem('volleyballGameData') || 'null');
      var team = game && game.currentTimeoutTeam;
      var currentSet = game && game.sets && game.sets[(game.currentSet || 1) - 1];
      var timeouts = currentSet && currentSet.timeouts && currentSet.timeouts[team];

      if ((team === 'A' || team === 'B') && timeouts && timeouts.length) {
        var startedAt = timeoutMillis(timeouts[timeouts.length - 1].time);
        if (startedAt != null) {
          remaining = Math.ceil((startedAt + TIMEOUT_SECONDS * 1000 - Date.now()) / 1000);
        }
        var info = game.matchInfo || {};
        teamName = info['team' + team + 'Name'] || info[team === 'A' ? 'team1Name' : 'team2Name'] || '';
      }
    } catch (error) {
      console.error('Unable to read timeout data:', error);
    }

    if (remaining > 0 && remaining <= TIMEOUT_SECONDS) {
      teamElement.textContent = teamName;
      secondsElement.textContent = remaining;
      secondsElement.style.color = remaining <= 5 ? '#c62828' : '#000';
      banner.style.display = 'flex';
    } else {
      banner.style.display = 'none';
    }
  }

  tick();
  setInterval(tick, 250);
})();
