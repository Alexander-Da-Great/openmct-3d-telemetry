import SatelliteTelemetryProvider from '../providers/SatelliteTelemetryProvider.js';

/**
 * 3D Telemetry Plugin for OpenMCT
 * Provides telemetry support for satellite position data
 */
export default function TelemetryPlugin() {
  return function install(openmct) {
    // Create telemetry provider instance
    const telemetryProvider = new SatelliteTelemetryProvider();

    // Register telemetry provider
    // The provider handles both data (subscribe/request) and metadata (getMetadata)
    openmct.telemetry.addProvider(telemetryProvider);
    console.log('TelemetryPlugin: Satellite telemetry provider registered');
  };
}
