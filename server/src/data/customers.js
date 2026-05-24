const customerProfiles = new Map();

function createProfile(phoneNumber) {
  return {
    phoneNumber,
    firstSeen: new Date().toISOString(),
    lastSeen: new Date().toISOString(),
    messageCount: 0,
    language: 'english',
    orders: [],
    complaints: [],
    callRequests: 0,
    sentiment: 'neutral',
    tags: [],
    lastOutreach: null,
    outreachHistory: [],
    engagementScore: 0,
    vipNotified: false,
  };
}

function getProfile(phoneNumber) {
  if (!customerProfiles.has(phoneNumber)) {
    customerProfiles.set(phoneNumber, createProfile(phoneNumber));
  }
  return customerProfiles.get(phoneNumber);
}

function updateProfile(phoneNumber, updates) {
  const profile = getProfile(phoneNumber);
  Object.assign(profile, updates);
  return profile;
}

module.exports = { customerProfiles, getProfile, updateProfile };
