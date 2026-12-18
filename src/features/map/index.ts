/**
 * Public surface of the map feature.
 *
 * Only the screen: the Google Maps plumbing other features need lives in
 * @/components/map. A client component that imported this barrel would
 * otherwise pull MapScreen's session and database chain into the browser.
 */
export { MapScreen, type MapScreenProps } from "./screens/MapScreen";
