const { withAndroidManifest } = require("expo/config-plugins");

/**
 * Enforces `android:usesCleartextTraffic="false"` on the Android <application>
 * element so the OS blocks plain HTTP traffic at the network layer.
 */
module.exports = function withHttpsOnly(config) {
  return withAndroidManifest(config, (manifestConfig) => {
    const application = manifestConfig.modResults.manifest.application?.[0];
    if (application) {
      application.$["android:usesCleartextTraffic"] = "false";
    }
    return manifestConfig;
  });
};
