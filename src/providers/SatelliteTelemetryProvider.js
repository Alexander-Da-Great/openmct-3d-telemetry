/**
 * SatelliteTelemetryProvider
 * Provides telemetry data for satellite objects (position: lat, lon, alt)
 */
export default class SatelliteTelemetryProvider {
  constructor() {
    this.listeners = new Map(); // Map of domainObject.key -> Set of listeners
    this.satelliteData = new Map(); // Map of satellite ID -> current position
    this.updateIntervals = new Map(); // Map of satellite ID -> interval handle
  }

  /**
   * Check if this provider supports the given domain object
   * @param {Object} domainObject - OpenMCT domain object
   * @returns {boolean}
   */
  supportsRequest(domainObject) {
    return domainObject.type === 'satellite';
  }

  /**
   * Check if this provider supports subscriptions for the given domain object
   * @param {Object} domainObject - OpenMCT domain object
   * @returns {boolean}
   */
  supportsSubscribe(domainObject) {
    return domainObject.type === 'satellite';
  }

  /**
   * Check if this provider supports metadata for the given domain object
   * @param {Object} domainObject - OpenMCT domain object
   * @returns {boolean}
   */
  supportsMetadata(domainObject) {
    return domainObject.type === 'satellite';
  }

  /**
   * Get telemetry metadata for a satellite object
   * Defines the structure of telemetry data
   * @param {Object} domainObject - OpenMCT domain object
   * @returns {Object} Telemetry metadata
   */
  getMetadata(domainObject) {
    return {
      values: [
        {
          key: 'timestamp',
          name: 'Timestamp',
          format: 'utc',
          hints: {
            domain: 1
          }
        },
        {
          key: 'position.latitude',
          name: 'Latitude',
          unit: 'degrees',
          format: 'float',
          hints: {
            range: 1,
            y: 1
          },
          min: -90,
          max: 90
        },
        {
          key: 'position.longitude',
          name: 'Longitude',
          unit: 'degrees',
          format: 'float',
          hints: {
            range: 2,
            y: 2
          },
          min: -180,
          max: 180
        },
        {
          key: 'position.altitude',
          name: 'Altitude',
          unit: 'meters',
          format: 'float',
          hints: {
            range: 3,
            y: 3
          },
          min: 0
        }
      ]
    };
  }

  /**
   * Subscribe to telemetry updates for a satellite
   * @param {Object} domainObject - OpenMCT domain object
   * @param {Function} callback - Function to call with new telemetry
   * @returns {Function} Unsubscribe function
   */
  subscribe(domainObject, callback) {
    const key = domainObject.identifier.key;

    // Initialize listener set for this satellite if needed
    if (!this.listeners.has(key)) {
      this.listeners.set(key, new Set());
    }

    // Add this callback to the listeners
    this.listeners.get(key).add(callback);

    // Start generating telemetry for this satellite if not already started
    if (!this.updateIntervals.has(key)) {
      this.startTelemetryGeneration(key);
    }

    // Send initial data immediately
    const initialData = this.generateTelemetryPoint(key);
    callback(initialData);

    // Return unsubscribe function
    return () => {
      const listeners = this.listeners.get(key);
      if (listeners) {
        listeners.delete(callback);

        // If no more listeners, stop generating telemetry
        if (listeners.size === 0) {
          this.stopTelemetryGeneration(key);
          this.listeners.delete(key);
        }
      }
    };
  }

  /**
   * Request historical telemetry (not implemented in this basic version)
   * @param {Object} domainObject - OpenMCT domain object
   * @param {Object} options - Request options (start, end, strategy, etc.)
   * @returns {Promise<Array>}
   */
  request(domainObject, options) {
    // For this tracer bullet, we'll just return empty history
    // In a real implementation, this would query a database
    return Promise.resolve([]);
  }

  /**
   * Start generating mock telemetry for a satellite
   * @param {string} satelliteId - Satellite identifier
   */
  startTelemetryGeneration(satelliteId) {
    // Initialize position if not already set
    if (!this.satelliteData.has(satelliteId)) {
      this.satelliteData.set(satelliteId, {
        lat: 0,
        lon: 0,
        alt: 400000 // 400km altitude (LEO)
      });
    }

    // Generate telemetry every second
    const interval = setInterval(() => {
      const telemetryPoint = this.generateTelemetryPoint(satelliteId);
      this.notifyListeners(satelliteId, telemetryPoint);
    }, 1000);

    this.updateIntervals.set(satelliteId, interval);
    console.log(`SatelliteTelemetryProvider: Started telemetry for ${satelliteId}`);
  }

  /**
   * Stop generating telemetry for a satellite
   * @param {string} satelliteId - Satellite identifier
   */
  stopTelemetryGeneration(satelliteId) {
    const interval = this.updateIntervals.get(satelliteId);
    if (interval) {
      clearInterval(interval);
      this.updateIntervals.delete(satelliteId);
      console.log(`SatelliteTelemetryProvider: Stopped telemetry for ${satelliteId}`);
    }
  }

  /**
   * Generate a telemetry point with updated position
   * @param {string} satelliteId - Satellite identifier
   * @returns {Object} Telemetry point
   */
  generateTelemetryPoint(satelliteId) {
    const position = this.satelliteData.get(satelliteId);

    // Update longitude (simulate orbital motion)
    position.lon += 1.5; // 1.5 degrees per second

    // Wrap longitude at ±180
    if (position.lon > 180) {
      position.lon -= 360;
    }

    // Create telemetry point following OpenMCT conventions
    return {
      timestamp: Date.now(),
      id: satelliteId,
      'position.latitude': position.lat,
      'position.longitude': position.lon,
      'position.altitude': position.alt
    };
  }

  /**
   * Notify all listeners for a satellite with new telemetry
   * @param {string} satelliteId - Satellite identifier
   * @param {Object} telemetryPoint - The telemetry data
   */
  notifyListeners(satelliteId, telemetryPoint) {
    const listeners = this.listeners.get(satelliteId);
    if (listeners) {
      listeners.forEach(callback => callback(telemetryPoint));
    }
  }
}
