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
   * Request historical telemetry
   * @param {Object} domainObject - OpenMCT domain object
   * @param {Object} options - Request options (start, end, strategy, etc.)
   * @returns {Promise<Array>}
   */
  request(domainObject, options) {
    const satelliteId = domainObject.identifier.key;
    const start = options.start || Date.now() - 900000; // Default: 15 minutes ago
    const end = options.end || Date.now();

    // Generate historical data points (1 per second)
    const interval = 1000; // 1 second
    const numPoints = Math.floor((end - start) / interval);
    const historicalData = [];

    // Initialize starting position for this satellite if not exists
    if (!this.satelliteData.has(satelliteId)) {
      this.satelliteData.set(satelliteId, {
        lat: 0,
        lon: 0,
        alt: 400000, // 400km altitude (LEO)
        startTime: Date.now()
      });
    }

    const currentPosition = this.satelliteData.get(satelliteId);

    // Calculate starting longitude based on time offset
    // Satellite moves 1.5 degrees per second
    const timeOffset = (start - Date.now()) / 1000; // seconds in the past
    let startLon = currentPosition.lon + (timeOffset * 1.5);

    // Wrap longitude at ±180
    while (startLon > 180) startLon -= 360;
    while (startLon < -180) startLon += 360;

    // Generate historical telemetry points with inclined orbit
    for (let i = 0; i < numPoints; i++) {
      const timestamp = start + (i * interval);
      let lon = startLon + (i * 1.5);

      // Wrap longitude
      while (lon > 180) lon -= 360;
      while (lon < -180) lon += 360;

      // Calculate inclined orbit latitude using sine wave
      const timeInSeconds = (timestamp - currentPosition.startTime) / 1000;
      const orbitPhase = (timeInSeconds / 90) * 2 * Math.PI; // 90 second period
      const lat = Math.sin(orbitPhase) * 45; // Oscillate between +45° and -45°

      historicalData.push({
        timestamp: timestamp,
        id: satelliteId,
        'position.latitude': lat,
        'position.longitude': lon,
        'position.altitude': currentPosition.alt
      });
    }

    console.log(`SatelliteTelemetryProvider: Generated ${historicalData.length} historical points for ${satelliteId}`);
    console.log(`SatelliteTelemetryProvider: First point:`, {
      timestamp: historicalData[0].timestamp,
      timestampISO: new Date(historicalData[0].timestamp).toISOString(),
      lat: historicalData[0]['position.latitude'],
      lon: historicalData[0]['position.longitude'],
      alt: historicalData[0]['position.altitude']
    });
    console.log(`SatelliteTelemetryProvider: Last point:`, {
      timestamp: historicalData[historicalData.length - 1].timestamp,
      timestampISO: new Date(historicalData[historicalData.length - 1].timestamp).toISOString(),
      lat: historicalData[historicalData.length - 1]['position.latitude'],
      lon: historicalData[historicalData.length - 1]['position.longitude'],
      alt: historicalData[historicalData.length - 1]['position.altitude']
    });
    return Promise.resolve(historicalData);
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
        alt: 400000, // 400km altitude (LEO)
        startTime: Date.now() // Track when we started for sine wave calculation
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
    const now = Date.now();

    // Update longitude (simulate orbital motion)
    position.lon += 1.5; // 1.5 degrees per second

    // Wrap longitude at ±180
    if (position.lon > 180) {
      position.lon -= 360;
    }

    // Calculate inclined orbit latitude using sine wave
    // Complete one full north-south cycle every 90 seconds (orbital period simulation)
    const timeInSeconds = (now - position.startTime) / 1000;
    const orbitPhase = (timeInSeconds / 90) * 2 * Math.PI; // 90 second period
    const lat = Math.sin(orbitPhase) * 45; // Oscillate between +45° and -45°

    // Create telemetry point following OpenMCT conventions
    return {
      timestamp: now,
      id: satelliteId,
      'position.latitude': lat,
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
