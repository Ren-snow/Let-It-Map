/**
 * Public surface of the trip feature: its screens. "Add to trip" lives in
 * features/trip-picker, because the map's client tree imports it and a server
 * screen in this barrel would follow it into the browser.
 */
export { TripListScreen } from "./screens/TripListScreen";
export {
  SharedTripsScreen,
  type SharedTripsScreenProps,
} from "./screens/SharedTripsScreen";
export {
  TripDetailScreen,
  type TripDetailScreenProps,
} from "./screens/TripDetailScreen";
export { TripEditScreen, type TripEditScreenProps } from "./screens/TripEditScreen";
