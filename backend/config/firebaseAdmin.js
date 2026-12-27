
const {
  initializeApp,
  getApps,
  applicationDefault,
} = require("firebase-admin/app");

const { getAuth } = require("firebase-admin/auth");

if (getApps().length === 0) {
  initializeApp({
    credential: applicationDefault(),
    projectId: "o-kart-d6f25",
  });
}

module.exports = getAuth();
