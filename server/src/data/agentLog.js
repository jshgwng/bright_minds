const agentLog = [];

function pushLog(entry) {
  agentLog.push(entry);
}

function getLog() {
  return agentLog;
}

module.exports = { agentLog, pushLog, getLog };
