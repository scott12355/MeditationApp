const { withEntitlementsPlist } = require('expo/config-plugins');

/** expo-notifications asks for push notifications. Lucen only schedules its own, so it doesn't need that permission from Apple. */
module.exports = (config) =>
  withEntitlementsPlist(config, (c) => {
    delete c.modResults['aps-environment'];
    return c;
  });
