const { Eureka } = require("eureka-js-client");

/**
 * Enregistre le MS Node auprès d'Eureka (même serveur que les MS Java).
 * Nom d'application : TIKNOTIF-SERVICE (cohérent avec lb://TIKNOTIF-SERVICE côté gateway / Feign).
 */
function startEureka({ port, appName, eurekaHost, eurekaPort }) {
  const ipAddr = process.env.EUREKA_IP || "127.0.0.1";
  const hostName = process.env.EUREKA_HOSTNAME || ipAddr;
  const baseUrl = `http://${ipAddr}:${port}`;
  const instanceId = `${hostName}:${appName}:${port}`;

  const client = new Eureka({
    instance: {
      instanceId,
      app: appName,
      hostName,
      ipAddr,
      port: { $: port, "@enabled": "true" },
      securePort: { $: 443, "@enabled": "false" },
      vipAddress: appName,
      statusPageUrl: `${baseUrl}/health`,
      healthCheckUrl: `${baseUrl}/health`,
      homePageUrl: `${baseUrl}/`,
      dataCenterInfo: {
        "@class": "com.netflix.appinfo.InstanceInfo$DefaultDataCenterInfo",
        name: "MyOwn",
      },
    },
    eureka: {
      host: eurekaHost,
      port: eurekaPort,
      servicePath: "/eureka/apps/",
      registerWithEureka: true,
      fetchRegistry: false,
    },
  });

  client.start((err) => {
    if (err) {
      console.error("[Eureka] echec enregistrement:", err.message);
      return;
    }
    console.log(`[Eureka] ${appName} enregistre sur ${eurekaHost}:${eurekaPort}`);
  });

  return client;
}

module.exports = { startEureka };
