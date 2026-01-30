/**
 * SatelliteMetadataProvider
 * Provides telemetry metadata definitions for satellite objects
 */
export default class SatelliteMetadataProvider {
  /**
   * Check if this provider supports the given domain object
   * @param {Object} domainObject - OpenMCT domain object
   * @returns {boolean}
   */
  supportsMetadata(domainObject) {
    return domainObject.type === 'satellite';
  }

  /**
   * Get telemetry metadata for a satellite object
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
}
