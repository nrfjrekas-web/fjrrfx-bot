// google-services.json hanya dipakai bila ada (untuk push FCM); tanpanya build tetap jalan.
const fs = require("fs");
module.exports = ({ config }) => {
  const e = { ...config, android: { ...config.android } };
  if (!fs.existsSync(__dirname + "/google-services.json")) delete e.android.googleServicesFile;
  return e;
};
